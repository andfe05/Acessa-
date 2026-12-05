// Responsável: André

/**
 * Gera o relatório em PDF abrindo public/relatorio.html?id=... com o Puppeteer.
 *
 * @param {string} idAnalise
 * @returns {Promise<Buffer>}  O PDF pronto para enviar na resposta
 */
// eslint-disable-next-line no-unused-vars
export async function gerarPdf(idAnalise) {
  // TODO (André): page.goto(relatorio.html?id=...) e page.pdf({ format: 'A4' }).
  throw new Error('Não implementado');
}
