// Responsável: Brenda
import { posicionarNumeros } from '../mapa/posicionar.js';
import { montarPrint } from './print.js';

const ROTULOS_POR_TAG = new Map([
  ['a', 'Link'],
  ['button', 'Botão'],
  ['input', 'Campo do formulário'],
  ['select', 'Lista de opções'],
  ['textarea', 'Campo de texto'],
  ['summary', 'Resumo de detalhes'],
]);

/** Recorta a caixa nos limites do print e converte a posição em porcentagens. */
function calcularPosicao(caixa, { largura, altura }) {
  if (!caixa || !(largura > 0 && altura > 0)) return null;
  if (![caixa.x, caixa.y, caixa.largura, caixa.altura].every(Number.isFinite)) return null;

  const esquerda = Math.max(caixa.x, 0);
  const topo = Math.max(caixa.y, 0);
  const direita = Math.min(caixa.x + caixa.largura, largura);
  const base = Math.min(caixa.y + caixa.altura, altura);
  if (direita <= esquerda || base <= topo) return null;

  return {
    left: `${(esquerda / largura) * 100}%`,
    top: `${(topo / altura) * 100}%`,
    width: `${((direita - esquerda) / largura) * 100}%`,
    height: `${((base - topo) / altura) * 100}%`,
  };
}

function descreverElemento(item) {
  const nome = item.nome?.trim();
  if (nome) return nome;

  // Reconhece o último componente do caminho CSS simples produzido pelo motor.
  const ultimaParte = item.seletor?.split(' > ').at(-1);
  const tag = ultimaParte?.match(/^([a-z][a-z0-9-]*)(?::nth-of-type\(\d+\))?$/i)?.[1];
  return (
    ROTULOS_POR_TAG.get(tag?.toLowerCase()) ??
    (item.alcancavel ? 'Elemento na ordem do Tab' : 'Elemento clicável fora da ordem do Tab')
  );
}

function criarRotulo(item, descricao, referencia) {
  const rotulo = document.createElement('div');
  rotulo.className = 'teclado__rotulo';
  const nome = document.createElement('strong');
  nome.textContent = descricao;
  rotulo.append(nome);

  if (item.seletor) {
    const detalhes = document.createElement('details');
    const resumo = document.createElement('summary');
    resumo.textContent = 'Ver seletor CSS';
    const contexto = document.createElement('span');
    contexto.className = 'visualmente-oculto';
    contexto.textContent = ` · ${referencia}`;
    resumo.append(contexto);
    const codigo = document.createElement('code');
    codigo.textContent = item.seletor;
    detalhes.append(resumo, codigo);
    rotulo.append(detalhes);
  }
  return rotulo;
}

function focar(elemento) {
  elemento.focus({ preventScroll: true });
  elemento.scrollIntoView({ block: 'center', inline: 'nearest' });
}

function montarMarcas(print, captura, passos) {
  const imagem = print.parentElement;
  imagem.classList.add('teclado__imagem');
  let selecionado;
  const marcas = [];

  for (const { item, linha, descricao, referencia, textoDoAtalho } of passos) {
    const posicao = calcularPosicao(item.caixa, captura);
    if (!posicao) continue;

    const caixa = document.createElement('div');
    caixa.className = item.alcancavel ? 'teclado__caixa' : 'teclado__caixa teclado__caixa--fora';
    Object.assign(caixa.style, posicao);

    const marca = document.createElement('button');
    marca.type = 'button';
    marca.className = 'teclado__marca teclado__numero';
    if (item.alcancavel) marca.dataset.ordem = item.ordem;
    marca.textContent = item.alcancavel ? item.ordem : '!';
    marca.setAttribute('aria-label', `${referencia} · ${descricao}`);

    const irAoPrint = document.createElement('button');
    irAoPrint.type = 'button';
    irAoPrint.className = 'botao botao--secundario botao--pequeno teclado__ir-ao-print';
    irAoPrint.textContent = textoDoAtalho;
    const selecionarEFocar = (destino) => {
      selecionado?.linha.removeAttribute('aria-current');
      selecionado?.marca.removeAttribute('aria-current');
      const atual = item.alcancavel ? 'step' : 'true';
      linha.setAttribute('aria-current', atual);
      marca.setAttribute('aria-current', atual);
      selecionado = { linha, marca };
      focar(destino);
    };
    irAoPrint.addEventListener('click', () => selecionarEFocar(marca));
    marca.addEventListener('click', () => selecionarEFocar(irAoPrint));

    linha.append(irAoPrint);
    caixa.append(marca);
    imagem.append(caixa);
    marcas.push({ caixa, numero: marca });
  }

  if (marcas.length) {
    const posicionar = () => posicionarNumeros(imagem, marcas);
    const observador = new ResizeObserver(() => {
      if (imagem.isConnected) posicionar();
      else observador.disconnect();
    });
    observador.observe(imagem);
    posicionar();
  }
  return marcas.length > 0;
}

