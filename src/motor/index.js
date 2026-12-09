// Responsáveis: Ysmael e Kayk (funções do motor), André (orquestração)
// Ponto de entrada do motor de análise. A rota POST /api/analises chama analisar().
// O formato de cada tipo abaixo está explicado em docs/contrato-analise.md.
import puppeteer from 'puppeteer';

import { rodarAxe } from './axe.js';
import { rodarEmag } from './emag/index.js';
import { leitorDeTela } from './leitor.js';
import { ordemTeclado } from './teclado.js';
import { medirPosicoes, tirarPrint } from './print.js';
import {
  calcularNotaProvisoria,
  leitorDeTelaProvisorio,
  ordemTecladoProvisoria,
} from './provisorio.js';
import { calcularNota } from '../nota.js';
import { ErroAnalise, mensagemDoStatus } from '../analise/erros.js';
import { criarVerificadorDeHost } from '../analise/seguranca.js';

/** Largura da janela usada em todas as análises, em pixels. */
export const LARGURA_JANELA = 1366;
/** Altura inicial da janela, em pixels. O print usa a altura da página inteira. */
export const ALTURA_JANELA = 768;
/** Tempo máximo para abrir uma página, em milissegundos. */
export const TEMPO_LIMITE_MS = 30_000;
/** Depois de abrir, quanto tempo esperar a página parar de carregar coisas (imagens, scripts). */
const ESPERA_REDE_MS = 5_000;
/** Tempo máximo da análise inteira. Passou disso, o navegador é fechado. */
export const TEMPO_MAXIMO_ANALISE_MS = 120_000;

/**
 * @typedef {'critico' | 'serio' | 'moderado' | 'leve'} Gravidade
 * @typedef {'perceptivel' | 'operavel' | 'compreensivel' | 'robusto'} Principio
 *
 * @typedef {object} Caixa Posição em pixels do print, com origem no canto superior esquerdo.
 * @property {number} x
 * @property {number} y
 * @property {number} largura
 * @property {number} altura
 *
 * @typedef {object} Ocorrencia
 * @property {string} id         Ex.: "p1-o1"
 * @property {string} seletor    Seletor CSS do elemento
 * @property {string} html       Trecho do HTML do elemento
 * @property {Caixa | null} caixa  null quando o problema é da página inteira
 *
 * @typedef {object} Problema
 * @property {string} id          Ex.: "p1"
 * @property {string} regra       Id da regra da axe-core (ex.: "image-alt") ou do eMAG (ex.: "emag-teclado")
 * @property {'axe' | 'emag'} fonte
 * @property {Principio} principio
 * @property {'A' | 'AA' | null} nivel  null para regras do eMAG sem critério WCAG equivalente
 * @property {Gravidade} gravidade
 * @property {string} titulo
 * @property {string} explicacao
 * @property {string[]} quemAfeta
 * @property {string} comoCorrigir
 * @property {{ wcag: string[], emag: string[] }} referencias
 * @property {Ocorrencia[]} ocorrencias
 *
 * @typedef {object} OcorrenciaMotor  Ocorrência como sai do motor, antes de a rota dar o id.
 * @property {string} seletor
 * @property {string} html
 * @property {Caixa | null} caixa  null até medirPosicoes() preencher
 *
 * @typedef {object} ProblemaMotor  Problema como sai do motor (axe.js e emag/), antes de a
 *   rota juntar os textos de conteudo/regras.json e dar os ids "p1", "p1-o1"...
 * @property {string} regra
 * @property {'axe' | 'emag'} fonte
 * @property {Principio} principio
 * @property {'A' | 'AA' | null} nivel
 * @property {Gravidade} gravidade
 * @property {string} tituloOriginal  Título de reserva: o da axe-core (em inglês) ou o do eMAG
 *   (em português), usado quando a regra ainda não tem texto em conteudo/regras.json
 * @property {OcorrenciaMotor[]} ocorrencias
 *
 * @typedef {object} RegraAprovada
 * @property {string} regra
 * @property {'axe' | 'emag'} fonte
 * @property {Principio} principio
 * @property {Gravidade | null} gravidade  Do eMAG sempre vem. Da axe-core vem null, porque
 *   ela não informa a gravidade das regras em que a página passou.
 *
 * @typedef {object} Print  Print da página, ainda não enviado ao armazenamento.
 * @property {Uint8Array} imagem  PNG
 * @property {number} largura     Sempre LARGURA_JANELA (1366)
 * @property {number} altura      No máximo ALTURA_MAXIMA_PRINT (8.000)
 *
 * @typedef {object} ItemLeitor
 * @property {number} ordem
 * @property {string} papel       Em português: "botão", "link", "imagem", "campo de texto"...
 * @property {string} nome        O que o leitor anuncia ("" quando não tem nome)
 * @property {string | null} problema  Texto curto em português, ou null
 *
 * @typedef {object} ItemTeclado
 * @property {number | null} ordem  null quando o teclado não alcança o elemento
 * @property {string} seletor
 * @property {Caixa | null} caixa
 * @property {boolean} alcancavel
 *
 * @typedef {object} Nota
 * @property {number} geral
 * @property {number} perceptivel
 * @property {number} operavel
 * @property {number} compreensivel
 * @property {number} robusto
 *
 * @typedef {object} Resumo
 * @property {number} critico
 * @property {number} serio
 * @property {number} moderado
 * @property {number} leve
 * @property {number} regrasAprovadas
 *
 * @typedef {object} Screenshot
 * @property {string} url
 * @property {number} largura
 * @property {number} altura
 */

