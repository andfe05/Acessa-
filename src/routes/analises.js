// Responsável: André
// Rotas de análise. Com USAR_MOCK=true elas devolvem os dados de public/mocks/,
// para o frontend integrar antes de o motor ficar pronto.
// Formato do resultado: docs/contrato-analise.md
import { Router } from 'express';
import { fileURLToPath } from 'node:url';

const router = Router();

const ARQUIVO_MOCK = fileURLToPath(new URL('../../public/mocks/analise.json', import.meta.url));

const usarMock = () => process.env.USAR_MOCK === 'true';

function urlValida(texto) {
  try {
    const url = new URL(texto);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function naoImplementado(res) {
  res.status(501).json({ erro: 'Ainda não implementado' });
}

const CORRECAO_EXEMPLO = {
  codigoAntes: '<img src="/img/brasao.svg" width="72" height="72">',
  codigoDepois:
    '<img src="/img/brasao.svg" width="72" height="72" alt="Brasão da Prefeitura de Vila Exemplo">',
  explicacao:
    'Foi adicionado o atributo alt com uma descrição curta da imagem, para que o leitor de tela consiga anunciá-la.',
};

// POST /api/analises  { url } ou { html }
router.post('/', (req, res) => {
  const { url, html } = req.body ?? {};
  const temUrl = typeof url === 'string' && url.trim() !== '';
  const temHtml = typeof html === 'string' && html.trim() !== '';

  if (!temUrl && !temHtml) {
    return res
      .status(400)
      .json({ erro: 'Envie o endereço do site (url) ou o código HTML (html) para analisar.' });
  }
  if (temUrl && !urlValida(url.trim())) {
    return res.status(400).json({
      erro: 'Endereço inválido. Use um endereço completo, como https://www.exemplo.com.br',
    });
  }

  if (usarMock()) {
    return res.status(202).json({ id: 'mock' });
  }

  // TODO (André): criar a análise no banco com status "processando",
  // chamar analisar() do motor em segundo plano e devolver o id.
  return naoImplementado(res);
});

// GET /api/analises/:id
router.get('/:id', (_req, res) => {
  if (usarMock()) {
    return res.sendFile(ARQUIVO_MOCK);
  }
  // TODO (André): buscar a análise no banco e devolver status e resultado.
  return naoImplementado(res);
});

// POST /api/analises/:id/correcao  { problemaId, ocorrenciaId }
router.post('/:id/correcao', (_req, res) => {
  if (usarMock()) {
    return res.json(CORRECAO_EXEMPLO);
  }
  // TODO (André): chamar src/ia/index.js (Gemini, com Groq de reserva) e guardar na tabela Correcao.
  return naoImplementado(res);
});

// GET /api/analises/:id/pdf
router.get('/:id/pdf', (_req, res) => {
  // TODO (André): gerar o PDF com src/pdf.js a partir de relatorio.html.
  naoImplementado(res);
});

export default router;
