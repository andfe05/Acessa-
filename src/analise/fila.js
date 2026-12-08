// Responsável: André
// Fila das análises. Cada análise abre um Chromium, que usa bastante memória; se 10 pessoas
// analisarem ao mesmo tempo, o servidor do deploy pode cair. A fila deixa rodar no máximo
// ANALISES_SIMULTANEAS de cada vez (padrão: 2) e as outras esperam a vez, com status
// "processando".

const MAXIMO = Math.max(1, Number(process.env.ANALISES_SIMULTANEAS) || 2);

let rodando = 0;
const esperando = [];

/**
 * Coloca uma tarefa na fila. Ela roda assim que houver vaga.
 * @template T
 * @param {() => Promise<T>} tarefa
 * @returns {Promise<T>}  Resolve quando a tarefa termina
 */
export function enfileirar(tarefa) {
  return new Promise((resolver, rejeitar) => {
    esperando.push({ tarefa, resolver, rejeitar });
    proxima();
  });
}

function proxima() {
  while (rodando < MAXIMO && esperando.length) {
    const { tarefa, resolver, rejeitar } = esperando.shift();
    rodando++;
    Promise.resolve()
      .then(tarefa)
      .then(resolver, rejeitar)
      .finally(() => {
        rodando--;
        proxima();
      });
  }
}

/** Quantas tarefas estão rodando e quantas esperam (útil para conferir no terminal). */
export function situacaoDaFila() {
  return { rodando, esperando: esperando.length, maximo: MAXIMO };
}
