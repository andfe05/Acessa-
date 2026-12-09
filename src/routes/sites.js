// Responsável: Igor
// Sites e histórico do usuário logado.
import { Router } from 'express';
import { prisma } from '../db.js';
import { exigirLogin } from '../sessao.js';

const router = Router();

// GET /api/sites — sites do usuário logado, cada um com a última análise concluída.
router.get('/', exigirLogin, async (req, res) => {
  const sites = await prisma.site.findMany({
    where: { usuarioId: req.session.usuarioId },
    orderBy: { criadoEm: 'desc' },
    include: {
      analises: {
        where: { status: 'concluida' },
        orderBy: { criadaEm: 'desc' },
        take: 1,
        select: { id: true, notaGeral: true, criadaEm: true },
      },
    },
  });

  res.json(
    sites.map((site) => ({
      id: site.id,
      url: site.url,
      nome: site.nome,
      ultimaAnalise: site.analises[0] ?? null,
    })),
  );
});

// GET /api/sites/:id/historico — notas de um site ao longo do tempo, da mais antiga à mais nova.
router.get('/:id/historico', exigirLogin, async (req, res) => {
  const site = await prisma.site.findFirst({
    where: { id: req.params.id, usuarioId: req.session.usuarioId },
  });
  if (!site) {
    return res.status(404).json({ erro: 'Site não encontrado.' });
  }

  const analises = await prisma.analise.findMany({
    where: { siteId: site.id, status: 'concluida' },
    orderBy: { criadaEm: 'asc' },
    select: { id: true, notaGeral: true, criadaEm: true },
  });

  res.json({ site: { id: site.id, url: site.url, nome: site.nome }, analises });
});

export default router;