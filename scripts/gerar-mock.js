// Responsável: André
// Gera public/mocks/analise.json e public/mocks/print-exemplo.png a partir de
// public/mocks/pagina-exemplo.html, seguindo docs/contrato-analise.md.
//
// É uma versão SIMPLIFICADA do motor, feita só para o frontend ter dados reais de exemplo
// (caixas que batem com o print). O motor de verdade fica em src/motor/ (Ysmael e Kayk).
//
// Uso: npm run gerar-mock
import { AxePuppeteer } from '@axe-core/puppeteer';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { abrirNavegador, abrirPagina, LARGURA_JANELA } from '../src/motor/index.js';
import { TAGS_WCAG } from '../src/motor/axe.js';
import { ALTURA_MAXIMA_PRINT } from '../src/motor/print.js';
import { PESOS } from '../src/nota.js';

const caminho = (relativo) => fileURLToPath(new URL(relativo, import.meta.url));
const PAGINA = caminho('../public/mocks/pagina-exemplo.html');
const SAIDA_JSON = caminho('../public/mocks/analise.json');
const SAIDA_PRINT = caminho('../public/mocks/print-exemplo.png');
const REGRAS = caminho('../conteudo/regras.json');

const GRAVIDADES = { critical: 'critico', serious: 'serio', moderate: 'moderado', minor: 'leve' };
const ORDEM_GRAVIDADE = ['critico', 'serio', 'moderado', 'leve'];
const PRINCIPIOS = { 1: 'perceptivel', 2: 'operavel', 3: 'compreensivel', 4: 'robusto' };

// Regras do eMAG verificadas pelo mock (o motor real terá mais).
const META_EMAG = {
  'emag-ir-para-conteudo': { principio: 'operavel', nivel: 'A', gravidade: 'serio' },
  'emag-niveis-cabecalho': { principio: 'perceptivel', nivel: 'A', gravidade: 'moderado' },
  'emag-teclado': { principio: 'operavel', nivel: 'A', gravidade: 'critico' },
  'emag-alto-contraste': { principio: 'perceptivel', nivel: null, gravidade: 'moderado' },
};

const PAPEIS = {
  link: 'link',
  button: 'botão',
  image: 'imagem',
  img: 'imagem',
  textbox: 'campo de texto',
  searchbox: 'campo de busca',
  checkbox: 'caixa de seleção',
  radio: 'botão de opção',
  combobox: 'lista de opções',
  StaticText: 'texto',
  navigation: 'navegação',
  banner: 'cabeçalho',
  main: 'conteúdo principal',
  contentinfo: 'rodapé',
  region: 'região',
  list: 'lista',
  listitem: 'item de lista',
};

function principioDasTags(tags) {
  const criterio = tags.find((t) => /^wcag\d{3,}$/.test(t));
  return PRINCIPIOS[criterio?.[4]] ?? 'robusto';
}

function nivelDasTags(tags) {
  return tags.some((t) => /^wcag2\d?aa$/.test(t)) ? 'AA' : 'A';
}

// ---------------------------------------------------------------------------
// Funções que rodam DENTRO da página (page.evaluate). Não podem usar nada de fora.
// ---------------------------------------------------------------------------

