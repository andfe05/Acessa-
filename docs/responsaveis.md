# Quem cuida de cada parte

Cada pessoa trabalha principalmente nos arquivos da sua parte, o que evita conflitos no Git.
Precisa mexer no arquivo de outra pessoa? Combine com ela antes e marque-a no pull request.

## Frontend

| Pasta / arquivo                                                           | Responsável   |
| ------------------------------------------------------------------------- | ------------- |
| `public/css/base.css`                                                     | Alice         |
| `public/js/layout.js`                                                     | Alice         |
| `public/js/acessibilidade.js`                                             | Alice         |
| `public/js/componentes/` (abas, modal, avisos)                            | Alice         |
| `public/index.html`, `public/sobre.html`, `public/404.html`               | Alice         |
| `public/analise.html`, `public/relatorio.html`                            | Clara         |
| `public/js/resultado/`                                                    | Clara         |
| `public/js/mapa/`                                                         | Brenda        |
| `public/js/simuladores/daltonismo.js`, `public/js/simuladores/teclado.js` | Brenda        |
| `public/js/simuladores/leitor.js`                                         | Maria Vitória |
| `conteudo/regras.json`                                                    | Maria Vitória |
| `public/aprenda.html`, `public/regra.html`                                | Maria Vitória |
| `public/entrar.html`, `public/cadastro.html`, `public/painel.html`        | Isaac         |
| `public/site.html`, `public/comparar.html`, `public/observatorio.html`    | Isaac         |
| `public/js/painel/`                                                       | Isaac         |

## Backend

| Pasta / arquivo                                                              | Responsável |
| ---------------------------------------------------------------------------- | ----------- |
| `src/motor/axe.js`, `src/motor/print.js`, `src/motor/emag/` (motor, parte 1) | Ysmael      |
| `src/motor/leitor.js`, `src/motor/teclado.js` (motor, parte 2)               | Kayk        |
| `src/nota.js` (e os testes do cálculo)                                       | Kayk        |
| `src/server.js`, `src/motor/index.js`                                        | André       |
| `src/routes/analises.js`, `src/routes/observatorio.js`                       | André       |
| `src/ia/`, `src/pdf.js`                                                      | André       |
| `public/js/api.js`, `public/mocks/`, `scripts/`                              | André       |
| `docs/contrato-analise.md` (com Ysmael e Kayk; revisão de Clara e Brenda)    | André       |
| `prisma/`, `src/db.js`, `src/storage.js`                                     | Igor        |
| `src/routes/auth.js`, `src/routes/sites.js`                                  | Igor        |
| `Dockerfile`, deploy e variáveis de ambiente                                 | Igor        |

## Arquivos de todo mundo

`package.json`, `eslint.config.js`, `.prettierrc.json`, `.editorconfig` e `.env.example`: avise
no grupo antes de mudar. Para adicionar uma dependência, diga qual e por quê no pull request.
