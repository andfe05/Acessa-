// Responsável: André
// Rotas de análise. Formato do resultado: docs/contrato-analise.md
//
// Com USAR_MOCK=true elas devolvem os dados de public/mocks/, para o frontend trabalhar sem
// banco nem motor. O id "mock" devolve o exemplo sempre, mesmo com USAR_MOCK=false.
import { Router } from 'express';
import { fileURLToPath } from 'node:url';

import { prisma } from '../db.js';
import { criarAnalise, paraContrato } from '../analise/processar.js';
import { bloquearRedeInterna, hostPermitido } from '../analise/seguranca.js';
import { atualizarTextos, carregarRegras } from '../analise/textos.js';
import { ErroIA, gerarCorrecao } from '../ia/index.js';
import { ErroAnalise } from '../analise/erros.js';
import { gerarPdf } from '../pdf.js';

const router = Router();

const ARQUIVO_MOCK = fileURLToPath(new URL('../../public/mocks/analise.json', import.meta.url));

const usarMock = () => process.env.USAR_MOCK === 'true';

/** Tamanho máximo do endereço, em caracteres. */
const TAMANHO_MAXIMO_URL = 2048;

/**
 * Confere e arruma o endereço digitado. Aceita sem "https://" (ex.: "www.pi.gov.br").
 * @param {string} texto
 * @returns {URL | null}  null se não for um endereço http/https válido
 */
