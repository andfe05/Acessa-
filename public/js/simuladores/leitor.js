// Responsável: Maria Vitória
// Simulador de leitor de tela: lista os elementos na ordem em que o leitor anuncia
// ("Botão, Enviar", "Imagem, sem descrição") e lê em voz alta com a Web Speech API (pt-BR).

/**
 * Monta o simulador dentro do container: a lista de analise.leitorDeTela, destacando os itens
 * com problema, e os botões tocar, pausar e avançar.
 *
 * @param {HTMLElement} container
 * @param {{
 *   leitorDeTela: Array<{ ordem: number, papel: string, nome: string, problema: string | null }>
 * }} analise  Resultado da análise (docs/contrato-analise.md)
 */
// eslint-disable-next-line no-unused-vars
export function iniciarLeitor(container, analise) {
  // TODO (Maria Vitória): speechSynthesis com uma SpeechSynthesisUtterance por item, lang 'pt-BR'.
  throw new Error('Não implementado');
}
