// Responsável: Kayk

/**
 * Simula a tecla Tab até o foco voltar ao começo e registra a ordem de foco, com a posição
 * de cada elemento. No fim da lista, acrescenta os elementos clicáveis que o teclado não
 * alcança, com ordem null e alcancavel false.
 *
 * @param {import('puppeteer').Page} page
 * @returns {Promise<import('./index.js').ItemTeclado[]>}  [{ ordem, seletor, caixa, alcancavel }]
 */
// eslint-disable-next-line no-unused-vars
export async function ordemTeclado(page) {
  // TODO (Kayk): page.keyboard.press('Tab') em laço, lendo document.activeElement.
  throw new Error('Não implementado');
}