/** Verifica as regras do eMAG do mock e devolve as falhas com os seletores. */
function verificarEmagNaPagina() {
  function seletorUnico(el) {
    if (el.id) return `#${CSS.escape(el.id)}`;
    const partes = [];
    while (el && el !== document.documentElement) {
      const irmaos = [...el.parentElement.children].filter((i) => i.tagName === el.tagName);
      const tag = el.tagName.toLowerCase();
      partes.unshift(irmaos.length > 1 ? `${tag}:nth-of-type(${irmaos.indexOf(el) + 1})` : tag);
      el = el.parentElement;
    }
    return partes.join(' > ');
  }
  const trecho = (el) => el.outerHTML.slice(0, 300);
  const paginaInteira = {
    seletor: 'html',
    html: document.documentElement.outerHTML.match(/^<html[^>]*>/)[0],
  };

  const falhas = [];

  // 1.5 Link "Ir para o conteúdo" entre os primeiros links da página
  const primeirosLinks = [...document.querySelectorAll('a[href]')].slice(0, 3);
  const temPular = primeirosLinks.some(
    (a) => a.getAttribute('href').startsWith('#') && /conte[uú]do/i.test(a.textContent),
  );
  if (!temPular) falhas.push({ regra: 'emag-ir-para-conteudo', ocorrencias: [paginaInteira] });

  // 1.3 Títulos sem pular nível
  let nivelAnterior = 0;
  const saltos = [];
  for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const nivel = Number(h.tagName[1]);
    if (nivelAnterior && nivel > nivelAnterior + 1) {
      saltos.push({ seletor: seletorUnico(h), html: trecho(h) });
    }
    nivelAnterior = nivel;
  }
  if (saltos.length) falhas.push({ regra: 'emag-niveis-cabecalho', ocorrencias: saltos });

  // 2.1 Elementos clicáveis que o teclado não alcança
  const focaveis = 'a[href], button, input, select, textarea, summary, [tabindex]';
  const inalcancaveis = [...document.querySelectorAll('[onclick]')]
    .filter((el) => !el.matches(focaveis) || el.tabIndex < 0)
    .map((el) => ({ seletor: seletorUnico(el), html: trecho(el) }));
  if (inalcancaveis.length) falhas.push({ regra: 'emag-teclado', ocorrencias: inalcancaveis });

  // Opção de alto contraste
  const temContraste = [...document.querySelectorAll('a, button')].some((el) =>
    /contraste/i.test(el.textContent),
  );
  if (!temContraste) falhas.push({ regra: 'emag-alto-contraste', ocorrencias: [paginaInteira] });

  return falhas;
}

/** Posição do elemento no print. null para html/body (problema da página inteira). */
function medirNaPagina(seletor) {
  const el = document.querySelector(seletor);
  if (!el || el === document.documentElement || el === document.body) return null;
  const r = el.getBoundingClientRect();
  return {
    x: Math.round(r.left + window.scrollX),
    y: Math.round(r.top + window.scrollY),
    largura: Math.round(r.width),
    altura: Math.round(r.height),
  };
}

/** Elemento que está com o foco agora, ou null se o foco saiu da página. */
function focoAtualNaPagina() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  let seletor;
  if (el.id) {
    seletor = `#${CSS.escape(el.id)}`;
  } else {
    const partes = [];
    let atual = el;
    while (atual && atual !== document.documentElement) {
      const irmaos = [...atual.parentElement.children].filter((i) => i.tagName === atual.tagName);
      const tag = atual.tagName.toLowerCase();
      partes.unshift(irmaos.length > 1 ? `${tag}:nth-of-type(${irmaos.indexOf(atual) + 1})` : tag);
      atual = atual.parentElement;
    }
    seletor = partes.join(' > ');
  }
  const r = el.getBoundingClientRect();
  return {
    seletor,
    caixa: {
      x: Math.round(r.left + window.scrollX),
      y: Math.round(r.top + window.scrollY),
      largura: Math.round(r.width),
      altura: Math.round(r.height),
    },
  };
}

// ---------------------------------------------------------------------------
// Etapas (na mesma ordem do motor real)
// ---------------------------------------------------------------------------

async function etapaAxe(page) {
  const resultado = await new AxePuppeteer(page).withTags(TAGS_WCAG).analyze();
  const problemas = resultado.violations.map((v) => ({
    regra: v.id,
    fonte: 'axe',
    principio: principioDasTags(v.tags),
    nivel: nivelDasTags(v.tags),
    gravidade: GRAVIDADES[v.impact] ?? 'moderado',
    tituloOriginal: v.help,
    ocorrencias: v.nodes.map((n) => ({
      seletor: typeof n.target[0] === 'string' ? n.target[0] : String(n.target[0]),
      html: n.html,
    })),
  }));
  const aprovadas = resultado.passes.map((p) => ({
    regra: p.id,
    fonte: 'axe',
    principio: principioDasTags(p.tags),
  }));
  return { problemas, aprovadas };
}

