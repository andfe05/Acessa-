// Responsável: Alice
// Alto contraste e tamanho da fonte (A+ / A−), salvos no navegador.
// As preferências são aplicadas assim que este arquivo carrega.

const CHAVE_CONTRASTE = 'acessa:altoContraste';
const CHAVE_FONTE = 'acessa:escalaFonte';

/** Escalas possíveis da fonte. 1 = 16 px. */
const ESCALAS = [0.875, 1, 1.125, 1.25, 1.5, 1.75];
const ESCALA_PADRAO = 1;

const html = document.documentElement;

// O localStorage pode estar bloqueado (modo privado, configurações do navegador).
function ler(chave) {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function salvar(chave, valor) {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    // Sem localStorage a preferência vale só até fechar a página.
  }
}

function escalaAtual() {
  const salva = Number(ler(CHAVE_FONTE));
  return ESCALAS.includes(salva) ? salva : ESCALA_PADRAO;
}

/** Fala uma mensagem curta para o leitor de tela, pela região #avisos do layout. */
export function anunciar(mensagem) {
  const regiao = document.getElementById('avisos');
  if (!regiao) return;
  regiao.textContent = '';
  setTimeout(() => {
    regiao.textContent = mensagem;
  }, 50);
}

export function altoContrasteAtivo() {
  return html.classList.contains('alto-contraste');
}

function aplicarEscala(escala) {
  html.style.setProperty('--escala-fonte', String(escala));
}

/** Aplica as preferências salvas. Chamada automaticamente ao carregar o arquivo. */
export function aplicarPreferencias() {
  html.classList.toggle('alto-contraste', ler(CHAVE_CONTRASTE) === 'sim');
  aplicarEscala(escalaAtual());
}

function atualizarBotoes() {
  const escala = escalaAtual();
  const indice = ESCALAS.indexOf(escala);

  for (const botao of document.querySelectorAll('[data-acessibilidade="contraste"]')) {
    botao.setAttribute('aria-pressed', String(altoContrasteAtivo()));
  }
  for (const botao of document.querySelectorAll('[data-acessibilidade="fonte-mais"]')) {
    botao.setAttribute('aria-disabled', String(indice === ESCALAS.length - 1));
  }
  for (const botao of document.querySelectorAll('[data-acessibilidade="fonte-menos"]')) {
    botao.setAttribute('aria-disabled', String(indice === 0));
  }
}

export function alternarAltoContraste() {
  const ativo = !altoContrasteAtivo();
  html.classList.toggle('alto-contraste', ativo);
  salvar(CHAVE_CONTRASTE, ativo ? 'sim' : 'nao');
  atualizarBotoes();
  anunciar(ativo ? 'Alto contraste ativado.' : 'Alto contraste desativado.');
}

/** @param {1 | -1} direcao  1 aumenta, -1 diminui */
export function mudarFonte(direcao) {
  const indice = ESCALAS.indexOf(escalaAtual());
  const novo = Math.min(Math.max(indice + direcao, 0), ESCALAS.length - 1);
  if (novo === indice) {
    anunciar(
      direcao > 0 ? 'A fonte já está no tamanho máximo.' : 'A fonte já está no tamanho mínimo.',
    );
    return;
  }
  const escala = ESCALAS[novo];
  aplicarEscala(escala);
  salvar(CHAVE_FONTE, String(escala));
  atualizarBotoes();
  anunciar(`Tamanho da fonte: ${Math.round(escala * 100)}%.`);
}

/** Liga os botões com data-acessibilidade="contraste | fonte-mais | fonte-menos". */
export function ligarControles() {
  document.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-acessibilidade]');
    if (!botao) return;
    const acao = botao.dataset.acessibilidade;
    if (acao === 'contraste') alternarAltoContraste();
    if (acao === 'fonte-mais') mudarFonte(1);
    if (acao === 'fonte-menos') mudarFonte(-1);
  });
  atualizarBotoes();
}

aplicarPreferencias();
