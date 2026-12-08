// Responsável: André
// Observatório: ranking de acessibilidade dos sites públicos do Piauí.
//
// A lista de sites fica em conteudo/observatorio.json. Cada site da lista vira uma linha na
// tabela Site sem dono (usuarioId null), e cada reanálise vira uma Analise ligada a ele.
// O ranking usa a última análise concluída de cada site (e a anterior, para a tendência).
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { prisma } from './db.js';
import { criarAnalise } from './analise/processar.js';

const ARQUIVO_LISTA = fileURLToPath(new URL('../conteudo/observatorio.json', import.meta.url));

/**
 * @typedef {object} ItemLista
 * @property {string} id    Ex.: "prefeitura-teresina"
 * @property {string} nome
 * @property {string} tipo  Chave de "tipos"
 * @property {string} url
 */

/** Lê conteudo/observatorio.json. @returns {Promise<{ tipos: Record<string,string>, sites: ItemLista[] }>} */
export async function carregarLista() {
  const { tipos, sites } = JSON.parse(await readFile(ARQUIVO_LISTA, 'utf8'));
  return { tipos, sites };
}

/**
 * Acha (ou cria) a linha da tabela Site de um item da lista. Mantém nome e tipo em dia.
 * @param {ItemLista} item
 */
async function garantirSite(item) {
  const existente = await prisma.site.findFirst({ where: { usuarioId: null, url: item.url } });
  if (!existente) {
    return prisma.site.create({ data: { url: item.url, nome: item.nome, tipo: item.tipo } });
  }
  if (existente.nome !== item.nome || existente.tipo !== item.tipo) {
    return prisma.site.update({
      where: { id: existente.id },
      data: { nome: item.nome, tipo: item.tipo },
    });
  }
  return existente;
}

let atualizando = false;

/** true enquanto uma atualização do observatório estiver rodando. */
export const estaAtualizando = () => atualizando;

/**
 * Reanalisa os sites da lista. As análises passam pela mesma fila do resto do sistema
 * (no máximo ANALISES_SIMULTANEAS ao mesmo tempo).
 *
 * @param {{ ids?: string[], aoTerminarSite?: (resultado: object) => void }} [opcoes]
 *   ids: só estes sites (padrão: todos). aoTerminarSite: chamado a cada site que termina.
 * @returns {Promise<Array<{ id: string, nome: string, status: string, nota: number | null, mensagem: string | null }>>}
 */
export async function atualizarObservatorio({ ids, aoTerminarSite } = {}) {
  if (atualizando) throw new Error('O observatório já está sendo atualizado.');
  atualizando = true;
  try {
    const { sites } = await carregarLista();
    const escolhidos = ids?.length ? sites.filter((s) => ids.includes(s.id)) : sites;

    return await Promise.all(
      escolhidos.map(async (item) => {
        const site = await garantirSite(item);
        const analiseId = await criarAnalise({ url: item.url, siteId: site.id, esperar: true });
        const analise = await prisma.analise.findUnique({
          where: { id: analiseId },
          select: { status: true, notaGeral: true, mensagem: true },
        });
        const resultado = {
          id: item.id,
          nome: item.nome,
          status: analise.status,
          nota: analise.notaGeral,
          mensagem: analise.mensagem,
        };
        aoTerminarSite?.(resultado);
        return resultado;
      }),
    );
  } finally {
    atualizando = false;
    rankingGuardado = null; // o ranking mudou
  }
}

/**
 * As duas últimas análises concluídas de cada site do observatório, só com o que o ranking
 * usa. A consulta é em SQL para pegar só o "resumo" de dentro do resultado (JSON), em vez de
 * trazer o resultado inteiro de cada análise (que tem centenas de KB).
 */
function ultimasAnalises() {
  return prisma.$queryRaw`
    SELECT "siteId", id, "notaGeral", "criadaEm", resumo, ordem FROM (
      SELECT a."siteId", a.id, a."notaGeral", a."criadaEm", a.resultado -> 'resumo' AS resumo,
             ROW_NUMBER() OVER (PARTITION BY a."siteId" ORDER BY a."criadaEm" DESC) AS ordem
      FROM "Analise" a
      JOIN "Site" s ON s.id = a."siteId"
      WHERE s."usuarioId" IS NULL AND a.status = 'concluida'
    ) ultimas
    WHERE ordem <= 2`;
}

