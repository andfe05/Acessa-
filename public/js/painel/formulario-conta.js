import { cadastrar, entrar } from './conta.js';

const form = document.getElementById('form-conta');
const aviso = document.getElementById('aviso-conta');
const botao = form.querySelector('[type="submit"]');
const textoBotao = botao.textContent;
const cadastro = form.dataset.acao === 'cadastro';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function limpar() {
  aviso.textContent = '';
  for (const campo of form.elements) campo.removeAttribute?.('aria-invalid');
}

function mostrarErro(texto, campo) {
  aviso.textContent = texto;
  if (campo) {
    campo.setAttribute('aria-invalid', 'true');
    campo.focus();
  }
}

function validar(dados) {
  if (cadastro && !dados.nome) return ['Informe o seu nome.', form.elements.nome];
  if (!EMAIL_VALIDO.test(dados.email)) return ['Informe um e-mail válido.', form.elements.email];
  if (!dados.senha) return ['Informe a sua senha.', form.elements.senha];
  if (cadastro && dados.senha.length < 8) {
    return ['A senha precisa ter pelo menos 8 caracteres.', form.elements.senha];
  }
  return null;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpar();

  const dados = Object.fromEntries(new FormData(form));
  dados.email = dados.email.trim();
  if (cadastro) dados.nome = dados.nome.trim();

  const problema = validar(dados);
  if (problema) {
    mostrarErro(...problema);
    return;
  }

  botao.disabled = true;
  botao.textContent = cadastro ? 'Criando conta...' : 'Entrando...';

  try {
    await (cadastro ? cadastrar(dados) : entrar(dados));
    location.assign('/painel.html');
  } catch (erro) {
    mostrarErro(erro.message);
    botao.disabled = false;
    botao.textContent = textoBotao;
  }
});

form.querySelector('[data-google]').addEventListener('click', () => {
  limpar();
  aviso.textContent = 'O login com o Google ainda não está pronto. Use o seu e-mail e a sua senha.';
});
