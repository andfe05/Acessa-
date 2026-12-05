// Responsável: Brenda
// Simulador de navegação por teclado: números sobre o print na ordem do Tab e aviso dos
// elementos que o teclado não alcança.

/**
 * Monta o simulador dentro do container: o print com um número sobre cada elemento, na ordem
 * de analise.ordemTeclado, e uma lista dos itens com alcancavel === false.
 * As caixas estão em pixels do print: multiplique pela escala da imagem na tela.
 *
 * @param {HTMLElement} container
 * @param {{
 *   screenshot: { url: string, largura: number, altura: number },
 *   ordemTeclado: Array<{ ordem: number | null, seletor: string,
 *     caixa: { x: number, y: number, largura: number, altura: number } | null,
 *     alcancavel: boolean }>
 * }} analise  Resultado da análise (docs/contrato-analise.md)
 */
// eslint-disable-next-line no-unused-vars
export function iniciarTeclado(container, analise) {
  // TODO (Brenda): camada sobre a imagem com os números posicionados pelas caixas.
  throw new Error('Não implementado');
}
