---
name: minha-parte
description: Mostra a parte de cada integrante do Acessa+ (arquivos, tarefas, de quem depende, o que usar enquanto espera e quando está pronto). Use quando alguém disser o próprio nome ou perguntar "qual é a minha parte", "o que eu faço agora", "quais arquivos são meus", "de quem eu dependo" ou pedir ajuda para começar a sua tarefa.
---

# Minha parte no Acessa+

1. Descubra quem é a pessoa (pergunte o nome se ela não disser).
2. Mostre a seção dela abaixo: arquivos, tarefas, dependências, o que usar enquanto espera e
   quando a parte está pronta.
3. Abra os arquivos dela e procure os comentários `TODO (Nome)` para dizer o que já existe e o
   que falta. Confira também `docs/responsaveis.md`, que é a fonte oficial dos arquivos.
4. Lembre as regras: branch por tarefa, pull request revisado por alguém do mesmo grupo, não
   mudar o contrato (`docs/contrato-analise.md`) sem avisar e, no frontend, seguir a skill
   `checklist-acessibilidade`.

Todo o frontend começa com o mock (`USAR_MOCK=true`, `public/mocks/analise.json`), então
ninguém precisa esperar o backend.

---

## Frontend

### Alice — base visual, acessibilidade da plataforma e apresentação

- **Arquivos:** `public/css/base.css`, `public/css/componentes.css`, `public/js/layout.js`,
  `public/js/acessibilidade.js`, `public/js/componentes/`, `public/componentes.html`,
  `public/img/`, `public/index.html`, `public/sobre.html`, `public/404.html`.
- **Tarefas:** manter a identidade visual (`docs/identidade-visual.pdf`) e o guia de componentes;
  novos componentes acessíveis (modal, avisos); página inicial com o seletor URL/HTML; página
  Sobre com equipe e declaração de acessibilidade; testes com NVDA e com o próprio Acessa+;
  slides e roteiro da demonstração.
- **Depende de:** nada para começar.
- **Pronto quando:** dá para usar o site inteiro só com teclado e com o NVDA, e o Acessa+ tira
  nota acima de 90 nele mesmo.

### Clara — tela de resultado e relatório

- **Arquivos:** `public/analise.html`, `public/relatorio.html`, `public/js/resultado/`.
- **Tarefas:** tela de espera com progresso; abas **Resumo, Problemas, Mapa visual e Relatório**
  (a aba Mapa visual recebe o componente da Brenda); nota geral e dos 4 princípios; contagem com
  os **4 níveis de gravidade**; lista de problemas com filtros; botão "Gerar correção" com antes e
  depois; link "Testar nos simuladores" levando o id da análise; página de relatório para o PDF.
- **Depende de:** André (rota da análise e da IA), Kayk (notas), Maria Vitória (textos das regras).
- **Enquanto espera:** `public/mocks/analise.json` e a correção fixa de
  `POST /api/analises/mock/correcao`.
- **Pronto quando:** uma análise real aparece completa, com filtros, correção com IA e relatório.

### Brenda — mapa visual e simuladores visuais

- **Arquivos:** `public/simuladores.html`, `public/js/mapa/`,
  `public/js/simuladores/daltonismo.js`, `public/js/simuladores/baixa-visao.js`,
  `public/js/simuladores/teclado.js`.
- **Tarefas:** página **Simuladores** com os 4 cartões (abrir o simulador escolhido com o print da
  análise); mapa visual com caixas numeradas por gravidade, ligado à lista de problemas, com zoom;
  simulador de **daltonismo** (protanopia, deuteranopia, tritanopia e acromatopsia com
  `feColorMatrix`); simulador de **baixa visão** (desfoque e redução de contraste em níveis);
  simulador de **teclado** (números na ordem do Tab e aviso do que não é alcançável).
- **Depende de:** Ysmael (print e posições), Kayk (ordem do teclado), Clara (abas da tela de
  resultado).
- **Enquanto espera:** print, caixas e `ordemTeclado` do mock.
- **Pronto quando:** as marcações caem em cima dos elementos num site real e os simuladores de
  daltonismo, baixa visão e teclado funcionam.

### Maria Vitória — leitor de tela, textos e guia

- **Arquivos:** `public/js/simuladores/leitor.js`, `conteudo/regras.json`,
  `public/aprenda.html`, `public/regra.html`.
