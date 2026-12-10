// Responsável: Ysmael
import { AxePuppeteer } from '@axe-core/puppeteer';

/** Tags da axe-core que correspondem à WCAG 2.1 níveis A e AA. */
export const TAGS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Gravidade da axe-core (impact) → gravidade do contrato. */
const GRAVIDADES = { critical: 'critico', serious: 'serio', moderate: 'moderado', minor: 'leve' };

/** Primeiro dígito do critério da WCAG → princípio. */
const PRINCIPIOS = { 1: 'perceptivel', 2: 'operavel', 3: 'compreensivel', 4: 'robusto' };

/**
 * Princípio da regra, tirado da tag do critério da WCAG (ex.: "wcag111" → 1 → "perceptivel").
 * Regras sem critério nas tags ficam em "robusto".
 * @param {string[]} tags
 */
export function principioDasTags(tags) {
  const criterio = tags.find((t) => /^wcag\d{3,}$/.test(t));
  return PRINCIPIOS[criterio?.[4]] ?? 'robusto';
}

/**
 * Nível da WCAG da regra: "AA" se tiver a tag wcag2aa ou wcag21aa, senão "A".
 * @param {string[]} tags
 */
export function nivelDasTags(tags) {
  return tags.some((t) => /^wcag2\d?aa$/.test(t)) ? 'AA' : 'A';
}

/**
 * Transforma o "target" da axe-core num seletor só. Quase sempre é uma lista com um seletor.
 * Quando o elemento está dentro de um iframe ou de um shadow DOM, a lista tem um seletor por
 * nível; nesse caso eles são juntados com " >>> " e o elemento não é medido no print
 * (document.querySelector não encontra elementos lá dentro).
 * @param {Array<string | string[]>} target
 */
export function seletorDoTarget(target) {
  return target.map((parte) => (Array.isArray(parte) ? parte.join(' >>> ') : parte)).join(' >>> ');
}

/**
 * Trecho da tag <html> só com o lang (ex.: '<html lang="pt-BR">'). Usado nos problemas da
 * página inteira: alguns sites enchem essa tag de classes, e o trecho ficava enorme e inútil.
 * @param {string} html
 */
export function simplificarTagHtml(html) {
  // \s antes de "lang": vale só o atributo lang, não data-lang nem xml:lang.
  const lang = html.match(/\slang\s*=\s*["']([^"']*)["']/i);
  return lang ? `<html lang="${lang[1]}">` : '<html>';
}

/**
 * Roda a axe-core com algumas proteções para sites pesados.
 *
 * A @axe-core/puppeteer só espera 1 segundo para a página (e cada iframe) ficar com
 * document.readyState === "complete"; se não ficar, ela desiste com o erro
 * "Page/Frame is not ready". Isso acontece em sites que continuam carregando coisas depois
 * do networkidle2. Por isso:
 *   1. antes de rodar, espera a página terminar de carregar (até 10 s);
 *   2. se der "not ready", espera mais 2 s e tenta de novo;
 *   3. se der de novo, roda sem entrar nos iframes (o conteúdo deles não é analisado).
 *
 * @param {import('puppeteer').Page} page
 */
async function analisarComAxe(page) {
  await page
    .waitForFunction(() => document.readyState === 'complete', { timeout: 10_000 })
    .catch(() => {}); // segue mesmo assim; a axe-core dá o erro se não der para rodar

  const naoPronta = (erro) => /not ready/i.test(erro?.message ?? '');

  try {
    return await new AxePuppeteer(page).withTags(TAGS_WCAG).analyze();
  } catch (erro) {
    if (!naoPronta(erro)) throw erro;
  }

  await new Promise((resolver) => setTimeout(resolver, 2000));
  try {
    return await new AxePuppeteer(page).withTags(TAGS_WCAG).analyze();
  } catch (erro) {
    if (!naoPronta(erro)) throw erro;
  }

  console.warn('axe-core: iframes não ficaram prontos; analisando sem eles.');
  // options() substitui as opções; por isso vem antes de withTags().
  return new AxePuppeteer(page).options({ iframes: false }).withTags(TAGS_WCAG).analyze();
}

/**
 * Roda a axe-core na página com as regras da WCAG 2.1 A e AA.
 *
 * Cada violação vira um ProblemaMotor com fonte "axe". Os textos em português ficam para a
 * rota, que junta conteudo/regras.json; aqui só vai o título em inglês da axe-core
 * (tituloOriginal), usado como reserva. As caixas ficam null: medirPosicoes() preenche.
 *
 * Gravidade: critical → "critico", serious → "serio", moderate → "moderado", minor → "leve".
 * Princípio: primeiro dígito do critério da WCAG nas tags (wcag111 → 1 → "perceptivel").
 *
 * @param {import('puppeteer').Page} page  Página já aberta por abrirPagina()
 * @returns {Promise<{
 *   problemas: import('./index.js').ProblemaMotor[],
 *   aprovadas: import('./index.js').RegraAprovada[]
 * }>}
 */
export async function rodarAxe(page) {
  const resultado = await analisarComAxe(page);

  const problemas = resultado.violations.map((v) => ({
    regra: v.id,
    fonte: 'axe',
    principio: principioDasTags(v.tags),
    nivel: nivelDasTags(v.tags),
    gravidade: GRAVIDADES[v.impact] ?? 'moderado',
    tituloOriginal: v.help,
    ocorrencias: v.nodes.map((n) => {
      const seletor = seletorDoTarget(n.target);
      return {
        seletor,
        html: seletor === 'html' ? simplificarTagHtml(n.html) : n.html.slice(0, 300),
        caixa: null,
      };
    }),
  }));

  const aprovadas = resultado.passes.map((p) => ({
    regra: p.id,
    fonte: 'axe',
    principio: principioDasTags(p.tags),
    gravidade: null,
  }));

  return { problemas, aprovadas };
}
