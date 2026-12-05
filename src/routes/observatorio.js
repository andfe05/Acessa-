// Responsável: André
// Ranking de acessibilidade dos sites públicos do Piauí.
import { Router } from 'express';
import { fileURLToPath } from 'node:url';

const router = Router();

const ARQUIVO_MOCK = fileURLToPath(
  new URL('../../public/mocks/observatorio.json', import.meta.url),
);

// GET /api/observatorio
router.get('/', (_req, res) => {
  if (process.env.USAR_MOCK === 'true') {
    return res.sendFile(ARQUIVO_MOCK);
  }
  // TODO (André): buscar no banco a última análise de cada site da lista.
  return res.status(501).json({ erro: 'Ainda não implementado' });
});

// POST /api/observatorio/atualizar  (protegida)
router.post('/atualizar', (_req, res) => {
  // TODO (André): reanalisar todos os sites da lista (ver scripts/).
  res.status(501).json({ erro: 'Ainda não implementado' });
});

export default router;
