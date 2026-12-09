// Responsável: André
// VERSÕES PROVISÓRIAS das funções do Kayk (leitor de tela, ordem do teclado e nota).
//
// Servem só para a análise funcionar de ponta a ponta enquanto src/motor/leitor.js,
// src/motor/teclado.js e src/nota.js ainda respondem "Não implementado". O analisar()
// tenta primeiro a função do Kayk; se ela ainda não existir, usa a daqui e avisa no terminal.
// Quando o Kayk terminar, este arquivo deixa de ser usado sozinho e pode ser apagado.
//
// São as mesmas versões simplificadas de scripts/gerar-mock.js.
import { PESOS } from '../nota.js';

const PRINCIPIOS = ['perceptivel', 'operavel', 'compreensivel', 'robusto'];
const MAXIMO_ITENS_LEITOR = 1000;
const MAXIMO_TABS = 300;

const PAPEIS = {
  link: 'link',
  button: 'botão',
  image: 'imagem',
  img: 'imagem',
  textbox: 'campo de texto',
  searchbox: 'campo de busca',
  checkbox: 'caixa de seleção',
  radio: 'botão de opção',
  combobox: 'lista de opções',
  StaticText: 'texto',
  navigation: 'navegação',
  banner: 'cabeçalho',
  main: 'conteúdo principal',
  contentinfo: 'rodapé',
  region: 'região',
  list: 'lista',
  listitem: 'item de lista',
};

// ---------------------------------------------------------------------------
// Funções que rodam DENTRO da página (page.evaluate).
// ---------------------------------------------------------------------------

/** Posição do elemento no print, ou null. */
function medirNaPagina(seletor) {
  let el;
  try {
    el = document.querySelector(seletor);
  } catch {
    return null;
  }
  if (!el || el === document.documentElement || el === document.body) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 1 && r.height <= 1) return null;
  return {
    x: Math.round(r.left + window.scrollX),
    y: Math.round(r.top + window.scrollY),
    largura: Math.round(r.width),
    altura: Math.round(r.height),
  };
}

/** Elemento com o foco agora (seletor e caixa), ou null se o foco saiu da página. */
function focoAtualNaPagina() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  let seletor;
  if (el.id) {
    seletor = `#${CSS.escape(el.id)}`;
  } else {
    const partes = [];
    let atual = el;
    while (atual && atual !== document.documentElement && atual.parentElement) {
      const irmaos = [...atual.parentElement.children].filter((i) => i.tagName === atual.tagName);
      const tag = atual.tagName.toLowerCase();
      partes.unshift(irmaos.length > 1 ? `${tag}:nth-of-type(${irmaos.indexOf(atual) + 1})` : tag);
      atual = atual.parentElement;
    }
    seletor = ['html', ...partes].join(' > ');
  }
  const r = el.getBoundingClientRect();
  return {
    seletor,
    caixa: {
      x: Math.round(r.left + window.scrollX),
      y: Math.round(r.top + window.scrollY),
      largura: Math.round(r.width),
      altura: Math.round(r.height),
    },
  };
}

// ---------------------------------------------------------------------------

/** Ocorrências da regra emag-teclado (elementos clicáveis que o Tab não alcança). */
function inalcancaveisDo(emagProblemas) {
  return emagProblemas.find((p) => p.regra === 'emag-teclado')?.ocorrencias ?? [];
}

/**
 * Lista do leitor de tela a partir da árvore de acessibilidade do Chromium.
 * @param {import('puppeteer').Page} page
 * @param {import('./index.js').ProblemaMotor[]} emagProblemas
 * @returns {Promise<import('./index.js').ItemLeitor[]>}
 */
