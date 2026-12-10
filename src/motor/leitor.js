// Responsável: Kayk
// Simulador de leitor de tela. Chamado por analisar() em src/motor/index.js:
//   const itens = await leitorDeTela(page, emag.problemas);   // ItemLeitor[]
//
// Mesma assinatura do leitorDeTelaProvisorio(). O segundo argumento é opcional: com ele, o
// leitor também avisa quando um "botão" que o teclado não alcança é anunciado só como texto.
//
// Lê a árvore de acessibilidade do Chrome pelo CDP (Accessibility.getFullAXTree), porque
// page.accessibility.snapshot() foi removido nas versões novas do Puppeteer.

const MAXIMO_ITENS_LEITOR = 1000;

const PAPEIS = {
  link: 'link',
  button: 'botão',
  image: 'imagem',
  img: 'imagem',
  heading: 'título',
  textbox: 'campo de texto',
  searchbox: 'campo de busca',
  spinbutton: 'campo numérico',
  checkbox: 'caixa de seleção',
  radio: 'botão de opção',
  combobox: 'lista de opções',
  listbox: 'lista de opções',
  StaticText: 'texto',
  navigation: 'navegação',
  banner: 'cabeçalho',
  main: 'conteúdo principal',
  contentinfo: 'rodapé',
  region: 'região',
  list: 'lista',
  listitem: 'item de lista',
  menuitem: 'item de menu',
  tab: 'aba',
  switch: 'interruptor',
  slider: 'controle deslizante',
  form: 'formulário',
  search: 'busca',
  table: 'tabela',
  dialog: 'diálogo',
  alert: 'alerta',
};

const CAMPOS = new Set([
  'campo de texto',
  'campo de busca',
  'campo numérico',
  'caixa de seleção',
  'botão de opção',
  'lista de opções',
]);
const CONTAINERS_SEM_SENTIDO = new Set(['generic', 'none', 'presentation', 'GenericContainer']);

function limparNome(valor) {
  return String(valor ?? '').replace(/\s+/g, ' ').trim();
}

function propriedade(no, nome) {
  return no.properties?.find((p) => p.name === nome)?.value?.value;
}

/** Percorre a árvore em profundidade, na ordem do documento. */
function emOrdemDeLeitura(nodes) {
  const porId = new Map(nodes.map((n) => [n.nodeId, n]));
  const raizes = nodes.filter((n) => !n.parentId || !porId.has(n.parentId));
  const pilha = [...raizes].reverse();
  const ordenados = [];

  while (pilha.length) {
    const no = pilha.pop();
    ordenados.push(no);
    const filhos = (no.childIds || []).map((id) => porId.get(id)).filter(Boolean);
    for (let i = filhos.length - 1; i >= 0; i--) pilha.push(filhos[i]);
  }
  return ordenados;
}

/** Pai "de verdade" do nó, pulando caixas genéricas (div/span sem papel). */
function paiRelevante(no, porId) {
  let pai = porId.get(no.parentId);
  while (pai && CONTAINERS_SEM_SENTIDO.has(pai.role?.value)) pai = porId.get(pai.parentId);
  return pai;
}

/**
 * Função pura (sem navegador): transforma os nós do CDP na lista ItemLeitor[].
 * @param {object[]} nodes  Nós de Accessibility.getFullAXTree
 * @param {{ textosInalcancaveis?: string[] }} [opcoes]  Textos dos clicáveis que o Tab não alcança
 */
export function montarLista(nodes, { textosInalcancaveis = [] } = {}) {
  const porId = new Map(nodes.map((n) => [n.nodeId, n]));
  const lista = [];
  let nivelAnterior = 0;

  for (const no of emOrdemDeLeitura(nodes)) {
    if (lista.length >= MAXIMO_ITENS_LEITOR) break;
    if (no.ignored) continue;

    const papelOriginal = no.role?.value;
    let papel = PAPEIS[papelOriginal];
    if (!papel) continue;

    const nome = limparNome(no.name?.value);
    let nivel = null;

    if (papelOriginal === 'heading') {
      nivel = Number(propriedade(no, 'level')) || null;
      if (nivel) papel = `título nível ${nivel}`;
    }

    if (papelOriginal === 'StaticText') {
      if (!nome) continue;
      // O texto de dentro de um link/botão/título já foi anunciado pelo próprio elemento.
      const pai = paiRelevante(no, porId);
      if (
        pai &&
        ['link', 'button', 'heading'].includes(pai.role?.value) &&
        limparNome(pai.name?.value) === nome
      ) {
        continue;
      }
    }

    let problema = null;
    if (!nome && papel === 'imagem') {
      problema = 'Imagem sem descrição: o leitor não tem o que anunciar.';
    } else if (!nome && (papel === 'campo de texto' || papel === 'campo de busca')) {
      problema = 'Campo sem rótulo: a pessoa não sabe o que digitar.';
    } else if (!nome && CAMPOS.has(papel)) {
      problema = 'Campo sem rótulo: a pessoa não sabe para que ele serve.';
    } else if (!nome && (papel === 'link' || papel === 'botão')) {
      problema = `${papel === 'link' ? 'Link' : 'Botão'} sem nome: o leitor não diz para que serve.`;
    } else if (papelOriginal === 'heading') {
      if (!nome) {
        problema = 'Título vazio: o leitor anuncia o título, mas não diz o assunto.';
      } else if (nivel && nivelAnterior && nivel > nivelAnterior + 1) {
        problema = `O título pula do nível ${nivelAnterior} para o ${nivel}.`;
      }
      if (nivel) nivelAnterior = nivel;
    } else if (papel === 'texto' && textosInalcancaveis.includes(nome)) {
      problema = 'Parece um botão na tela, mas o leitor anuncia só como texto.';
    }

    lista.push({ ordem: lista.length + 1, papel, nome, problema });
  }
  return lista;
}

/**
 * @param {import('puppeteer').Page} page
 * @param {import('./index.js').ProblemaMotor[]} [emagProblemas]
 * @returns {Promise<import('./index.js').ItemLeitor[]>}
 */
export async function leitorDeTela(page, emagProblemas = []) {
  let client;
  try {
    const seletores = (emagProblemas.find((p) => p.regra === 'emag-teclado')?.ocorrencias ?? []).map(
      (o) => o.seletor,
    );
    const textosInalcancaveis = seletores.length
      ? await page.evaluate(
          (lista) =>
            lista.map((s) => {
              try {
                return (document.querySelector(s)?.textContent ?? '').replace(/\s+/g, ' ').trim();
              } catch {
                return '';
              }
            }),
          seletores,
        )
      : [];

    client = await page.createCDPSession();
    await client.send('Accessibility.enable');
    const { nodes } = await client.send('Accessibility.getFullAXTree');
    return montarLista(nodes, { textosInalcancaveis });
  } catch (erro) {
    // Um problema no simulador não deve derrubar a análise inteira.
    console.warn('Motor: leitorDeTela() falhou:', erro.message);
    return [];
  } finally {
    await client?.detach().catch(() => {});
  }
}