// Responsável: Kayk

/** Peso de cada gravidade no cálculo da nota. */
export const PESOS = { critico: 10, serio: 7, moderado: 3, leve: 1 };

/**
 * Calcula a nota geral e a de cada princípio, de 0 a 100 (inteiros).
 * Regra: soma dos pesos das regras aprovadas ÷ soma dos pesos de todas as regras testadas × 100,
 * com o peso de cada regra vindo da gravidade (PESOS).
 *
 * @param {{
 *   problemas: import('./motor/index.js').Problema[],
 *   aprovadas: import('./motor/index.js').RegraAprovada[]
 * }} resultado
 * @returns {{ nota: import('./motor/index.js').Nota, resumo: import('./motor/index.js').Resumo }}
 */
// eslint-disable-next-line no-unused-vars
export function calcularNota(resultado) {
  // TODO (Kayk): implementar o cálculo e escrever testes para ele.
  throw new Error('Não implementado');
}