- **Tarefas:** simulador de **leitor de tela** (lista na ordem de leitura e voz em pt-BR com a
  Web Speech API, com tocar, pausar e avançar), aberto pela página Simuladores; textos de cada
  regra em `conteudo/regras.json`; páginas do guia com exemplos de código errado e certo.
- **Depende de:** Kayk (lista do leitor de tela), Ysmael (lista das regras do eMAG).
- **Enquanto espera:** `leitorDeTela` do mock e os títulos em inglês da axe-core.
- **Pronto quando:** toda regra que aparece num resultado tem texto e página no guia, e o
  simulador lê em voz alta uma página real.

### Isaac — contas, histórico e observatório

- **Arquivos:** `public/entrar.html`, `public/cadastro.html`, `public/painel.html` (Minha conta),
  `public/site.html`, `public/comparar.html`, `public/observatorio.html`, `public/js/painel/`.
- **Tarefas:** telas de entrar e cadastro (com Google); **Minha conta** com histórico, sites e
  "Reanalisar", mandando para `entrar.html` quem não estiver logado; evolução do site com
  Chart.js; comparação entre duas análises; observatório com ranking e filtro por tipo de órgão.
- **Depende de:** Igor (login e rotas de sites e histórico), André (dados do observatório),
  Clara (componentes de nota).
- **Enquanto espera:** `public/mocks/observatorio.json` e dados de exemplo fixos no código.
- **Pronto quando:** um usuário logado vê o histórico com gráfico, compara duas análises e o
  ranking aparece com dados reais.

---

## Backend

### Ysmael — motor de análise, parte 1

- **Arquivos:** `src/motor/axe.js`, `src/motor/emag/`, `src/motor/print.js`.
- **Tarefas:** axe-core com WCAG 2.1 A e AA; regras do eMAG (`REGRAS_EMAG`); posição de cada
  ocorrência com `getBoundingClientRect()`; print da página inteira até 8.000 px.
- **Depende de:** contrato fechado (já está em `docs/contrato-analise.md`).
- **Para testar:** `npm run testar-motor`.
- **Pronto quando:** para qualquer URL, o motor devolve os problemas com posição certa no print
  e as regras do eMAG funcionando.

### Kayk — motor de análise, parte 2

- **Arquivos:** `src/motor/leitor.js`, `src/motor/teclado.js`, `src/nota.js`.
- **Tarefas:** lista do leitor de tela a partir da árvore de acessibilidade; ordem do Tab e
  elementos não alcançáveis; cálculo da nota (pesos 10, 7, 3 e 1) com testes.
- **Depende de:** Ysmael (página aberta e resultado da axe-core).
- **Enquanto espera:** rodar sobre `public/mocks/pagina-exemplo.html`.
- **Pronto quando:** nota, leitor de tela e ordem do teclado conferidos à mão em pelo menos 3
  sites.

### André — servidor, rotas de análise, IA e relatório

- **Arquivos:** `src/server.js`, `src/motor/index.js`, `src/routes/analises.js`,
  `src/routes/observatorio.js`, `src/ia/`, `src/pdf.js`, `public/js/api.js`, `public/mocks/`,
  `scripts/`.
- **Tarefas:** análise real em segundo plano com status; análise por HTML; erros em português;
  junção dos textos de `conteudo/regras.json`; correção com IA (Gemini, Groq de reserva, cache);
  PDF a partir de `relatorio.html`; observatório.
- **Depende de:** Igor (banco e upload do print), Ysmael e Kayk (motor), Maria Vitória (textos),
  Clara (página do relatório).
- **Pronto quando:** colar uma URL no site publicado gera um resultado real, a correção com IA
  aparece e o PDF baixa.

### Igor — banco de dados, contas e infraestrutura

- **Arquivos:** `prisma/`, `src/db.js`, `src/storage.js`, `src/routes/auth.js`,
  `src/routes/sites.js`, `Dockerfile`.
- **Tarefas:** Prisma com as tabelas Usuario, Site, Analise e Correcao; armazenamento dos
  prints; login com e-mail e senha e com Google; rotas de sites e histórico; Dockerfile com
  Chromium e deploy.
- **Depende de:** nada para começar.
- **Pronto quando:** o usuário cria conta, entra, e o painel lista as análises dele vindas do
  banco, no site publicado.