/**
 * Monta o simulador dentro do container: o print com um número sobre cada elemento, na ordem
 * de analise.ordemTeclado, e uma lista dos itens com alcancavel === false.
 * As caixas estão em pixels do print: multiplique pela escala da imagem na tela.
 *
 * @param {HTMLElement} container
 * @param {{
 *   screenshot: { url: string, largura: number, altura: number } | null,
 *   ordemTeclado: Array<{ ordem: number | null, seletor: string, nome?: string,
 *     caixa: { x: number, y: number, largura: number, altura: number } | null,
 *     alcancavel: boolean }> | null
 * }} analise  Resultado da análise (docs/contrato-analise.md)
 */
export function iniciarTeclado(container, analise) {
  container.innerHTML = `
    <p class="teclado__explicacao texto-secundario" hidden>Os números indicam a sequência do Tab. O ponto de exclamação indica um elemento que o Tab não alcança.</p>
    <p class="teclado__alerta" hidden></p>
    <p class="teclado__atalho" hidden><a href="#teclado-titulo-ordem">Ir à lista da ordem do Tab</a></p>
    <div class="teclado__captura"></div>
    <section aria-labelledby="teclado-titulo-ordem" class="teclado__grupo">
      <h2 id="teclado-titulo-ordem" tabindex="-1">Ordem do Tab</h2>
      <ol id="teclado-ordem" class="teclado__lista" role="list"></ol>
      <p id="teclado-ordem-vazia" hidden>Nenhum elemento foi registrado na ordem do Tab.</p>
    </section>
    <section aria-labelledby="teclado-titulo-inalcancaveis" class="teclado__grupo">
      <h2 id="teclado-titulo-inalcancaveis" tabindex="-1">Elementos que o teclado não alcança</h2>
      <ul class="teclado__lista teclado__inalcancaveis" role="list"></ul>
      <p id="teclado-inalcancaveis-vazio" hidden>Nenhum elemento clicável inacessível pelo Tab foi registrado.</p>
    </section>
  `;

  const lista = container.querySelector('#teclado-ordem');
  const inalcancaveis = container.querySelector('.teclado__inalcancaveis');
  const itens = analise.ordemTeclado ?? [];
  const alcancaveis = itens.filter((item) => item.alcancavel).sort((a, b) => a.ordem - b.ordem);
  const foraDoTab = itens.filter((item) => !item.alcancavel);
  const passos = [];
  let indiceFora = 0;

  for (const item of [...alcancaveis, ...foraDoTab]) {
    const linha = document.createElement('li');
    const numeroDaReferencia = item.alcancavel ? item.ordem : ++indiceFora;
    const referencia = item.alcancavel
      ? `Passo ${numeroDaReferencia} do Tab`
      : `Elemento ${numeroDaReferencia} fora do Tab`;
    const tipoDeReferencia = item.alcancavel ? 'passo' : 'elemento';
    const textoDoAtalho = `Ver ${tipoDeReferencia} ${numeroDaReferencia} na imagem`;
    const descricao = descreverElemento(item);
    const rotulo = criarRotulo(item, descricao, referencia);
    passos.push({ item, linha, descricao, referencia, textoDoAtalho });
    if (!item.alcancavel) {
      linha.append(rotulo);
      inalcancaveis.append(linha);
      continue;
    }

    linha.dataset.ordem = item.ordem;
    const numero = document.createElement('span');
    numero.className = 'teclado__numero';
    numero.textContent = item.ordem;
    linha.append(numero, rotulo);
    lista.append(linha);
  }

  lista.hidden = !lista.childElementCount;
  inalcancaveis.hidden = !inalcancaveis.childElementCount;
  container.querySelector('#teclado-ordem-vazia').hidden = !lista.hidden;
  container.querySelector('#teclado-inalcancaveis-vazio').hidden = !inalcancaveis.hidden;

  if (foraDoTab.length) {
    const alerta = container.querySelector('.teclado__alerta');
    const link = document.createElement('a');
    link.href = '#teclado-titulo-inalcancaveis';
    link.textContent =
      foraDoTab.length === 1
        ? 'O teclado não alcança 1 elemento clicável'
        : `O teclado não alcança ${foraDoTab.length} elementos clicáveis`;
    alerta.append(link);
    alerta.hidden = false;
  }

  const area = container.querySelector('.teclado__captura');
  // Mantém os números legíveis e separados na abertura em telas estreitas.
  const print = montarPrint(area, analise.screenshot, undefined, { larguraMinimaInicialEmRem: 38 });
  if (!print) return;

  print.addEventListener(
    'load',
    () => {
      const temMarcas = montarMarcas(print, analise.screenshot, passos);
      container.querySelector('.teclado__atalho').hidden = !alcancaveis.length;
      container.querySelector('.teclado__explicacao').hidden = !temMarcas;
    },
    { once: true },
  );
}
