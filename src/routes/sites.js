// Responsável: Igor
// Sites e histórico do usuário logado.
import { Router } from 'express';

const router = Router();

function naoImplementado(_req, res) {
  res.status(501).json({ erro: 'Ainda não implementado' });
}

// TODO (Igor): GET /api/sites — lista os sites do usuário logado.
router.get('/', naoImplementado);

// TODO (Igor): GET /api/sites/:id/historico — histórico de notas de um site.
router.get('/:id/historico', naoImplementado);

export default router;