async function etapaEmag(page) {
  const falhas = await page.evaluate(verificarEmagNaPagina);
  const regrasComFalha = new Set(falhas.map((f) => f.regra));
  const problemas = falhas.map((f) => ({ ...f, fonte: 'emag', ...META_EMAG[f.regra] }));
  const aprovadas = Object.entries(META_EMAG)
    .filter(([regra]) => !regrasComFalha.has(regra))
    .map(([regra, meta]) => ({ regra, fonte: 'emag', principio: meta.principio }));
  return { problemas, aprovadas };
}

async function etapaLeitor(page, textosInalcancaveis) {
  const raiz = await page.accessibility.snapshot({ interestingOnly: false });
  const itens = [];
  let nivelAnterior = 0;

  function visitar(no, nomePai) {
    const papelOriginal = no.role;
    // Texto repetido dentro de link, botão ou título: o leitor já anunciou pelo pai.
    const repetido = papelOriginal === 'StaticText' && no.name === nomePai;
    let papel = PAPEIS[papelOriginal];
    if (papelOriginal === 'heading') papel = `título nível ${no.level}`;

    if (papel && !repetido && papelOriginal !== 'RootWebArea') {
      const nome = (no.name ?? '').trim();
      let problema = null;
      if (papel === 'imagem' && !nome) {
        problema = 'Imagem sem descrição: o leitor não tem o que anunciar.';
      } else if (papel === 'campo de texto' && !nome) {
        problema = 'Campo sem rótulo: a pessoa não sabe o que digitar.';
      } else if (papelOriginal === 'heading') {
        if (nivelAnterior && no.level > nivelAnterior + 1) {
          problema = `O título pula do nível ${nivelAnterior} para o ${no.level}.`;
        }
        nivelAnterior = no.level;
      } else if (papel === 'texto' && textosInalcancaveis.includes(nome)) {
        problema = 'Parece um botão na tela, mas o leitor anuncia só como texto.';
      }
      itens.push({ ordem: itens.length + 1, papel, nome, problema });
    }
    for (const filho of no.children ?? []) {
      visitar(filho, ['link', 'button', 'heading'].includes(papelOriginal) ? no.name : null);
    }
  }

  if (raiz) visitar(raiz, null);
  return itens;
}

async function etapaTeclado(page, inalcancaveis) {
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  const itens = [];
  const vistos = new Set();
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press('Tab');
    const foco = await page.evaluate(focoAtualNaPagina);
    if (!foco || vistos.has(foco.seletor)) break;
    vistos.add(foco.seletor);
    itens.push({ ordem: itens.length + 1, ...foco, alcancavel: true });
  }
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  for (const o of inalcancaveis) {
    itens.push({
      ordem: null,
      seletor: o.seletor,
      caixa: await page.evaluate(medirNaPagina, o.seletor),
      alcancavel: false,
    });
  }
  return itens;
}

async function etapaPosicoes(page, problemas) {
  for (const p of problemas) {
    for (const o of p.ocorrencias) {
      o.caixa = await page.evaluate(medirNaPagina, o.seletor);
    }
  }
  return problemas;
}

async function etapaPrint(page) {
  const altura = await page.evaluate(() => document.documentElement.scrollHeight);
  const alturaPrint = Math.min(altura, ALTURA_MAXIMA_PRINT);
  await page.screenshot({
    path: SAIDA_PRINT,
    clip: { x: 0, y: 0, width: LARGURA_JANELA, height: alturaPrint },
    captureBeyondViewport: true,
  });
  return { url: '/mocks/print-exemplo.png', largura: LARGURA_JANELA, altura: alturaPrint };
}

// Versão simplificada do cálculo da nota (o real é do Kayk, em src/nota.js).
// Simplificação: a axe-core não informa a gravidade das regras aprovadas,
// então aqui cada regra aprovada vale o peso "moderado".
function etapaNota(problemas, aprovadas) {
  const soma = { geral: [0, 0] };
  for (const principio of Object.values(PRINCIPIOS)) soma[principio] = [0, 0];

  const somar = (principio, peso, aprovada) => {
    for (const chave of ['geral', principio]) {
      soma[chave][1] += peso;
      if (aprovada) soma[chave][0] += peso;
    }
  };
  for (const a of aprovadas) somar(a.principio, PESOS.moderado, true);
  for (const p of problemas) somar(p.principio, PESOS[p.gravidade], false);

  const nota = {};
  for (const [chave, [aprovado, total]] of Object.entries(soma)) {
    nota[chave] = total === 0 ? 100 : Math.round((aprovado / total) * 100);
  }

  const resumo = { critico: 0, serio: 0, moderado: 0, leve: 0, regrasAprovadas: aprovadas.length };
  for (const p of problemas) resumo[p.gravidade] += p.ocorrencias.length;

  return { nota, resumo };
}

