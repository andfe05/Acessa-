// Responsável: Brenda
// Simulador de daltonismo: mostra o print da página como pessoas com 4 tipos de daltonismo veem.
// Usa filtros SVG (feColorMatrix) aplicados à imagem, sem precisar do servidor.

/** Tipos do seletor, na ordem em que aparecem. */
export const TIPOS_DALTONISMO = ['protanopia', 'deuteranopia', 'tritanopia', 'acromatopsia'];

/**
 * Monta o simulador dentro do container: o print, um seletor com os 4 tipos (e "visão
 * normal") e o filtro SVG correspondente.
 *
 * @param {HTMLElement} container
 * @param {{ screenshot: { url: string, largura: number, altura: number } }} analise
 *   Resultado da análise (docs/contrato-analise.md). Use analise.screenshot.
 */
// eslint-disable-next-line no-unused-vars
export function iniciarDaltonismo(container, analise) {
  // TODO (Brenda): criar o <svg> com um <filter> por tipo e aplicar com style.filter = 'url(#...)'.
  throw new Error('Não implementado');
}
