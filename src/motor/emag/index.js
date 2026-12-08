// Responsável: Ysmael
// Regras próprias do eMAG 3.1 que a axe-core não verifica. Cada regra fica num arquivo
// desta pasta e exporta um objeto com os dados da regra e a função verificar(), que roda
// dentro da página e devolve:
//   []            → a página passou na regra
//   [ocorrências] → a página falhou (cada ocorrência é { seletor, html })
//   null          → a regra não se aplica a esta página (não conta na nota)
//
// Para criar uma regra nova: copie um dos arquivos, mude os dados e o verificar(), coloque
// na lista REGRAS abaixo e peça à Maria Vitória o texto em conteudo/regras.json.
import altoContraste from './alto-contraste.js';
import atalhosTeclado from './atalhos-teclado.js';
import idioma from './idioma.js';
import irParaConteudo from './ir-para-conteudo.js';
import niveisCabecalho from './niveis-cabecalho.js';
import paginaAcessibilidade from './pagina-acessibilidade.js';
import teclado from './teclado.js';
import { instalarUtilitarios, removerUtilitarios } from './utilitarios.js';

/** As regras, na ordem em que rodam. */
const REGRAS = [
  irParaConteudo,
  niveisCabecalho,
  atalhosTeclado,
  paginaAcessibilidade,
  altoContraste,
  idioma,
  teclado,
];

/**
 * Ids das regras. É o valor do campo "regra" no contrato e a chave em conteudo/regras.json.
 */
export const REGRAS_EMAG = REGRAS.map((r) => r.regra);

/**
 * Roda as regras do eMAG na página. Cada falha vira um ProblemaMotor com fonte "emag" e
 * caixas null (medirPosicoes() preenche depois). Se uma regra der erro, ela é pulada e o
 * erro aparece no terminal, para uma regra com defeito não derrubar a análise inteira.
 *
 * @param {import('puppeteer').Page} page  Página já aberta por abrirPagina()
 * @returns {Promise<{
 *   problemas: import('../index.js').ProblemaMotor[],
 *   aprovadas: import('../index.js').RegraAprovada[]
 * }>}
 */
export async function rodarEmag(page) {
  const problemas = [];
  const aprovadas = [];

  await page.evaluate(instalarUtilitarios);
  try {
    for (const regra of REGRAS) {
      let ocorrencias;
      try {
        ocorrencias = await page.evaluate(regra.verificar);
      } catch (erro) {
        console.error(`Regra ${regra.regra} falhou e foi pulada: ${erro.message}`);
        continue;
      }

      if (ocorrencias === null) continue; // não se aplica

      if (ocorrencias.length === 0) {
        aprovadas.push({
          regra: regra.regra,
          fonte: 'emag',
          principio: regra.principio,
          gravidade: regra.gravidade,
        });
      } else {
        problemas.push({
          regra: regra.regra,
          fonte: 'emag',
          principio: regra.principio,
          nivel: regra.nivel,
          gravidade: regra.gravidade,
          tituloOriginal: regra.titulo,
          ocorrencias: ocorrencias.map((o) => ({ ...o, caixa: null })),
        });
      }
    }
  } finally {
    await page.evaluate(removerUtilitarios).catch(() => {});
  }

  return { problemas, aprovadas };
}