function lerUrl(texto) {
  const comProtocolo = /^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto}`;
  try {
    const url = new URL(comProtocolo);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    // "https://exemplo" sem ponto não é um site de verdade (exceto localhost, para testes).
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url;
  } catch {
    return null;
  }
}

const CORRECAO_EXEMPLO = {
  codigoAntes: '<img src="/img/brasao.svg" width="72" height="72">',
  codigoDepois:
    '<img src="/img/brasao.svg" width="72" height="72" alt="Brasão da Prefeitura de Vila Exemplo">',
  explicacao:
    'Foi adicionado o atributo alt com uma descrição curta da imagem, para que o leitor de tela consiga anunciá-la.',
};

// POST /api/analises  { url } ou { html }
// Cria a análise com status "processando" e responde na hora com o id (202).
// O motor roda em segundo plano; a tela consulta GET /api/analises/:id a cada 2 segundos.
router.post('/', async (req, res) => {
  const { url, html } = req.body ?? {};
  const temUrl = typeof url === 'string' && url.trim() !== '';
  const temHtml = typeof html === 'string' && html.trim() !== '';

  if (!temUrl && !temHtml) {
    return res
      .status(400)
      .json({ erro: 'Envie o endereço do site (url) ou o código HTML (html) para analisar.' });
  }

  let endereco = null;
  if (temUrl) {
    endereco = url.trim().length <= TAMANHO_MAXIMO_URL ? lerUrl(url.trim()) : null;
    if (!endereco) {
      return res.status(400).json({
        erro: 'Endereço inválido. Use um endereço completo, como https://www.exemplo.com.br',
      });
    }
    if (bloquearRedeInterna() && !(await hostPermitido(endereco.hostname))) {
      return res
        .status(400)
        .json({ erro: 'Esse endereço aponta para uma rede interna e não pode ser analisado.' });
    }
  }

  if (usarMock()) {
    return res.status(202).json({ id: 'mock' });
  }

  const id = await criarAnalise({
    url: endereco?.href,
    html: endereco ? undefined : html,
    usuarioId: req.session?.usuarioId ?? null,
  });
  return res.status(202).json({ id });
});

// GET /api/analises/:id
// Devolve o status e, quando "concluida", o resultado completo.
router.get('/:id', async (req, res) => {
  // A tela consulta a cada 2 segundos: nada de cache.
  res.set('Cache-Control', 'no-store');

  if (usarMock() || req.params.id === 'mock') {
    return res.sendFile(ARQUIVO_MOCK);
  }

  const analise = await prisma.analise.findUnique({ where: { id: req.params.id } });
  if (!analise) {
    return res.status(404).json({ erro: 'Análise não encontrada. Confira o endereço da página.' });
  }
  const resposta = paraContrato(analise);
  // Textos sempre atualizados com o regras.json de agora (vale também para análises antigas).
  resposta.problemas = atualizarTextos(resposta.problemas, await carregarRegras());
  return res.json(resposta);
});

// POST /api/analises/:id/correcao  { problemaId, ocorrenciaId }
// Pede à IA o código corrigido de uma ocorrência. A resposta fica guardada na tabela Correcao:
// pedir de novo a mesma ocorrência devolve a guardada, sem gastar a cota da IA.
router.post('/:id/correcao', async (req, res) => {
  if (usarMock() || req.params.id === 'mock') {
    return res.json(CORRECAO_EXEMPLO);
  }

  const { problemaId, ocorrenciaId } = req.body ?? {};
  if (typeof problemaId !== 'string' || typeof ocorrenciaId !== 'string') {
    return res
      .status(400)
      .json({ erro: 'Informe o problema (problemaId) e a ocorrência (ocorrenciaId).' });
  }

  const analiseId = req.params.id;
  const analise = await prisma.analise.findUnique({ where: { id: analiseId } });
  if (!analise) {
    return res.status(404).json({ erro: 'Análise não encontrada. Confira o endereço da página.' });
  }
  if (analise.status !== 'concluida') {
    return res.status(409).json({ erro: 'A análise ainda não terminou. Espere o resultado.' });
  }

  const salvo = analise.resultado.problemas.find((p) => p.id === problemaId);
  // A IA recebe a explicação atual em português (análises antigas podem ter o texto em inglês).
  const [problema] = salvo ? atualizarTextos([salvo], await carregarRegras()) : [];
  const ocorrencia = problema?.ocorrencias.find((o) => o.id === ocorrenciaId);
  if (!ocorrencia) {
    return res.status(404).json({ erro: 'Esse problema não existe nesta análise.' });
  }

  const chave = { analiseId, problemaId, ocorrenciaId };
  const guardada = await prisma.correcao.findUnique({
    where: { analiseId_problemaId_ocorrenciaId: chave },
  });
  if (guardada) {
    const { codigoAntes, codigoDepois, explicacao } = guardada;
    return res.json({ codigoAntes, codigoDepois, explicacao });
  }

  let correcao;
  try {
    correcao = await gerarCorrecao({ problema, ocorrencia });
  } catch (erro) {
    if (erro instanceof ErroIA) return res.status(503).json({ erro: erro.mensagem });
    throw erro;
  }

  const { codigoAntes, codigoDepois, explicacao } = correcao;
  // upsert: se a pessoa clicou duas vezes, o segundo pedido não dá erro de duplicado.
  await prisma.correcao.upsert({
    where: { analiseId_problemaId_ocorrenciaId: chave },
    update: {},
    create: { ...chave, codigoAntes, codigoDepois, explicacao },
  });
  return res.json({ codigoAntes, codigoDepois, explicacao });
});

// GET /api/analises/:id/pdf
// Baixa o relatório em PDF (gerado a partir de public/relatorio.html, página da Clara).
router.get('/:id/pdf', async (req, res) => {
  const id = req.params.id;
  let nome = 'exemplo';

  if (!usarMock() && id !== 'mock') {
    const analise = await prisma.analise.findUnique({ where: { id } });
    if (!analise) {
      return res
        .status(404)
        .json({ erro: 'Análise não encontrada. Confira o endereço da página.' });
    }
    if (analise.status !== 'concluida') {
      return res.status(409).json({ erro: 'A análise ainda não terminou. Espere o resultado.' });
    }
    nome = analise.url ? new URL(analise.url).hostname.replace(/^www\./, '') : 'codigo-html';
  }

  let pdf;
  try {
    pdf = await gerarPdf(id);
  } catch (erro) {
    if (erro instanceof ErroAnalise) return res.status(500).json({ erro: erro.mensagem });
    throw erro;
  }

  const data = new Date().toISOString().slice(0, 10);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="relatorio-acessibilidade-${nome}-${data}.pdf"`,
    'Cache-Control': 'no-store',
  });
  return res.send(Buffer.from(pdf));
});

export default router;