/**
 * Abre o Chromium do Puppeteer.
 * @returns {Promise<import('puppeteer').Browser>}
 */
export function abrirNavegador() {
  return puppeteer.launch({
    headless: true,
    defaultViewport: { width: LARGURA_JANELA, height: ALTURA_JANELA, deviceScaleFactor: 1 },
    // Muitos sites públicos têm o certificado HTTPS vencido. Como só lemos a página (nada de
    // login ou dados pessoais), seguimos mesmo assim em vez de recusar a análise.
    acceptInsecureCerts: true,
    // No Docker do deploy o Chrome roda como root, e aí ele exige --no-sandbox.
    // --disable-dev-shm-usage evita travar por falta de memória compartilhada no contêiner.
    args: process.env.NODE_ENV === 'production' ? ['--no-sandbox', '--disable-dev-shm-usage'] : [],
  });
}

/**
 * Abre uma nova aba com a página a analisar, já em 1366 px de largura.
 * Se o site responder com erro HTTP (404, 500...), lança ErroAnalise com a mensagem pronta.
 *
 * @param {import('puppeteer').Browser} navegador
 * @param {{ url?: string, html?: string }} entrada  Endereço do site ou HTML colado
 * @param {{ bloquearRedeInterna?: boolean }} [opcoes]  true no servidor publicado
 * @returns {Promise<import('puppeteer').Page>}
 */
export async function abrirPagina(navegador, { url, html }, { bloquearRedeInterna = false } = {}) {
  const page = await navegador.newPage();
  await page.setViewport({ width: LARGURA_JANELA, height: ALTURA_JANELA, deviceScaleFactor: 1 });
  page.setDefaultTimeout(TEMPO_LIMITE_MS);

  // Alguns sites recusam navegadores que se identificam como "HeadlessChrome".
  const agente = (await navegador.userAgent()).replace('HeadlessChrome', 'Chrome');
  await page.setUserAgent(agente);
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'pt-BR,pt;q=0.9' });
  // Sempre o tema claro. Sem isso o Chromium herda o tema escuro do sistema e páginas sem cor
  // de fundo saem pretas no print (e o contraste medido muda).
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);

  if (bloquearRedeInterna) await bloquearRequisicoesInternas(page);

  // Espera o "load" (até 30 s) e depois até 5 s para a rede acalmar. Esperar direto pela rede
  // parada estourava o tempo em sites que nunca param de carregar (chat, anúncios).
  if (url) {
    const resposta = await page.goto(url, { waitUntil: 'load', timeout: TEMPO_LIMITE_MS });
    const status = resposta?.status() ?? 200;
    if (status >= 400) throw new ErroAnalise(mensagemDoStatus(status));
  } else {
    await page.setContent(html, { waitUntil: 'load', timeout: TEMPO_LIMITE_MS });
  }
  await page.waitForNetworkIdle({ idleTime: 500, timeout: ESPERA_REDE_MS }).catch(() => {});
  return page;
}

/**
 * Cancela toda requisição da página para a rede interna ou para endereços que não sejam
 * http/https (ex.: file://). Ver src/analise/seguranca.js.
 * @param {import('puppeteer').Page} page
 */