export async function leitorDeTelaProvisorio(page, emagProblemas) {
  const inalcancaveis = inalcancaveisDo(emagProblemas);
  const textosInalcancaveis = await page.evaluate(
    (seletores) =>
      seletores.map((s) => {
        try {
          return document.querySelector(s)?.textContent.trim() ?? '';
        } catch {
          return '';
        }
      }),
    inalcancaveis.map((o) => o.seletor),
  );

  const raiz = await page.accessibility.snapshot({ interestingOnly: false });
  const itens = [];
  let nivelAnterior = 0;

  function visitar(no, nomePai) {
    if (itens.length >= MAXIMO_ITENS_LEITOR) return;
    const papelOriginal = no.role;
    const repetido = papelOriginal === 'StaticText' && no.name === nomePai;
    let papel = PAPEIS[papelOriginal];
    if (papelOriginal === 'heading') papel = `título nível ${no.level}`;

    if (papel && !repetido && papelOriginal !== 'RootWebArea') {
      const nome = (no.name ?? '').trim();
      let problema = null;
      if (papel === 'imagem' && !nome) {
        problema = 'Imagem sem descrição: o leitor não tem o que anunciar.';
      } else if (papel === 'campo de texto' && !nome) {
        problema = 'Campo sem rótulo: a pessoa não sabe o que digitar.';
      } else if ((papel === 'link' || papel === 'botão') && !nome) {
        problema = `${papel === 'link' ? 'Link' : 'Botão'} sem nome: o leitor não diz para que serve.`;
      } else if (papelOriginal === 'heading') {
        if (nivelAnterior && no.level > nivelAnterior + 1) {
          problema = `O título pula do nível ${nivelAnterior} para o ${no.level}.`;
        }
        nivelAnterior = no.level;
      } else if (papel === 'texto' && nome && textosInalcancaveis.includes(nome)) {
        problema = 'Parece um botão na tela, mas o leitor anuncia só como texto.';
      }
      if (papel !== 'texto' || nome) itens.push({ ordem: itens.length + 1, papel, nome, problema });
    }
    for (const filho of no.children ?? []) {
      visitar(filho, ['link', 'button', 'heading'].includes(papelOriginal) ? no.name : null);
    }
  }

  if (raiz) visitar(raiz, null);
  return itens;
}

/**
 * Ordem do foco com a tecla Tab, mais os elementos clicáveis que o Tab não alcança.
 * @param {import('puppeteer').Page} page
 * @param {import('./index.js').ProblemaMotor[]} emagProblemas
 * @returns {Promise<import('./index.js').ItemTeclado[]>}
 */
export async function ordemTecladoProvisoria(page, emagProblemas) {
  const voltarAoTopo = () =>
    page.evaluate(() => {
      document.activeElement?.blur?.();
      window.scrollTo(0, 0);
    });

  await voltarAoTopo();
  const itens = [];
  const vistos = new Set();
  for (let i = 0; i < MAXIMO_TABS; i++) {
    await page.keyboard.press('Tab');
    const foco = await page.evaluate(focoAtualNaPagina);
    if (!foco || vistos.has(foco.seletor)) break;
    vistos.add(foco.seletor);
    itens.push({ ordem: itens.length + 1, ...foco, alcancavel: true });
  }
  await voltarAoTopo();

  for (const o of inalcancaveisDo(emagProblemas)) {
    itens.push({
      ordem: null,
      seletor: o.seletor,
      caixa: await page.evaluate(medirNaPagina, o.seletor),
      alcancavel: false,
    });
  }
  return itens;
}

/**
 * Nota simplificada: soma dos pesos das regras aprovadas ÷ soma dos pesos de todas as testadas.
 * Regras aprovadas da axe-core vêm sem gravidade; aqui valem o peso "moderado".
 * @param {{
 *   problemas: import('./index.js').ProblemaMotor[],
 *   aprovadas: import('./index.js').RegraAprovada[]
 * }} resultado
 */
export function calcularNotaProvisoria({ problemas, aprovadas }) {
  const soma = { geral: [0, 0] };
  for (const principio of PRINCIPIOS) soma[principio] = [0, 0];

  const somar = (principio, peso, aprovada) => {
    for (const chave of ['geral', principio]) {
      soma[chave][1] += peso;
      if (aprovada) soma[chave][0] += peso;
    }
  };
  for (const a of aprovadas) somar(a.principio, PESOS[a.gravidade] ?? PESOS.moderado, true);
  for (const p of problemas) somar(p.principio, PESOS[p.gravidade], false);

  const nota = {};
  for (const [chave, [aprovado, total]] of Object.entries(soma)) {
    nota[chave] = total === 0 ? 100 : Math.round((aprovado / total) * 100);
  }

  const resumo = { critico: 0, serio: 0, moderado: 0, leve: 0, regrasAprovadas: aprovadas.length };
  for (const p of problemas) resumo[p.gravidade] += p.ocorrencias.length;

  return { nota, resumo };
}
