// Responsável: André
// Gera o relatório em PDF abrindo a página de relatório da Clara (public/relatorio.html) no
// Chromium e mandando "imprimir em PDF". O visual do PDF é o da página: para mudar o PDF,
// mude o relatorio.html (e o CSS de impressão, @media print e @page).
//
// COMBINADO COM A CLARA: quando o relatório terminar de montar (dados carregados e tudo na
// tela), a página marca <body data-pronto="true">. Se der erro ao carregar, marca
// data-pronto="erro". O PDF espera esse sinal por até 20 s; sem o sinal, imprime mesmo assim.
/* global document -- as funções passadas para page.evaluate() rodam dentro da página */
import { abrirNavegador } from './motor/index.js';
import { ErroAnalise } from './analise/erros.js';
import { enfileirar } from './analise/fila.js';
import { bloquearRedeInterna, criarVerificadorDeHost } from './analise/seguranca.js';

/** Quanto esperar o sinal data-pronto da página do relatório. */
const ESPERA_PRONTO_MS = 20_000;

/** Endereço do próprio servidor, visto de dentro dele. */
function enderecoInterno() {
  return process.env.URL_INTERNA || `http://127.0.0.1:${Number(process.env.PORT) || 3000}`;
}

/**
 * Gera o relatório em PDF abrindo public/relatorio.html?id=... com o Puppeteer.
 *
 * Usa a mesma fila das análises (cada PDF abre um Chromium).
 *
 * @param {string} idAnalise
 * @param {{ pagina?: string, porta?: number }} [opcoes]  Outra página (para testes) e a porta
 *   do servidor, se não for a do .env
 * @returns {Promise<Uint8Array>}  O PDF pronto para enviar na resposta
 * @throws {ErroAnalise} se a página do relatório avisar que deu erro (data-pronto="erro")
 */
export function gerarPdf(idAnalise, { pagina = '/relatorio.html', porta } = {}) {
  return enfileirar(() => imprimir(idAnalise, pagina, porta));
}

async function imprimir(idAnalise, pagina, porta) {
  const base = new URL(porta ? `http://127.0.0.1:${porta}` : enderecoInterno());
  const navegador = await abrirNavegador();
  try {
    const page = await navegador.newPage();
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
    await protegerPagina(page, base);

    const endereco = new URL(`${pagina}?id=${encodeURIComponent(idAnalise)}`, base);
    // Não espera a rede parar: o sinal data-pronto (abaixo) diz quando a página terminou.
    await page.goto(endereco.href, { waitUntil: 'domcontentloaded', timeout: 30_000 });

    const pronto = await page
      .waitForFunction(() => document.body?.dataset.pronto, { timeout: ESPERA_PRONTO_MS })
      .then((sinal) => sinal.jsonValue())
      .catch(() => null); // página ainda sem o sinal: imprime assim mesmo
    if (pronto === 'erro') {
      throw new ErroAnalise('Não foi possível montar o relatório desta análise.');
    }

    // Espera as fontes e imagens (o print da página pode ser grande).
    await page.evaluate(() => document.fonts.ready);
    await page.waitForNetworkIdle({ idleTime: 300, timeout: 10_000 }).catch(() => {});

    await page.emulateMediaType('print');
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true, // se o relatório tiver @page { size; margin }, vale o do CSS
      margin: { top: '16mm', bottom: '18mm', left: '14mm', right: '14mm' },
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%;padding:0 14mm;font-size:8px;color:#555;font-family:Arial,sans-serif;display:flex;justify-content:space-between">' +
        '<span>Relatório gerado pelo Acessa+</span>' +
        '<span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>',
    });
  } finally {
    await navegador.close().catch(() => {});
  }
}

/** Sites que a página carrega mas que não servem para o PDF (o VLibras e os arquivos dele). */
const SITES_DISPENSAVEIS = ['vlibras.gov.br', 'cdn.jsdelivr.net'];

/**
 * Bloqueia o que não serve para o PDF (VLibras) e, em produção, a rede interna.
 *
 * O relatório mostra trechos de HTML de sites de terceiros. Se algum deles virasse código de
 * verdade na página, ele poderia tentar acessar a rede interna pelo Chromium do servidor.
 * Por isso, em produção, só o próprio servidor e endereços públicos são liberados.
 */
async function protegerPagina(page, base) {
  const bloquear = bloquearRedeInterna();
  const permitido = criarVerificadorDeHost();
  await page.setRequestInterception(true);
  page.on('request', async (requisicao) => {
    if (requisicao.isInterceptResolutionHandled()) return;
    let endereco;
    try {
      endereco = new URL(requisicao.url());
    } catch {
      return requisicao.abort('blockedbyclient');
    }
    let liberado;
    if (SITES_DISPENSAVEIS.some((site) => endereco.hostname.endsWith(site))) {
      liberado = false; // não aparece no PDF e atrasa a página
    } else if (
      !bloquear ||
      endereco.origin === base.origin ||
      ['data:', 'blob:'].includes(endereco.protocol)
    ) {
      liberado = true;
    } else {
      liberado =
        ['http:', 'https:'].includes(endereco.protocol) && (await permitido(endereco.hostname));
    }
    if (requisicao.isInterceptResolutionHandled()) return;
    return liberado ? requisicao.continue() : requisicao.abort('blockedbyclient');
  });
}
