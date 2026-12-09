// Responsável: André
import dotenv from 'dotenv';
import express from 'express';
import { fileURLToPath } from 'node:url';

import analisesRouter from './routes/analises.js';
import observatorioRouter from './routes/observatorio.js';
import sitesRouter from './routes/sites.js';
import authRouter from './routes/auth.js';
import { sessao } from './sessao.js';
import { marcarInterrompidas, retomarInterrompidas } from './analise/processar.js';

dotenv.config({ quiet: true });

const PASTA_PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const PORTA = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Limite de 2 MB para caber o HTML colado pelo usuário.
app.use(express.json({ limit: '2mb' }));
// Sessão de login (Igor): precisa vir antes das rotas.
app.use(sessao);
// Frontend estático. "extensions" permite abrir /analise em vez de /analise.html.
app.use(express.static(PASTA_PUBLIC, { extensions: ['html'] }));

// API
app.get('/api/saude', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/analises', analisesRouter);
app.use('/api/observatorio', observatorioRouter);
app.use('/api/sites', sitesRouter);
app.use('/api/auth', authRouter);

// Rota de API que não existe: 404 em JSON.
app.use('/api', (_req, res) => {
  res.status(404).json({ erro: 'Rota da API não encontrada.' });
});

// Qualquer outra rota que não existe: página 404.
app.use((_req, res) => {
  res.status(404).sendFile('404.html', { root: PASTA_PUBLIC });
});

// Tratador de erros central: sempre responde { erro: "mensagem em português" }.
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;

  let mensagem = 'Erro interno no servidor. Tente novamente em alguns instantes.';
  if (err.type === 'entity.too.large') {
    mensagem = 'O conteúdo enviado passa do limite de 2 MB.';
  } else if (err.type === 'entity.parse.failed') {
    mensagem = 'O corpo da requisição não é um JSON válido.';
  } else if (status < 500 && err.mensagem) {
    mensagem = err.mensagem;
  } else if (status < 500) {
    mensagem = 'Requisição inválida.';
  }

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({ erro: mensagem });
});

app.listen(PORTA, () => {
  console.log(`Acessa+ rodando em http://localhost:${PORTA}`);
  if (process.env.USAR_MOCK === 'true') {
    console.log('USAR_MOCK=true: as rotas de análise e do observatório usam public/mocks/.');
  } else if (process.env.DATABASE_URL) {
    // Ao subir: retoma as análises que o reinício interrompeu (ver retomarInterrompidas).
    retomarInterrompidas()
      .then(({ retomadas, comErro }) => {
        if (retomadas)
          console.log(`${retomadas} análise(s) interrompida(s) pelo reinício retomada(s).`);
        if (comErro) console.log(`${comErro} análise(s) interrompida(s) marcada(s) como erro.`);
      })
      .catch((erro) => console.error('Não foi possível retomar as análises interrompidas:', erro));

    // A cada 5 minutos: marca como erro as que travaram sem o servidor reiniciar (raro).
    const conferir = () =>
      marcarInterrompidas()
        .then((total) => {
          if (total) console.log(`${total} análise(s) presa(s) marcada(s) como erro.`);
        })
        .catch((erro) => console.error('Não foi possível conferir as análises presas:', erro));
    setInterval(conferir, 5 * 60 * 1000).unref();
  }
});
