// Responsável: Igor
// Login com e-mail e senha (express-session + bcrypt) e com Google (Passport).
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';

const router = Router();

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function naoImplementado(_req, res) {
  res.status(501).json({ erro: 'Ainda não implementado' });
}

// O que pode ir para o navegador. A senhaHash nunca sai do servidor.
function usuarioPublico(usuario) {
  return { id: usuario.id, nome: usuario.nome, email: usuario.email };
}

// Gera uma sessão nova e anota nela quem é o usuário.
function iniciarSessao(req, usuario) {
  return new Promise((resolver, rejeitar) => {
    req.session.regenerate((erro) => {
      if (erro) return rejeitar(erro);
      req.session.usuarioId = usuario.id;
      resolver();
    });
  });
}

// POST /api/auth/cadastro — cria a conta com e-mail e senha.
router.post('/cadastro', async (req, res) => {
  const nome = String(req.body?.nome ?? '').trim();
  const email = String(req.body?.email ?? '')
    .trim()
    .toLowerCase();
  const senha = String(req.body?.senha ?? '');

  if (!nome) {
    return res.status(400).json({ erro: 'Informe o seu nome.' });
  }
  if (!EMAIL_VALIDO.test(email)) {
    return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  }
  if (senha.length < 8) {
    return res.status(400).json({ erro: 'A senha precisa ter pelo menos 8 caracteres.' });
  }

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    return res.status(409).json({ erro: 'Já existe uma conta com este e-mail.' });
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  const usuario = await prisma.usuario.create({ data: { nome, email, senhaHash } });

  await iniciarSessao(req, usuario);
  res.status(201).json(usuarioPublico(usuario));
});

// POST /api/auth/entrar — login com e-mail e senha.
router.post('/entrar', async (req, res) => {
  const email = String(req.body?.email ?? '')
    .trim()
    .toLowerCase();
  const senha = String(req.body?.senha ?? '');

  const usuario = await prisma.usuario.findUnique({ where: { email } });
  const senhaCerta = usuario?.senhaHash && (await bcrypt.compare(senha, usuario.senhaHash));

  if (!senhaCerta) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  }

  await iniciarSessao(req, usuario);
  res.json(usuarioPublico(usuario));
});

// POST /api/auth/sair — encerra a sessão.
router.post('/sair', (req, res, next) => {
  req.session.destroy((erro) => {
    if (erro) return next(erro);
    res.clearCookie('connect.sid');
    res.status(204).end();
  });
});

// GET /api/auth/eu — devolve o usuário logado (ou 401).
router.get('/eu', async (req, res) => {
  const usuarioId = req.session.usuarioId;
  const usuario = usuarioId ? await prisma.usuario.findUnique({ where: { id: usuarioId } }) : null;

  if (!usuario) {
    return res.status(401).json({ erro: 'Você não está logado.' });
  }
  res.json(usuarioPublico(usuario));
});

// TODO (Igor): GET /api/auth/google e /api/auth/google/callback — login com Google.
router.get('/google', naoImplementado);
router.get('/google/callback', naoImplementado);

export default router;