function juntarTextos(problemas, regras) {
  const ordenados = [...problemas].sort(
    (a, b) =>
      ORDEM_GRAVIDADE.indexOf(a.gravidade) - ORDEM_GRAVIDADE.indexOf(b.gravidade) ||
      a.fonte.localeCompare(b.fonte),
  );
  return ordenados.map((p, i) => {
    const id = `p${i + 1}`;
    const texto = regras[p.regra];
    if (!texto) {
      console.warn(`  Aviso: a regra "${p.regra}" não tem texto em conteudo/regras.json.`);
    }
    return {
      id,
      regra: p.regra,
      fonte: p.fonte,
      principio: p.principio,
      nivel: p.nivel,
      gravidade: p.gravidade,
      titulo: texto?.titulo ?? p.tituloOriginal ?? p.regra,
      explicacao: texto?.explicacao ?? '',
      quemAfeta: texto?.quemAfeta ?? [],
      comoCorrigir: texto?.comoCorrigir ?? '',
      referencias: texto?.referencias ?? { wcag: [], emag: [] },
      ocorrencias: p.ocorrencias.map((o, j) => ({
        id: `${id}-o${j + 1}`,
        seletor: o.seletor,
        html: o.html,
        caixa: o.caixa ?? null,
      })),
    };
  });
}

// ---------------------------------------------------------------------------

const inicio = Date.now();
const regras = JSON.parse(await readFile(REGRAS, 'utf8'));
const navegador = await abrirNavegador();

try {
  console.log('Abrindo a página de exemplo...');
  const page = await abrirPagina(navegador, { url: pathToFileURL(PAGINA).href });

  console.log('axe-core...');
  const axe = await etapaAxe(page);

  console.log('eMAG...');
  const emag = await etapaEmag(page);
  const inalcancaveis = emag.problemas.find((p) => p.regra === 'emag-teclado')?.ocorrencias ?? [];
  const textosInalcancaveis = await page.evaluate(
    (seletores) => seletores.map((s) => document.querySelector(s)?.textContent.trim() ?? ''),
    inalcancaveis.map((o) => o.seletor),
  );

  console.log('Leitor de tela...');
  const leitorDeTela = await etapaLeitor(page, textosInalcancaveis);

  console.log('Ordem do teclado...');
  const ordemTeclado = await etapaTeclado(page, inalcancaveis);

  console.log('Posições...');
  const comCaixas = await etapaPosicoes(page, [...axe.problemas, ...emag.problemas]);

  console.log('Print...');
  const screenshot = await etapaPrint(page);

  console.log('Nota...');
  const { nota, resumo } = etapaNota(comCaixas, [...axe.aprovadas, ...emag.aprovadas]);

  const analise = {
    id: 'mock',
    origem: 'url',
    url: 'https://prefeitura-vila-exemplo.example/',
    status: 'concluida',
    mensagem: null,
    criadaEm: new Date().toISOString(),
    duracaoMs: Date.now() - inicio,
    nota,
    resumo,
    screenshot,
    problemas: juntarTextos(comCaixas, regras),
    leitorDeTela,
    ordemTeclado,
  };

  await writeFile(SAIDA_JSON, JSON.stringify(analise, null, 2) + '\n');
  console.log(
    `\nPronto: ${analise.problemas.length} problemas, nota geral ${nota.geral}.` +
      '\n  public/mocks/analise.json\n  public/mocks/print-exemplo.png',
  );
} catch (erro) {
  console.error('\nNão foi possível gerar o mock:', erro.message);
  process.exitCode = 1;
} finally {
  await navegador.close();
}
