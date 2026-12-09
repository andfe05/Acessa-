// Responsável: André
// Funções para o frontend falar com a API. Formato dos dados: docs/contrato-analise.md
// Com USAR_MOCK=true no .env, as rotas devolvem os dados de public/mocks/.

async function requisitar(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(caminho, {
      ...opcoes,
      headers: {
        Accept: 'application/json',
        ...(opcoes.body && { 'Content-Type': 'application/json' }),
      },
    });
  } catch {
    throw new Error(
      'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.',
    );
  }

  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    // Resposta sem JSON: a mensagem genérica abaixo resolve.
  }

  if (!resposta.ok) {
    const erro = new Error(dados?.erro ?? `O servidor respondeu com erro ${resposta.status}.`);
    erro.status = resposta.status;
    throw erro;
  }
  return dados;
}

/**
 * Inicia uma análise. Envie a url OU o html.
 * @param {{ url?: string, html?: string }} entrada
 * @returns {Promise<{ id: string }>}
 */
export function iniciarAnalise({ url, html }) {
  return requisitar('/api/analises', {
    method: 'POST',
    body: JSON.stringify(url ? { url } : { html }),
  });
}

/** Tamanho máximo do HTML aceito pelo servidor (2 MB). */
export const TAMANHO_MAXIMO_HTML = 2 * 1024 * 1024;

/**
 * Lê um arquivo .html escolhido pelo usuário (input type="file") e devolve o texto,
 * pronto para iniciarAnalise({ html }). Lança erro com mensagem em português se não der.
 *
 * Exemplo:
 *   const html = await lerArquivoHtml(campoArquivo.files[0]);
 *   const { id } = await iniciarAnalise({ html });
 *
 * @param {File} arquivo
 * @returns {Promise<string>}
 */
export async function lerArquivoHtml(arquivo) {
  if (!arquivo) throw new Error('Escolha um arquivo HTML para analisar.');
  const ehHtml = /\.(html?|xhtml)$/i.test(arquivo.name) || /html/.test(arquivo.type);
  if (!ehHtml) throw new Error('O arquivo precisa ser uma página HTML (.html ou .htm).');
  if (arquivo.size > TAMANHO_MAXIMO_HTML) {
    throw new Error('O arquivo passa do limite de 2 MB.');
  }
  const texto = await arquivo.text();
  if (!texto.trim()) throw new Error('O arquivo está vazio.');
  return texto;
}

/**
 * Busca uma análise pelo id. Enquanto status for "processando", os campos do resultado vêm null.
 * @param {string} id
 */
export function buscarAnalise(id) {
  return requisitar(`/api/analises/${encodeURIComponent(id)}`);
}

/**
 * Consulta a análise a cada 2 segundos até ela terminar.
 * @param {string} id
 * @param {{ aoAtualizar?: (analise: object) => void, intervaloMs?: number }} [opcoes]
 * @returns {Promise<object>} A análise com status "concluida"
 */
export async function aguardarAnalise(id, { aoAtualizar, intervaloMs = 2000 } = {}) {
  for (;;) {
    const analise = await buscarAnalise(id);
    aoAtualizar?.(analise);
    if (analise.status === 'concluida') return analise;
    if (analise.status === 'erro') {
      throw new Error(analise.mensagem ?? 'Não foi possível analisar esta página.');
    }
    await new Promise((resolver) => setTimeout(resolver, intervaloMs));
  }
}

/**
 * Pede à IA a correção de uma ocorrência.
 * @param {string} id  Id da análise
 * @param {{ problemaId: string, ocorrenciaId: string }} alvo
 * @returns {Promise<{ codigoAntes: string, codigoDepois: string, explicacao: string }>}
 */
export function gerarCorrecao(id, { problemaId, ocorrenciaId }) {
  return requisitar(`/api/analises/${encodeURIComponent(id)}/correcao`, {
    method: 'POST',
    body: JSON.stringify({ problemaId, ocorrenciaId }),
  });
}

/**
 * Endereço para baixar o relatório em PDF. Use num link: <a href="..." download>.
 * O PDF leva alguns segundos para ser gerado (o servidor abre o relatorio.html e imprime).
 * @param {string} id  Id da análise
 */
export function enderecoDoPdf(id) {
  return `/api/analises/${encodeURIComponent(id)}/pdf`;
}

/** Ranking do observatório. */
export function buscarObservatorio() {
  return requisitar('/api/observatorio');
}
