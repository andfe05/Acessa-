// Responsável: Brenda
import { montarPrint } from './print.js';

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

function criarSeletor(seletor) {
  const codigo = document.createElement('code');
  codigo.textContent = seletor || 'Elemento sem seletor';
  return codigo;
}

function focar(elemento) {
  elemento.focus({ preventScroll: true });
  elemento.scrollIntoView({ block: 'center', inline: 'nearest' });
}

function montarMarcas(print, captura, passos) {
  const imagem = document.createElement('div');
  imagem.className = 'teclado__imagem';
  print.replaceWith(imagem);
  imagem.append(print);
  let temMarcas = false;

  for (const { item, linha } of passos) {
    const posicao = calcularPosicao(item.caixa, captura);
    if (!posicao) continue;

    const caixa = document.createElement('div');
    caixa.className = 'teclado__caixa';
    Object.assign(caixa.style, posicao);

    const marca = document.createElement('button');
    marca.type = 'button';
    marca.className = 'teclado__marca teclado__numero';
    marca.dataset.ordem = item.ordem;
    marca.textContent = item.ordem;
    marca.setAttribute(
      'aria-label',
      `Passo ${item.ordem} do Tab · ${item.seletor || 'Elemento sem seletor'}`,
    );

    const irAoPrint = document.createElement('button');
    irAoPrint.type = 'button';
    irAoPrint.className = 'botao botao--secundario botao--pequeno teclado__ir-ao-print';
    irAoPrint.textContent = 'Mostrar no print';
    irAoPrint.setAttribute('aria-label', `Mostrar no print o passo ${item.ordem}`);
    irAoPrint.addEventListener('click', () => focar(marca));
    marca.addEventListener('click', () => focar(irAoPrint));

    linha.append(irAoPrint);
    caixa.append(marca);
    imagem.append(caixa);
    temMarcas = true;
  }
  return temMarcas;
}

/**
 * Monta o simulador dentro do container: o print com um número sobre cada elemento, na ordem
 * de analise.ordemTeclado, e uma lista dos itens com alcancavel === false.
 * As caixas estão em pixels do print: multiplique pela escala da imagem na tela.
 *
 * @param {HTMLElement} container
 * @param {{
 *   screenshot: { url: string, largura: number, altura: number } | null,
 *   ordemTeclado: Array<{ ordem: number | null, seletor: string,
 *     caixa: { x: number, y: number, largura: number, altura: number } | null,
 *     alcancavel: boolean }> | null
 * }} analise  Resultado da análise (docs/contrato-analise.md)
 */
export function iniciarTeclado(container, analise) {
  container.innerHTML = `
    <p class="texto-secundario">As marcas mostram a sequência em que o foco passa ao pressionar Tab.</p>
    <p class="teclado__atalho" hidden><a href="#teclado-titulo-ordem">Ir à lista da ordem do Tab</a></p>
    <div class="teclado__captura"></div>
    <section aria-labelledby="teclado-titulo-ordem" class="teclado__grupo">
      <h3 id="teclado-titulo-ordem" tabindex="-1">Ordem do Tab</h3>
      <ol id="teclado-ordem" class="teclado__lista" role="list"></ol>
      <p id="teclado-ordem-vazia" hidden>Nenhum elemento foi registrado na ordem do Tab.</p>
    </section>
    <section aria-labelledby="teclado-titulo-inalcancaveis" class="teclado__grupo">
      <h3 id="teclado-titulo-inalcancaveis">Elementos que o teclado não alcança</h3>
      <ul class="teclado__lista teclado__inalcancaveis" role="list"></ul>
      <p id="teclado-inalcancaveis-vazio" hidden>Nenhum elemento clicável inacessível pelo Tab foi registrado.</p>
    </section>
  `;

  const lista = container.querySelector('#teclado-ordem');
  const inalcancaveis = container.querySelector('.teclado__inalcancaveis');
  const itens = analise.ordemTeclado ?? [];
  const passos = [];

  for (const item of [...itens].sort((a, b) => a.ordem - b.ordem)) {
    const linha = document.createElement('li');
    const codigo = criarSeletor(item.seletor);
    if (!item.alcancavel) {
      linha.append(codigo);
      inalcancaveis.append(linha);
      continue;
    }

    linha.dataset.ordem = item.ordem;
    const numero = document.createElement('span');
    numero.className = 'teclado__numero';
    numero.textContent = item.ordem;
    linha.append(numero, codigo);
    lista.append(linha);
    passos.push({ item, linha });
  }

  lista.hidden = !lista.childElementCount;
  inalcancaveis.hidden = !inalcancaveis.childElementCount;
  container.querySelector('#teclado-ordem-vazia').hidden = !lista.hidden;
  container.querySelector('#teclado-inalcancaveis-vazio').hidden = !inalcancaveis.hidden;

  const area = container.querySelector('.teclado__captura');
  const print = montarPrint(area, analise.screenshot);
  if (!print) return;

  print.addEventListener(
    'load',
    () => {
      const temMarcas = montarMarcas(print, analise.screenshot, passos);
      container.querySelector('.teclado__atalho').hidden = !temMarcas;
    },
    { once: true },
  );
}
