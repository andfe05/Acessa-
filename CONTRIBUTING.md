# Como contribuir com o Acessa+

## Antes de começar

1. Instale o [Node.js](https://nodejs.org/) 22.12 ou superior (a versão LTS mais recente é a melhor escolha).
2. Instale as extensões recomendadas do VS Code (ESLint, Prettier e EditorConfig). O VS Code
   sugere sozinho quando você abre a pasta.
3. Rode:

   ```bash
   npm install
   cp .env.example .env
   npm run testar-motor   # confere se o Puppeteer e a axe-core funcionam na sua máquina
   npm run dev            # abre em http://localhost:3000
   ```

Com `USAR_MOCK=true` no `.env`, a API devolve os dados de exemplo de `public/mocks/`. Assim o
frontend funciona antes de o motor ficar pronto.

## Fluxo de trabalho

1. **Uma branch por tarefa**, sempre a partir da `main` atualizada:

   ```bash
   git checkout main
   git pull
   git checkout -b mapa-caixas-numeradas
   ```

   Use nomes curtos em português, com hífen.

2. **Commits curtos em português**, dizendo o que mudou:

   ```text
   feat: caixas numeradas no mapa visual
   fix: foco some ao fechar o modal
   docs: explica o campo caixa no contrato
   ```

   Prefixos: `feat` (funcionalidade nova), `fix` (correção), `docs` (documentação), `style`
   (só visual ou formatação), `refactor` (reorganização sem mudar o comportamento), `test`
   (testes), `chore` (configuração).

3. **Antes de enviar**, rode `npm run lint` e `npm run format`.

4. **Abra um pull request pequeno** e peça a revisão de **alguém do mesmo grupo** (frontend ou
   backend). Só junte na `main` depois da aprovação.

## Regras da equipe

- **Ninguém envia direto para a `main`.** Tudo passa por pull request.
- **Ninguém muda o contrato sem avisar.** Qualquer mudança no formato do resultado
  ([`docs/contrato-analise.md`](docs/contrato-analise.md)) é combinada no grupo antes, e o
  mesmo pull request atualiza o documento, o JSDoc de `src/motor/index.js` e o mock
  (`npm run gerar-mock`).
- **Cada um na sua pasta.** Veja [`docs/responsaveis.md`](docs/responsaveis.md). Precisou mexer
  na parte de outra pessoa? Combine com ela.
- **Todo componente já nasce acessível:** texto alternativo, rótulos nos campos, contraste
  mínimo de 4,5:1, navegação por teclado e foco visível. Use as variáveis de `public/css/base.css`.
- **Tudo o que o usuário vê fica em português do Brasil**, inclusive mensagens de erro.
- **Nunca envie o `.env`** nem chaves de API para o GitHub.
- **Travou por mais de uma hora?** Peça ajuda no grupo.
