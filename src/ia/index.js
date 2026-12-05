// Responsável: André

/**
 * Pede à IA a correção de uma ocorrência. Usa o Gemini e, se ele atingir o limite, o Groq.
 * O resultado fica guardado na tabela Correcao para não gastar a cota duas vezes.
 *
 * @param {{
 *   problema: import('../motor/index.js').Problema,
 *   ocorrencia: import('../motor/index.js').Ocorrencia
 * }} entrada  A regra, o trecho de HTML e a explicação
 * @returns {Promise<{ codigoAntes: string, codigoDepois: string, explicacao: string }>}
 */
// eslint-disable-next-line no-unused-vars
export async function gerarCorrecao(entrada) {
  // TODO (André): montar o prompt, chamar o Gemini (GEMINI_API_KEY) e o Groq de reserva (GROQ_API_KEY).
  throw new Error('Não implementado');
}
