---
name: checklist-acessibilidade
description: Checklist de acessibilidade e de identidade visual do Acessa+. Use ao criar, alterar ou revisar qualquer tela, componente, HTML, CSS ou JavaScript do frontend (public/), e antes de abrir um pull request do grupo do front.
---

# Checklist de acessibilidade do Acessa+

Uma ferramenta de acessibilidade inacessível derruba o projeto. Confira cada item antes de
entregar. Referências: `docs/identidade-visual.pdf`, `docs/telas.pdf` e o guia
`public/componentes.html` (HTML pronto para copiar).

## Identidade visual

- [ ] Só cores das variáveis de `public/css/base.css`. Nenhuma cor solta no CSS.
- [ ] **Verde-água (`--cor-destaque`, #A8DCD2) só como fundo**, com texto escuro
      (`--cor-principal` ou `--cor-texto`). Nunca como texto, ícone, borda de campo ou foco:
      o contraste com o branco é de 1,5:1.
- [ ] Componentes de `public/css/componentes.css` reaproveitados (botão, campo, seletor,
      abas, cartão, selo, nota) em vez de estilos novos parecidos.
- [ ] Espaçamentos com `--espaco-1` a `--espaco-4` (8, 16, 24, 32 px).
- [ ] Página nova usa o layout compartilhado: `<html lang="pt-BR">`, `<title>` próprio, link
      `.pular` "Ir para o conteúdo", `<main id="conteudo" tabindex="-1">`, `base.css`,
      `componentes.css` e `js/layout.js`.

## Conteúdo e estrutura

- [ ] HTML semântico: `button` para ações, `a href` para navegação, listas, `section` com título.
- [ ] Um único `h1` por página e títulos sem pular nível.
- [ ] Toda imagem com `alt` (vazio se for decorativa). Ícones SVG com `aria-hidden="true"`.
- [ ] Todo campo com `<label for>`. Dicas e erros ligados com `aria-describedby`;
      campo com erro com `aria-invalid="true"`.
- [ ] Textos em português do Brasil, simples e sem jargão.

## Cor e contraste

- [ ] Texto normal com contraste mínimo de 4,5:1; texto grande (24 px, ou 18,66 px em negrito) 3:1.
- [ ] Bordas de campos e controles com pelo menos 3:1 (`--cor-borda-campo`).
- [ ] A cor nunca é a única informação: selos de gravidade sempre com o texto escrito.
- [ ] Gravidade com os 4 níveis do contrato (crítico, sério, moderado, leve), sem agrupar,
      usando os selos `.selo--critico`, `.selo--serio`, `.selo--moderado` e `.selo--leve`.
- [ ] Funciona no alto contraste (`html.alto-contraste`): fundo preto, texto branco, links e
      foco amarelos. Teste com o botão ◐ do cabeçalho.

## Teclado e foco

- [ ] Tudo o que funciona com mouse funciona com teclado (Tab, Shift + Tab, Enter, Espaço, Esc).
- [ ] Ordem do Tab segue a ordem visual. Sem `tabindex` maior que 0.
- [ ] Foco sempre visível: contorno de 3 px na cor principal (branco sobre a cor principal,
      amarelo no alto contraste), com pelo menos 3:1 com o fundo. Nunca `outline: none` sem
      substituto.
- [ ] Menus e painéis que abrem por botão usam `aria-expanded` e fecham com Esc, devolvendo o foco.
- [ ] Abas seguem o padrão de `public/js/componentes/abas.js` (setas, Home, End).
- [ ] Mudanças dinâmicas importantes são anunciadas (`role="status"`, `role="alert"` ou
      `anunciar()` de `public/js/acessibilidade.js`).

## Responsivo e zoom

- [ ] Funciona em 390 px de largura (o menu lateral vira o botão "Menu") e com A+ no máximo,
      sem texto cortado nem rolagem horizontal.

## Como testar

1. `npm run dev` e abra a página em `http://localhost:3000`.
2. Navegue só com o teclado do começo ao fim.
3. Ligue o alto contraste e aumente a fonte com A+.
4. Rode a axe-core (extensão axe DevTools ou o próprio Acessa+) e corrija o que aparecer.
5. Teste com o leitor de tela NVDA as partes interativas.
