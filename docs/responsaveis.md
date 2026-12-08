# Quem cuida de cada parte

Cada pessoa trabalha principalmente nos arquivos da sua parte, o que evita conflitos no Git.
Precisa mexer no arquivo de outra pessoa? Combine com ela antes e marque-a no pull request.

## Frontend

| Pasta / arquivo                                                                  | Responsável   |
| -------------------------------------------------------------------------------- | ------------- |
| `public/css/base.css`, `public/css/componentes.css`                              | Alice         |
| `public/js/layout.js`, `public/js/acessibilidade.js`                             | Alice         |
| `public/js/componentes/` (abas e outros componentes acessíveis)                  | Alice         |
| `public/componentes.html` (guia de componentes), `public/img/`                   | Alice         |
| `public/index.html`, `public/sobre.html`, `public/404.html`                      | Alice         |
| `public/analise.html`, `public/relatorio.html`                                   | Clara         |
| `public/js/resultado/`                                                           | Clara         |
| `public/simuladores.html` (página dos 4 simuladores)                             | Brenda        |
| `public/js/mapa/` (aba Mapa visual)                                              | Brenda        |
| `public/js/simuladores/daltonismo.js`, `baixa-visao.js`, `teclado.js`            | Brenda        |
| `public/js/simuladores/leitor.js`                                                | Maria Vitória |
| `conteudo/regras.json`                                                           | Maria Vitória |
| `public/aprenda.html`, `public/regra.html`                                       | Maria Vitória |
| `public/entrar.html`, `public/cadastro.html`, `public/painel.html` (Minha conta) | Isaac         |
| `public/site.html`, `public/comparar.html`, `public/observatorio.html`           | Isaac         |
| `public/js/painel/`                                                              | Isaac         |

## Backend

| Pasta / arquivo                                                              | Responsável |
| ---------------------------------------------------------------------------- | ----------- |
| `src/motor/axe.js`, `src/motor/print.js`, `src/motor/emag/` (motor, parte 1) | Ysmael      |
| `src/motor/leitor.js`, `src/motor/teclado.js` (motor, parte 2)               | Kayk        |
| `src/nota.js` (e os testes do cálculo)                                       | Kayk        |
| `src/server.js`, `src/motor/index.js`, `src/motor/provisorio.js`             | André       |
| `src/analise/` (criar e processar análises, textos, erros, fila, segurança)  | André       |
| `src/observatorio.js`, `conteudo/observatorio.json` (lista de sites)         | André       |
| `src/routes/analises.js`, `src/routes/observatorio.js`                       | André       |
| `src/ia/`, `src/pdf.js`                                                      | André       |
| `public/js/api.js`, `public/mocks/`, `scripts/`                              | André       |
| `docs/contrato-analise.md` (com Ysmael e Kayk; revisão de Clara e Brenda)    | André       |
| `prisma/`, `src/db.js`, `src/storage.js`                                     | Igor        |
| `src/routes/auth.js`, `src/routes/sites.js`                                  | Igor        |
| `Dockerfile`, deploy e variáveis de ambiente                                 | Igor        |

## Arquivos de todo mundo

`package.json`, `eslint.config.js`, `.prettierrc.json`, `.editorconfig`, `.env.example`,
`CLAUDE.md` e `.claude/skills/`: avise no grupo antes de mudar. Para adicionar uma dependência,
diga qual e por quê no pull request.
