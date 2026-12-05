# Acessa+

**Plataforma de acessibilidade digital inteligente.**

O Acessa+ verifica se um site pode ser usado por pessoas com deficiência e mostra, em português simples, o que precisa ser corrigido. Basta colar o endereço de um site: a plataforma dá uma nota de 0 a 100, aponta cada problema no próprio print da página, explica por que ele atrapalha e sugere o código para resolver.

Projeto desenvolvido por estudantes de Análise e Desenvolvimento de Sistemas do **IFPI Campus Floriano**.

> 🚧 Projeto em desenvolvimento.

---

## Sumário

- [Por que o Acessa+ existe](#por-que-o-acessa-existe)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Rotas da API](#rotas-da-api)
- [Como contribuir](#como-contribuir)
- [Equipe](#equipe)

---

## Por que o Acessa+ existe

Segundo a PNAD Contínua 2022, do IBGE, o Brasil tem cerca de **18,6 milhões de pessoas com deficiência**, 8,9% da população de 2 anos ou mais. Muitas delas encontram barreiras todos os dias na internet: imagens sem descrição, textos com pouco contraste, botões que só funcionam com o mouse, formulários sem rótulos.

A Lei Brasileira de Inclusão (Lei 13.146/2015) obriga sites de empresas e de órgãos públicos a serem acessíveis, e o governo federal tem um modelo próprio de acessibilidade, o **eMAG**. Mesmo assim, quem desenvolve sites raramente sabe verificar isso, e as ferramentas existentes costumam ser técnicas e não seguem o padrão brasileiro.

O Acessa+ resolve isso com uma ferramenta em português, feita para quem não é especialista e alinhada à WCAG e ao eMAG.

---

## Funcionalidades

São 16 funcionalidades, organizadas em 5 grupos.

### Análise
- **Análise por URL:** qualquer site público pode ser analisado colando o endereço.
- **Análise por HTML:** colando o código ou enviando um arquivo `.html`, para páginas em desenvolvimento ou que exigem login.
- **Regras do eMAG:** verificações do modelo brasileiro, como link "Ir para o conteúdo", atalhos de teclado e opção de alto contraste.
- **Nota de acessibilidade:** nota geral de 0 a 100 e uma nota para cada princípio da WCAG (perceptível, operável, compreensível e robusto).

### Resultado
- **Problemas explicados em português:** o que está errado, quem é afetado e como corrigir.
- **Mapa visual:** print da página com cada erro marcado no lugar onde está.
- **Correção com IA:** código antes e depois, pronto para copiar.
- **Relatório em PDF:** documento completo para enviar a quem cuida do site.

### Simuladores
Quatro simuladores, reunidos na página Simuladores:
- **Daltonismo:** a página vista com 4 tipos de daltonismo.
- **Baixa visão:** a página com desfoque e redução de contraste, em diferentes níveis.
- **Leitor de tela:** a ordem e a forma como um leitor de tela anuncia cada elemento, com leitura em voz alta.
- **Navegação por teclado:** a ordem do foco ao apertar Tab e os elementos que o teclado não alcança.

### Acompanhamento
- **Conta de usuário:** cadastro com e-mail ou com Google.
- **Histórico e evolução:** gráfico da nota ao longo do tempo e comparação entre duas análises.

### Público
- **Observatório do Piauí:** ranking com a nota de acessibilidade dos sites públicos do estado.
- **Guia de acessibilidade:** uma página para cada regra, com exemplos de código errado e certo.

### A própria plataforma é acessível
VLibras, alto contraste, ajuste do tamanho da fonte, navegação completa por teclado e testes com leitor de tela.

---

## Tecnologias

| Parte | Tecnologia |
| --- | --- |
| Servidor | [Node.js](https://nodejs.org/) com [Express](https://expressjs.com/) |
| Análise dos sites | [Puppeteer](https://pptr.dev/) e [axe-core](https://github.com/dequelabs/axe-core) |
| Banco de dados | [Prisma](https://www.prisma.io/) (banco a definir) |
| Login | express-session, bcrypt e Passport (Google) |
| Inteligência artificial | Gemini (Google), com Groq como reserva |
| Interface | HTML, CSS e JavaScript |
| Gráficos | [Chart.js](https://www.chartjs.org/) |
| Libras | [VLibras](https://www.gov.br/governodigital/pt-br/vlibras) |
| Leitura em voz alta | Web Speech API do navegador |

---

## Como rodar o projeto

### Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou superior
- npm
- Um banco de dados compatível com o Prisma
- Chaves das APIs de IA (Gemini e, opcionalmente, Groq)

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/SEU-USUARIO/acessa-mais.git
cd acessa-mais

# 2. Instale as dependências
npm install

# 3. Crie o arquivo de variáveis de ambiente
cp .env.example .env
# depois preencha os valores no .env

# 4. Crie as tabelas no banco
npx prisma migrate dev

# 5. Rode o projeto em modo de desenvolvimento
npm run dev
```

Depois, acesse `http://localhost:3000` no navegador.

> O Puppeteer baixa uma versão do Chromium na instalação. Em servidores, use o `Dockerfile` do projeto, que já inclui o Chromium.

---

## Variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto com base no `.env.example`:

```env
# Servidor
PORT=3000
SESSION_SECRET=troque-por-um-texto-secreto

# Banco de dados
DATABASE_URL=

# Login com Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Inteligência artificial
GEMINI_API_KEY=
GROQ_API_KEY=

# Armazenamento dos prints
STORAGE_URL=
STORAGE_KEY=
```

> ⚠️ Nunca envie o arquivo `.env` para o GitHub. Ele já deve estar no `.gitignore`.

---

## Estrutura de pastas

```
acessa-mais/
├── prisma/                  # Esquema e migrações do banco (Igor)
├── public/                  # Frontend (HTML, CSS e JS), servido pelo Express
│   ├── css/
│   │   ├── base.css         # Cores, fontes, layout e alto contraste
│   │   └── componentes.css  # Botões, campos, abas, cartões, selos, nota
│   ├── img/                 # Logo (normal e alto contraste)
│   ├── js/
│   │   ├── api.js           # Funções que chamam a API
│   │   ├── layout.js        # Cabeçalho, menu lateral, rodapé e VLibras
│   │   ├── acessibilidade.js # Alto contraste e A+ / A−
│   │   ├── componentes/     # Abas e outros componentes acessíveis
│   │   ├── resultado/       # Tela de resultado
│   │   ├── mapa/            # Mapa visual
│   │   ├── simuladores/     # Daltonismo, baixa visão, teclado, leitor de tela
│   │   └── painel/          # Painel, histórico, observatório
│   ├── mocks/               # Dados de exemplo (analise.json, observatorio.json, print)
│   ├── index.html
│   ├── analise.html
│   ├── simuladores.html
│   ├── relatorio.html
│   ├── observatorio.html
│   ├── aprenda.html
│   ├── componentes.html     # Guia de componentes para o grupo do front
│   └── ...
├── conteudo/
│   └── regras.json          # Textos em português de cada regra
├── docs/
│   ├── contrato-analise.md  # Formato do JSON da análise
│   ├── responsaveis.md      # Quem cuida de cada pasta
│   ├── identidade-visual.pdf # Cores, fonte e logo
│   └── telas.pdf            # Protótipos das telas
├── src/                     # Backend (Node.js + Express)
│   ├── motor/               # Puppeteer, axe-core, regras do eMAG
│   │   ├── emag/
│   │   └── index.js         # analisar({ url, html })
│   ├── routes/              # Rotas da API
│   ├── ia/                  # Correção com IA
│   ├── db.js                # Conexão com o banco (Igor, a criar)
│   ├── nota.js
│   ├── pdf.js
│   └── server.js
├── scripts/                 # testar-motor.js, gerar-mock.js e o script do observatório
├── .claude/skills/          # Skills do Claude Code: minha-parte, checklist-acessibilidade
├── CLAUDE.md                # Instruções do projeto para o Claude Code
├── CONTRIBUTING.md
├── Dockerfile               # Igor, a criar
├── .env.example
└── package.json
```

---

## Rotas da API

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/analises` | Recebe `{ url }` ou `{ html }` e inicia uma análise |
| `GET` | `/api/analises/:id` | Retorna o status e o resultado da análise |
| `POST` | `/api/analises/:id/correcao` | Gera a correção de um problema com IA |
| `GET` | `/api/analises/:id/pdf` | Baixa o relatório em PDF |
| `GET` | `/api/sites` | Lista os sites do usuário logado |
| `GET` | `/api/sites/:id/historico` | Retorna o histórico de notas de um site |
| `GET` | `/api/observatorio` | Retorna o ranking do observatório |
| `POST` | `/api/observatorio/atualizar` | Reanalisa os sites do observatório (protegida) |

---

## Como contribuir

1. Crie uma branch a partir da `main` para a sua tarefa:
   ```bash
   git checkout -b nome-da-tarefa
   ```
2. Faça commits pequenos e com mensagens claras.
3. Envie a branch e abra um pull request.
4. Peça a revisão de alguém do seu grupo antes de juntar na `main`.

**Regras da equipe:**
- Ninguém envia direto para a `main`.
- Ninguém muda o formato do JSON da análise sem avisar o grupo.
- Todo componente novo já nasce acessível.

---

## Equipe

**Frontend**
- Alice
- Brenda
- Clara
- Isaac
- Maria Vitória

**Backend e banco de dados**
- André
- Igor
- Kayk
- Ysmael

---

<p align="center">
  Feito em Floriano, Piauí · IFPI Campus Floriano · Análise e Desenvolvimento de Sistemas
</p>
