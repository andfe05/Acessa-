# Acessa+ — instruções para o Claude

Plataforma web que analisa a acessibilidade de sites (WCAG 2.1 A/AA + eMAG) e explica os
problemas em português. Projeto de 9 estudantes de ADS do IFPI Campus Floriano.

## Stack e comandos

- Backend: Node.js ≥ 22.12, Express 5, ES Modules. Motor: Puppeteer + axe-core.
- Frontend: HTML, CSS e JavaScript puro em `public/`, servido pelo Express. Sem framework.
- `npm run dev` (servidor com recarga) · `npm run lint` · `npm run format`
- `npm run testar-motor` (confere Puppeteer + axe-core) · `npm run gerar-mock` (refaz `public/mocks/analise.json`)
- Com `USAR_MOCK=true` no `.env`, as rotas de análise e do observatório devolvem `public/mocks/`.

## Regras do projeto

- **Tudo o que o usuário vê fica em português do Brasil**, inclusive mensagens de erro da API
  (`{ "erro": "..." }`).
- **Contrato JSON:** `docs/contrato-analise.md`. Não mude, renomeie ou remova campo sem o usuário
  pedir. Se mudar, atualize no mesmo commit o documento, o JSDoc de `src/motor/index.js` e o mock.
- **Responsáveis:** `docs/responsaveis.md`. Cada pessoa trabalha nas suas pastas; avise antes
  de mexer na parte de outra pessoa.
- Não configure banco, login nem Docker sem pedido: são do Igor (`TODO (Igor)`).
- Git: uma branch por tarefa, commits curtos em português (`feat:`, `fix:`, `docs:`, `style:`,
  `chore:`), pull request revisado por alguém do mesmo grupo. Nada direto na `main` sem pedido.

## Telas e menu

Menu lateral (em `layout.js`): Início (`index.html`), Resultado da análise (`analise.html`, com
as abas Resumo, Problemas, Mapa visual e Relatório), Simuladores (`simuladores.html`), Guia de
acessibilidade (`aprenda.html`, `regra.html`), Observatório (`observatorio.html`), Minha conta
(`painel.html`; sem login, manda para `entrar.html`) e Sobre (`sobre.html`). Telas sem protótipo:
`site.html`, `comparar.html`, `entrar.html`, `cadastro.html`.

São 16 funcionalidades. Os **4 simuladores** ficam em `simuladores.html`, cada um num arquivo de
`public/js/simuladores/`: `daltonismo.js`, `baixa-visao.js` e `teclado.js` (Brenda) e `leitor.js`
(Maria Vitória).

Para saber o que cabe a cada pessoa, use a skill `minha-parte`.

## Identidade visual e frontend

- Identidade: `docs/identidade-visual.pdf`. Protótipos das telas: `docs/telas.pdf`.
- Guia vivo dos componentes, com HTML para copiar: `public/componentes.html`
  (abra em `http://localhost:3000/componentes.html`).
- Estilos: `public/css/base.css` (variáveis, layout, alto contraste) e
  `public/css/componentes.css` (botões, campos, seletor URL/HTML, abas, cartão, selos, nota).
- Layout compartilhado: `public/js/layout.js` coloca cabeçalho, menu lateral, rodapé e VLibras.
  Toda página só precisa do link `.pular` "Ir para o conteúdo" e de `<main id="conteudo" tabindex="-1">`.
- Use **sempre as variáveis** (`--cor-principal`, `--cor-texto`, `--espaco-2`...). Nada de cor solta.
- **Regra do verde-água:** `--cor-destaque` (#A8DCD2) tem contraste de 1,5:1 com o branco.
  Nunca use como cor de texto, ícone, borda de campo ou contorno de foco. Só como fundo, com
  texto escuro por cima (`--cor-principal` ou `--cor-texto`).
- Fonte Inter, texto de 16 px, títulos em negrito na cor principal. Espaçamentos: 8, 16, 24 e 32 px.
- Gravidade: 4 níveis (`critico`, `serio`, `moderado`, `leve`), iguais no contrato e na
  interface. Mostre os 4, sem agrupar, com os selos `.selo--*` sempre com o texto escrito.
- Antes de entregar qualquer tela ou componente, siga a skill `checklist-acessibilidade`.