async function bloquearRequisicoesInternas(page) {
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
    if (['data:', 'blob:', 'about:'].includes(endereco.protocol)) return requisicao.continue();
    const liberado =
      ['http:', 'https:'].includes(endereco.protocol) && (await permitido(endereco.hostname));
    if (requisicao.isInterceptResolutionHandled()) return;
    return liberado ? requisicao.continue() : requisicao.abort('blockedbyclient');
  });
}

/**
 * Roda uma etapa do Kayk. Enquanto a função dele ainda responder "Não implementado", usa a
 * versão provisória (src/motor/provisorio.js) e avisa uma vez no terminal.
 */
const avisados = new Set();
async function etapaDoKayk(nome, funcao, provisoria) {
  try {
    return await funcao();
  } catch (erro) {
    if (erro?.message !== 'Não implementado') throw erro;
    if (!avisados.has(nome)) {
      avisados.add(nome);
      console.warn(`Motor: ${nome} ainda não foi implementado; usando a versão provisória.`);
    }
    return provisoria();
  }
}

/**
 * Analisa um site e devolve o resultado do motor. A rota completa o resultado antes de salvar:
 * envia o print ao armazenamento (vira "screenshot"), junta os textos de conteudo/regras.json
 * aos problemas e acrescenta id, status e datas.
 *
 * Ordem: abrir a página → axe → eMAG → leitor → teclado → posições → print → nota.
 *
 * Se as funções do Kayk ainda não existirem, usa as versões provisórias (provisorio.js).
 * Se a análise passar de TEMPO_MAXIMO_ANALISE_MS (2 minutos), o navegador é fechado e a
 * análise termina com erro.
 *
 * @param {{ url?: string, html?: string }} entrada
 * @param {{ bloquearRedeInterna?: boolean }} [opcoes]  true no servidor publicado
 * @returns {Promise<{
 *   nota: Nota, resumo: Resumo, print: Print, problemas: ProblemaMotor[],
 *   leitorDeTela: ItemLeitor[], ordemTeclado: ItemTeclado[], duracaoMs: number
 * }>}
 */
export async function analisar({ url, html }, { bloquearRedeInterna = false } = {}) {
  const inicio = Date.now();
  const navegador = await abrirNavegador();

  let estourouTempo = false;
  const cronometro = setTimeout(() => {
    estourouTempo = true;
    navegador.close().catch(() => {});
  }, TEMPO_MAXIMO_ANALISE_MS);

  try {
    // 1. Abrir a página
    const page = await abrirPagina(navegador, { url, html }, { bloquearRedeInterna });

    // 2. axe-core (Ysmael)
    const axe = await rodarAxe(page);

    // 3. Regras do eMAG (Ysmael)
    const emag = await rodarEmag(page);

    // 4. Leitor de tela (Kayk)
    const itensLeitor = await etapaDoKayk(
      'leitorDeTela()',
      () => leitorDeTela(page),
      () => leitorDeTelaProvisorio(page, emag.problemas),
    );

    // 5. Ordem do teclado (Kayk)
    const itensTeclado = await etapaDoKayk(
      'ordemTeclado()',
      () => ordemTeclado(page),
      () => ordemTecladoProvisoria(page, emag.problemas),
    );

    // 6. Posição de cada ocorrência no print (Ysmael)
    const problemas = await medirPosicoes(page, [...axe.problemas, ...emag.problemas]);

    // 7. Print da página inteira (Ysmael). A rota envia ao armazenamento.
    const print = await tirarPrint(page);

    // 8. Nota (Kayk)
    const entradaNota = { problemas, aprovadas: [...axe.aprovadas, ...emag.aprovadas] };
    const { nota, resumo } = await etapaDoKayk(
      'calcularNota()',
      () => calcularNota(entradaNota),
      () => calcularNotaProvisoria(entradaNota),
    );

    return {
      nota,
      resumo,
      print,
      problemas,
      leitorDeTela: itensLeitor,
      ordemTeclado: itensTeclado,
      duracaoMs: Date.now() - inicio,
    };
  } catch (erro) {
    if (estourouTempo) {
      throw new ErroAnalise(
        'A análise passou do tempo máximo de 2 minutos. A página pode ser grande ou lenta demais.',
      );
    }
    throw erro;
  } finally {
    clearTimeout(cronometro);
    await navegador.close().catch(() => {});
  }
}
