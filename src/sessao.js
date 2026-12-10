// Responsável: Igor
// Sessão de login: cookie no navegador, dados da sessão na tabela "sessoes".
import 'dotenv/config';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';

const PgStore = connectPgSimple(session);

const SETE_DIAS = 1000 * 60 * 60 * 24 * 7;

// Sem banco configurado (quem usa só o mock), a sessão fica na memória.
const store = process.env.DATABASE_URL
  ? new PgStore({
      conObject: {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
      },
      tableName: 'sessoes',
      createTableIfMissing: true,
    })
  : undefined;

export const sessao = session({
  store, //diz onde as sessões ficam guardadas
  secret: process.env.SESSION_SECRET, //assina o cookie para caso de outra pessoa se tentar passar por outra
  resave: false, //so regrava no banco quando algo mudar
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SETE_DIAS,
  },
});
// Barra quem não está logado. Use antes de qualquer rota que precisa de conta.
export function exigirLogin(req, res, next) {
  if (!req.session.usuarioId) {
    return res.status(401).json({ erro: 'Entre na sua conta para continuar.' });
  }
  next();
}