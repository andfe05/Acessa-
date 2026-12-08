// Responsável: André
// Ranking de acessibilidade dos sites públicos do Piauí. Lista em conteudo/observatorio.json.
// Formato das respostas: docs/contrato-analise.md
import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import {
  atualizarObservatorio,
  carregarLista,
  detalharSite,
  estaAtualizando,
  montarRanking,
} from '../observatorio.js';

const router = Router();

const ARQUIVO_MOCK = fileURLToPath(
  new URL('../../public/mocks/observatorio.json', import.meta.url),
);

const usarMock = () => process.env.USAR_MOCK === 'true';

// GET /api/observatorio
// Ranking: última análise de cada site da lista, da maior nota para a menor.
router.get('/', async (_req, res) => {
  if (usarMock()) {
    return res.sendFile(ARQUIVO_MOCK);
  }
  return res.json(await montarRanking());
});

// POST /api/observatorio/atualizar  (protegida)
// Reanalisa todos os sites da lista em segundo plano. Para chamar (ex.: num agendador do
// deploy, uma vez por semana):
//   curl -X POST -H "Authorization: Bearer $OBSERVATORIO_TOKEN" https://.../api/observatorio/atualizar
// No computador, é mais simples rodar: npm run atualizar-observatorio
router.post('/atualizar', async (req, res) => {
  const token = process.env.OBSERVATORIO_TOKEN;
  if (!token) {
    return res
      .status(503)
      .json({ erro: 'Atualização pela API desligada: configure OBSERVATORIO_TOKEN no servidor.' });
  }
  const enviado = Buffer.from(req.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '');
  const esperado = Buffer.from(token);
  if (enviado.length !== esperado.length || !timingSafeEqual(enviado, esperado)) {
    return res.status(401).json({ erro: 'Sem permissão para atualizar o observatório.' });
  }
  if (estaAtualizando()) {
    return res.status(409).json({ erro: 'O observatório já está sendo atualizado.' });
  }

  const { sites } = await carregarLista();
  atualizarObservatorio()
    .then((resultados) => {
      const ok = resultados.filter((r) => r.status === 'concluida').length;
      console.log(`Observatório atualizado: ${ok} de ${resultados.length} sites analisados.`);
    })
    .catch((erro) => console.error('Falha ao atualizar o observatório:', erro));

  return res.status(202).json({ mensagem: `Atualização iniciada: ${sites.length} sites na fila.` });
});

// GET /api/observatorio/:id
// Um site do observatório com o histórico de notas (para o gráfico da página do site).
router.get('/:id', async (req, res) => {
  if (usarMock()) {
    return res
      .status(404)
      .json({ erro: 'No modo de exemplo (USAR_MOCK=true) não há histórico de sites.' });
  }
  const site = await detalharSite(req.params.id);
  if (!site) {
    return res.status(404).json({ erro: 'Esse site não faz parte do observatório.' });
  }
  return res.json(site);
});

export default router;
