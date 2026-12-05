// Responsável: Ysmael
// import { AxePuppeteer } from '@axe-core/puppeteer';

/** Tags da axe-core que correspondem à WCAG 2.1 níveis A e AA. */
export const TAGS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Roda a axe-core na página com as regras da WCAG 2.1 A e AA.
 *
 * Cada violação vira um Problema com fonte "axe". Nesta etapa os textos em português
 * (titulo, explicacao, quemAfeta, comoCorrigir, referencias) ficam vazios: a rota junta
 * os textos de conteudo/regras.json. As caixas também ficam null: medirPosicoes() preenche.
 *
 * Gravidade: critical → "critico", serious → "serio", moderate → "moderado", minor → "leve".
 * Princípio: primeiro dígito do critério da WCAG nas tags (wcag111 → 1 → "perceptivel").
 *
 * @param {import('puppeteer').Page} page  Página já aberta por abrirPagina()
 * @returns {Promise<{
 *   problemas: import('./index.js').Problema[],
 *   aprovadas: import('./index.js').RegraAprovada[]
 * }>}
 */
// eslint-disable-next-line no-unused-vars
export async function rodarAxe(page) {
  // TODO (Ysmael): new AxePuppeteer(page).withTags(TAGS_WCAG).analyze() e converter o resultado.
  throw new Error('Não implementado');
}
