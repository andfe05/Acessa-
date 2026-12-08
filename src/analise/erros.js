// Responsável: André
// Transforma qualquer erro de uma análise numa mensagem em português para o usuário.

/**
 * Erro com uma mensagem já pronta para o usuário. O motor e a rota usam quando sabem
 * exatamente o que deu errado (ex.: o site respondeu 404).
 */
export class ErroAnalise extends Error {
  /** @param {string} mensagem  Texto em português que aparece na tela */
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroAnalise';
    this.mensagem = mensagem;
  }
}

/** Mensagem para quando o site responde com um código de erro HTTP. */
export function mensagemDoStatus(status) {
  if (status === 404) {
    return 'A página não foi encontrada (erro 404). Confira se o endereço está certo.';
  }
  if (status === 401 || status === 403) {
    return (
      `O site bloqueou o acesso (erro ${status}). Ele pode exigir login ou bloquear acessos ` +
      'automáticos. Nesse caso, cole o código HTML da página.'
    );
  }
  if (status === 429) {
    return 'O site recebeu acessos demais e pediu para esperar (erro 429). Tente de novo daqui a pouco.';
  }
  if (status >= 500) {
    return `O site está com problema no servidor dele (erro ${status}). Tente de novo mais tarde.`;
  }
  return `O site respondeu com erro ${status}.`;
}

/** Erros do Chromium (net::ERR_...) → mensagem. */
const ERROS_DE_REDE = [
  [
    /ERR_NAME_NOT_RESOLVED|ERR_NAME_RESOLUTION_FAILED/,
    'Não encontramos esse endereço. Confira se ele está escrito certo.',
  ],
  [
    /ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_CONNECTION_CLOSED|ERR_CONNECTION_TIMED_OUT|ERR_ADDRESS_UNREACHABLE|ERR_EMPTY_RESPONSE|ERR_CONNECTION_FAILED/,
    'O site está fora do ar ou recusou a conexão. Tente de novo mais tarde.',
  ],
  [
    /ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED/,
    'O servidor do Acessa+ ficou sem internet. Tente de novo em alguns instantes.',
  ],
  [
    /ERR_TOO_MANY_REDIRECTS/,
    'O site entrou num laço de redirecionamentos e não terminou de abrir.',
  ],
  [/ERR_BLOCKED_BY_CLIENT/, 'Esse endereço aponta para uma rede interna e não pode ser analisado.'],
  [
    /ERR_CERT_|ERR_SSL_/,
    'Não foi possível abrir o site com segurança (problema no certificado HTTPS).',
  ],
  [/ERR_ABORTED/, 'O site interrompeu o carregamento da página. Tente de novo.'],
];

/**
 * Mensagem em português para o usuário a partir de qualquer erro.
 * Erros desconhecidos aparecem no terminal e viram uma mensagem genérica.
 * @param {unknown} erro
 * @returns {string}
 */
export function mensagemDeErro(erro) {
  if (erro instanceof ErroAnalise) return erro.mensagem;

  const texto = erro instanceof Error ? erro.message : String(erro);

  if (erro?.name === 'TimeoutError' || /timeout|timed out/i.test(texto)) {
    return 'O site demorou mais de 30 segundos para responder.';
  }
  for (const [padrao, mensagem] of ERROS_DE_REDE) {
    if (padrao.test(texto)) return mensagem;
  }

  console.error('Erro inesperado na análise:', erro);
  return 'Não foi possível analisar esta página. Tente de novo em alguns instantes.';
}
