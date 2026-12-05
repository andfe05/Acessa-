// Responsável: Ysmael
// Regras próprias do eMAG 3.1 que a axe-core não verifica.
// Sugestão: um arquivo por regra nesta pasta (ex.: ir-para-conteudo.js), todos chamados daqui.

/**
 * Regras previstas. O id é o valor do campo "regra" no contrato e a chave em conteudo/regras.json.
 */
export const REGRAS_EMAG = [
  'emag-ir-para-conteudo', // 1.5 Fornecer âncoras para ir direto a um bloco de conteúdo
  'emag-niveis-cabecalho', // 1.3 Utilizar corretamente os níveis de cabeçalho
  'emag-atalhos-teclado', // accesskey nos blocos principais
  'emag-pagina-acessibilidade', // link para a página de acessibilidade
  'emag-alto-contraste', // opção de alto contraste
  'emag-idioma', // 3.1 Identificar o idioma principal da página
  'emag-teclado', // 2.1 Disponibilizar todas as funções da página via teclado
];

/**
 * Roda as regras do eMAG na página. Cada falha vira um Problema com fonte "emag",
 * com os textos em português vazios e caixas null (preenchidas depois).
 *
 * @param {import('puppeteer').Page} page  Página já aberta por abrirPagina()
 * @returns {Promise<{
 *   problemas: import('../index.js').Problema[],
 *   aprovadas: import('../index.js').RegraAprovada[]
 * }>}
 */
// eslint-disable-next-line no-unused-vars
export async function rodarEmag(page) {
  // TODO (Ysmael): implementar cada regra de REGRAS_EMAG com page.evaluate().
  throw new Error('Não implementado');
}
