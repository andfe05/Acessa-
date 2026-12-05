// Responsável: Brenda
// Simulador de baixa visão: mostra o print da página com desfoque e redução de contraste,
// em níveis diferentes, para entender como pessoas com baixa visão percebem a página.

/** Níveis do seletor (o grupo pode ajustar os valores). */
export const NIVEIS_BAIXA_VISAO = [
  { id: 'leve', nome: 'Leve', desfoquePx: 1.5, contraste: 0.8 },
  { id: 'moderada', nome: 'Moderada', desfoquePx: 3, contraste: 0.6 },
  { id: 'severa', nome: 'Severa', desfoquePx: 6, contraste: 0.4 },
];

/**
 * Monta o simulador dentro do container: o print e um seletor de nível que aplica
 * filter: blur() contrast() na imagem.
 *
 * @param {HTMLElement} container
 * @param {{ screenshot: { url: string, largura: number, altura: number } }} analise
 *   Resultado da análise (docs/contrato-analise.md). Use analise.screenshot.
 */
// eslint-disable-next-line no-unused-vars
export function iniciarBaixaVisao(container, analise) {
  // TODO (Brenda): seletor de nível (rádios com rótulo) e filtro CSS na imagem.
  throw new Error('Não implementado');
}
