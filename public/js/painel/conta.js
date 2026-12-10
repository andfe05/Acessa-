import { buscarAnalise as buscarAnaliseApi, iniciarAnalise } from '../api.js';
import { analiseExemplo, historicoExemplo, sitesExemplo, usuarioExemplo } from './dados-exemplo.js';

const USAR_EXEMPLO = false;

export { iniciarAnalise };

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

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    const erro = new Error(dados?.erro ?? `O servidor respondeu com erro ${resposta.status}.`);
    erro.status = resposta.status;
    throw erro;
  }
  return dados;
}

export function cadastrar({ nome, email, senha }) {
  return requisitar('/api/auth/cadastro', {
    method: 'POST',
    body: JSON.stringify({ nome, email, senha }),
  });
}

export function entrar({ email, senha }) {
  return requisitar('/api/auth/entrar', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
}

export async function sair() {
  if (USAR_EXEMPLO) return null;
  return requisitar('/api/auth/sair', { method: 'POST' });
}

export async function exigirUsuario() {
  if (USAR_EXEMPLO) return usuarioExemplo;
  try {
    return await requisitar('/api/auth/eu');
  } catch (erro) {
    if (erro.status === 401) {
      location.replace('/entrar.html');
      return null;
    }
    throw erro;
  }
}

export async function listarSites() {
  if (USAR_EXEMPLO) return sitesExemplo();
  return requisitar('/api/sites');
}

export async function buscarHistorico(siteId) {
  if (USAR_EXEMPLO) return historicoExemplo(siteId);
  return requisitar(`/api/sites/${encodeURIComponent(siteId)}/historico`);
}

export async function buscarAnalise(id) {
  if (USAR_EXEMPLO) return analiseExemplo(id);
  return buscarAnaliseApi(id);
}
