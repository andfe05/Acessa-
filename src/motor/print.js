// Responsável: Ysmael
import { LARGURA_JANELA } from './index.js';

/** Altura máxima do print, em pixels. Páginas maiores são cortadas. */
export const ALTURA_MAXIMA_PRINT = 8000;

/**
 * Roda DENTRO da página. Mede cada seletor e devolve a caixa em pixels do print
 * (origem no canto superior esquerdo da página, somando o scroll).
 *
 * Devolve null quando:
 * - o seletor é html ou body (problema da página inteira);
 * - o elemento não é encontrado (ex.: dentro de iframe ou shadow DOM, seletor com " >>> ");
 * - o elemento não aparece na tela (display: none, tamanho zero ou 1 px);
 * - o elemento está todo fora da página (ex.: link escondido com left: -9999px).
 *
 * @param {string[]} seletores
 * @param {number} larguraPrint
 * @returns {Array<import('./index.js').Caixa | null>}
 */
function medirNaPagina(seletores, larguraPrint) {
  return seletores.map((seletor) => {
    let el;
    try {
      el = document.querySelector(seletor);
    } catch {
      return null; // seletor que o navegador não entende (ex.: com " >>> ")
    }
    if (!el || el === document.documentElement || el === document.body) return null;

    const r = el.getBoundingClientRect();
    if (r.width <= 1 && r.height <= 1) return null; // escondido ou só visível ao leitor de tela

    const caixa = {
      x: Math.round(r.left + window.scrollX),
      y: Math.round(r.top + window.scrollY),
      largura: Math.round(r.width),
      altura: Math.round(r.height),
    };
    // Totalmente fora da página (à esquerda, acima ou à direita do print): não dá para desenhar.
    // Abaixo do limite de altura do print continua com caixa (o contrato manda não desenhar).
    const foraDaPagina =
      caixa.x + caixa.largura <= 0 || caixa.y + caixa.altura <= 0 || caixa.x >= larguraPrint;
    return foraDaPagina ? null : caixa;
  });
}

/**
 * Preenche a caixa de cada ocorrência com a posição real do elemento na página,
 * usando getBoundingClientRect() somado ao scroll. Ocorrências da página inteira
 * (ex.: falta do atributo lang) ficam com caixa null.
 *
 * Antes de medir, volta a página para o topo e tira o foco (a etapa do teclado aperta Tab
 * e pode deixar a página rolada ou com um elemento em destaque).
 *
 * @param {import('puppeteer').Page} page
 * @param {import('./index.js').ProblemaMotor[]} problemas  Problemas com caixa ainda null
 * @returns {Promise<import('./index.js').ProblemaMotor[]>}  Cópia dos problemas, com as caixas
 */
export async function medirPosicoes(page, problemas) {
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.scrollTo(0, 0);
  });

  // Uma ida só ao navegador com todos os seletores, em vez de uma por ocorrência.
  const seletores = problemas.flatMap((p) => p.ocorrencias.map((o) => o.seletor));
  const caixas = await page.evaluate(medirNaPagina, seletores, LARGURA_JANELA);

  let i = 0;
  return problemas.map((p) => ({
    ...p,
    ocorrencias: p.ocorrencias.map((o) => ({ ...o, caixa: caixas[i++] })),
  }));
}

/**
 * Tira o print da página inteira em 1366 px de largura, com altura máxima de 8.000 px.
 * Páginas mais altas são cortadas: elementos abaixo disso ficam com y maior que a altura
 * do print, e o mapa visual não desenha essas caixas.
 *
 * Não envia a imagem a lugar nenhum: a rota é quem chama salvarPrint() (src/storage.js),
 * porque é ela que sabe o id da análise. Assim o motor também roda no terminal, sem banco.
 *
 * @param {import('puppeteer').Page} page
 * @returns {Promise<import('./index.js').Print>}  { imagem, largura, altura }
 */
export async function tirarPrint(page) {
  const alturaPagina = await page.evaluate(() => {
    window.scrollTo(0, 0);
    return Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0);
  });
  const altura = Math.max(1, Math.min(alturaPagina, ALTURA_MAXIMA_PRINT));

  const imagem = await page.screenshot({
    type: 'png',
    clip: { x: 0, y: 0, width: LARGURA_JANELA, height: altura },
    captureBeyondViewport: true,
  });

  return { imagem, largura: LARGURA_JANELA, altura };
}
