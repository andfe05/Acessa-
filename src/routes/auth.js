// Responsável: Igor
// Login com e-mail e senha (express-session + bcrypt) e com Google (Passport).
import { Router } from 'express';

const router = Router();

function naoImplementado(_req, res) {
  res.status(501).json({ erro: 'Ainda não implementado' });
}

// TODO (Igor): POST /api/auth/cadastro — cria a conta com e-mail e senha.
router.post('/cadastro', naoImplementado);

// TODO (Igor): POST /api/auth/entrar — login com e-mail e senha.
router.post('/entrar', naoImplementado);

// TODO (Igor): POST /api/auth/sair — encerra a sessão.
router.post('/sair', naoImplementado);

// TODO (Igor): GET /api/auth/eu — devolve o usuário logado (ou 401).
router.get('/eu', naoImplementado);

// TODO (Igor): GET /api/auth/google e /api/auth/google/callback — login com Google.
router.get('/google', naoImplementado);
router.get('/google/callback', naoImplementado);

export default router;
