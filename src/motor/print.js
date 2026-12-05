// Responsável: Ysmael

/** Altura máxima do print, em pixels. Páginas maiores são cortadas. */
export const ALTURA_MAXIMA_PRINT = 8000;

/**
 * Preenche a caixa de cada ocorrência com a posição real do elemento na página,
 * usando getBoundingClientRect() somado ao scroll. Ocorrências da página inteira
 * (ex.: falta do atributo lang) ficam com caixa null.
 *
 * @param {import('puppeteer').Page} page
 * @param {import('./index.js').Problema[]} problemas  Problemas com caixa ainda null
 * @returns {Promise<import('./index.js').Problema[]>}  Os mesmos problemas, com as caixas
 */
// eslint-disable-next-line no-unused-vars
export async function medirPosicoes(page, problemas) {
  // TODO (Ysmael): para cada ocorrência, document.querySelector(seletor).getBoundingClientRect().
  throw new Error('Não implementado');
}

/**
 * Tira o print da página inteira em 1366 px de largura, com altura máxima de 8.000 px,
 * e envia para o armazenamento (src/storage.js, do Igor).
 *
 * @param {import('puppeteer').Page} page
 * @returns {Promise<import('./index.js').Screenshot>}  { url, largura, altura }
 */
// eslint-disable-next-line no-unused-vars
export async function tirarPrint(page) {
  // TODO (Ysmael): page.screenshot({ fullPage: true }) ou clip quando passar de ALTURA_MAXIMA_PRINT.
  throw new Error('Não implementado');
}