/** O ranking muda pouco (só quando o observatório é atualizado): fica guardado 5 minutos. */
const VALIDADE_RANKING_MS = 5 * 60 * 1000;
let rankingGuardado = null;

/**
 * Monta a resposta de GET /api/observatorio (formato em docs/contrato-analise.md).
 * Sites ainda sem análise concluída vêm no fim, com posicao e nota null.
 */
export async function montarRanking() {
  if (rankingGuardado && Date.now() - rankingGuardado.em < VALIDADE_RANKING_MS) {
    return rankingGuardado.dados;
  }

  const { tipos, sites } = await carregarLista();
  const linhasSite = await prisma.site.findMany({
    where: { usuarioId: null, url: { in: sites.map((s) => s.url) } },
    select: { id: true, url: true },
  });
  const siteIdDaUrl = new Map(linhasSite.map((s) => [s.url, s.id]));

  const porSite = new Map();
  for (const linha of await ultimasAnalises()) {
    if (!porSite.has(linha.siteId)) porSite.set(linha.siteId, []);
    porSite.get(linha.siteId)[Number(linha.ordem) - 1] = linha;
  }

  const lista = sites.map((item) => {
    const [ultima, anterior] = porSite.get(siteIdDaUrl.get(item.url)) ?? [];
    const resumo = ultima?.resumo ?? null;
    return {
      posicao: null,
      id: item.id,
      nome: item.nome,
      tipo: item.tipo,
      url: item.url,
      nota: ultima?.notaGeral ?? null,
      notaAnterior: anterior?.notaGeral ?? null,
      ultimaAnalise: ultima ? ultima.criadaEm.toISOString() : null,
      ultimaAnaliseId: ultima?.id ?? null,
      resumo: resumo
        ? {
            critico: resumo.critico,
            serio: resumo.serio,
            moderado: resumo.moderado,
            leve: resumo.leve,
          }
        : null,
    };
  });

  // Maior nota primeiro; empate em ordem alfabética; sem nota no fim.
  lista.sort(
    (a, b) =>
      (a.nota === null) - (b.nota === null) ||
      (b.nota ?? 0) - (a.nota ?? 0) ||
      a.nome.localeCompare(b.nome, 'pt-BR'),
  );
  let posicao = 0;
  for (const site of lista) if (site.nota !== null) site.posicao = ++posicao;

  const datas = lista
    .map((s) => s.ultimaAnalise)
    .filter(Boolean)
    .sort();
  const tiposUsados = Object.fromEntries(
    Object.entries(tipos).filter(([chave]) => sites.some((s) => s.tipo === chave)),
  );

  const dados = { atualizadoEm: datas.at(-1) ?? null, tipos: tiposUsados, sites: lista };
  rankingGuardado = { em: Date.now(), dados };
  return dados;
}

/**
 * Detalhe de um site do observatório, com o histórico de notas (para o gráfico da página
 * do site). Devolve null se o id não estiver na lista.
 * @param {string} id  Id do site na lista (ex.: "prefeitura-teresina")
 */
export async function detalharSite(id) {
  const { tipos, sites } = await carregarLista();
  const item = sites.find((s) => s.id === id);
  if (!item) return null;

  const site = await prisma.site.findFirst({ where: { usuarioId: null, url: item.url } });
  const analises = site
    ? await prisma.analise.findMany({
        where: { siteId: site.id, status: 'concluida' },
        orderBy: { criadaEm: 'asc' },
        select: { id: true, criadaEm: true, notaGeral: true },
      })
    : [];

  return {
    id: item.id,
    nome: item.nome,
    tipo: item.tipo,
    tipoNome: tipos[item.tipo] ?? item.tipo,
    url: item.url,
    historico: analises.map((a) => ({
      analiseId: a.id,
      data: a.criadaEm.toISOString(),
      nota: a.notaGeral,
    })),
  };
}
