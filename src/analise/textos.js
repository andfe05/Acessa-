// Responsável: André
// Junta os textos em português da Maria Vitória (conteudo/regras.json) aos problemas que o
// motor encontrou, ordena do mais grave para o mais leve e dá os ids do contrato.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ARQUIVO_REGRAS = fileURLToPath(new URL('../../conteudo/regras.json', import.meta.url));
const ORDEM_GRAVIDADE = ['critico', 'serio', 'moderado', 'leve'];

/**
 * Lê conteudo/regras.json. É lido a cada análise (é pequeno), assim um texto novo da
 * Maria Vitória aparece sem reiniciar o servidor.
 * @returns {Promise<Record<string, object>>}
 */
export async function carregarRegras() {
  return JSON.parse(await readFile(ARQUIVO_REGRAS, 'utf8'));
}

/**
 * Transforma os problemas do motor nos problemas do contrato (docs/contrato-analise.md).
 *
 * - Ordem: gravidade (crítico primeiro); empate: axe antes de eMAG; depois a ordem do motor.
 * - Ids: "p1", "p2"... e "p1-o1", "p1-o2"... para as ocorrências.
 * - Regra sem texto no regras.json: título de reserva do motor (tituloOriginal) e os outros
 *   textos vazios, como manda o contrato.
 *
 * @param {import('../motor/index.js').ProblemaMotor[]} problemas
 * @param {Record<string, object>} regras  Conteúdo de conteudo/regras.json
 * @returns {import('../motor/index.js').Problema[]}
 */
export function juntarTextos(problemas, regras) {
  const ordenados = problemas
    .map((p, posicao) => ({ p, posicao }))
    .sort(
      (a, b) =>
        ORDEM_GRAVIDADE.indexOf(a.p.gravidade) - ORDEM_GRAVIDADE.indexOf(b.p.gravidade) ||
        a.p.fonte.localeCompare(b.p.fonte) ||
        a.posicao - b.posicao,
    )
    .map(({ p }) => p);

  const semTexto = new Set();
  const resultado = ordenados.map((p, i) => {
    const id = `p${i + 1}`;
    const texto = regras[p.regra];
    if (!texto) semTexto.add(p.regra);

    return {
      id,
      regra: p.regra,
      fonte: p.fonte,
      principio: p.principio,
      nivel: p.nivel ?? null,
      gravidade: p.gravidade,
      titulo: texto?.titulo ?? p.tituloOriginal ?? p.regra,
      explicacao: texto?.explicacao ?? '',
      quemAfeta: texto?.quemAfeta ?? [],
      comoCorrigir: texto?.comoCorrigir ?? '',
      referencias: {
        wcag: texto?.referencias?.wcag ?? [],
        emag: texto?.referencias?.emag ?? [],
      },
      ocorrencias: p.ocorrencias.map((o, j) => ({
        id: `${id}-o${j + 1}`,
        seletor: o.seletor,
        html: o.html,
        caixa: o.caixa ?? null,
      })),
    };
  });

  if (semTexto.size) {
    console.warn(`Regras sem texto em conteudo/regras.json: ${[...semTexto].join(', ')}`);
  }
  return resultado;
}

/**
 * Atualiza os textos em português dos problemas de uma análise já salva, com o que está agora
 * em conteudo/regras.json. Assim um texto novo da Maria Vitória aparece também nas análises
 * antigas (que foram salvas com o título em inglês da axe-core), sem precisar refazê-las.
 * Só troca os textos; ids, ocorrências e caixas continuam iguais.
 *
 * @param {import('../motor/index.js').Problema[] | null} problemas
 * @param {Record<string, object>} regras
 */
export function atualizarTextos(problemas, regras) {
  if (!problemas) return problemas;
  return problemas.map((p) => {
    const texto = regras[p.regra];
    if (!texto) return p;
    return {
      ...p,
      titulo: texto.titulo ?? p.titulo,
      explicacao: texto.explicacao ?? p.explicacao,
      quemAfeta: texto.quemAfeta ?? p.quemAfeta,
      comoCorrigir: texto.comoCorrigir ?? p.comoCorrigir,
      referencias: {
        wcag: texto.referencias?.wcag ?? p.referencias?.wcag ?? [],
        emag: texto.referencias?.emag ?? p.referencias?.emag ?? [],
      },
    };
  });
}
