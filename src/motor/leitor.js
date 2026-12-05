// Responsável: Kayk

/**
 * Monta a lista do simulador de leitor de tela a partir de page.accessibility.snapshot():
 * cada elemento na ordem em que o leitor anuncia, com o papel em português
 * ("botão", "link", "imagem", "campo de texto", "título nível 2"...) e o nome anunciado.
 *
 * @param {import('puppeteer').Page} page
 * @returns {Promise<import('./index.js').ItemLeitor[]>}  [{ ordem, papel, nome, problema }]
 */
// eslint-disable-next-line no-unused-vars
export async function leitorDeTela(page) {
  // TODO (Kayk): percorrer a árvore de acessibilidade e traduzir os papéis.
  throw new Error('Não implementado');
}
