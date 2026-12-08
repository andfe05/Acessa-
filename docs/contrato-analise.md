# Contrato do resultado de uma análise

Este é o formato do JSON que `GET /api/analises/:id` devolve. O backend produz exatamente
este formato e o frontend lê exatamente este formato.

- **Exemplo completo e real:** [`public/mocks/analise.json`](../public/mocks/analise.json),
  gerado por `npm run gerar-mock` a partir de
  [`public/mocks/pagina-exemplo.html`](../public/mocks/pagina-exemplo.html). As caixas batem com
  o print [`public/mocks/print-exemplo.png`](../public/mocks/print-exemplo.png).
- **Tipos em JSDoc:** [`src/motor/index.js`](../src/motor/index.js).

> ⚠️ **Ninguém muda, renomeia ou remove um campo sem avisar o grupo antes.** Mudou o contrato:
> atualize este arquivo, o JSDoc em `src/motor/index.js` e o mock (`npm run gerar-mock`) no
> mesmo pull request.

Convenções:

- Nomes de campos em português, em camelCase, sem acento (`criadaEm`, `quemAfeta`).
- Valores fixos (status, gravidade, princípio) em minúsculas e sem acento.
- Datas em ISO 8601 com fuso UTC (`2026-12-05T17:20:00.000Z`).
- Campo sem valor vem como `null` (nunca é omitido). Lista sem itens vem como `[]`.

---

## Visão geral

```jsonc
{
  "id": "mock",
  "origem": "url",
  "url": "https://prefeitura-vila-exemplo.example/",
  "status": "concluida",
  "mensagem": null,
  "criadaEm": "2026-12-05T17:20:00.000Z",
  "duracaoMs": 1800,
  "nota": { "geral": 30, "perceptivel": 28, "operavel": 35, "compreensivel": 30, "robusto": 23 },
  "resumo": { "critico": 3, "serio": 3, "moderado": 2, "leve": 0, "regrasAprovadas": 8 },
  "screenshot": { "url": "/mocks/print-exemplo.png", "largura": 1366, "altura": 768 },
  "problemas": [/* ... */],
  "leitorDeTela": [/* ... */],
  "ordemTeclado": [/* ... */],
}
```

---

## Campos da análise

| Campo          | Tipo           | Descrição                                                                           |
| -------------- | -------------- | ----------------------------------------------------------------------------------- |
| `id`           | string         | Identificador da análise. No mock, `"mock"`.                                        |
| `origem`       | string         | `"url"` (o usuário colou um endereço) ou `"html"` (colou ou enviou o código).       |
| `url`          | string \| null | Endereço analisado. `null` quando `origem` é `"html"`.                              |
| `status`       | string         | `"processando"`, `"concluida"` ou `"erro"`.                                         |
| `mensagem`     | string \| null | Mensagem em português para o usuário. Preenchida quando `status` é `"erro"`.        |
| `criadaEm`     | string         | Data e hora em que a análise foi criada (ISO 8601, UTC).                            |
| `duracaoMs`    | number \| null | Quanto tempo a análise levou, em milissegundos. `null` enquanto processa.           |
| `nota`         | objeto \| null | Notas de 0 a 100. Ver [nota](#nota).                                                |
| `resumo`       | objeto \| null | Contagens por gravidade. Ver [resumo](#resumo).                                     |
| `screenshot`   | objeto \| null | Print da página. Ver [screenshot](#screenshot).                                     |
| `problemas`    | lista \| null  | Problemas encontrados, do mais grave para o mais leve. Ver [problemas](#problemas). |
| `leitorDeTela` | lista \| null  | O que um leitor de tela anuncia, em ordem. Ver [leitorDeTela](#leitordetela).       |
| `ordemTeclado` | lista \| null  | Ordem do foco com a tecla Tab. Ver [ordemTeclado](#ordemteclado).                   |

### Status

| `status`        | O que vem preenchido                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `"processando"` | Só `id`, `origem`, `url`, `status`, `criadaEm`. Os campos do resultado vêm `null`.                                      |
| `"concluida"`   | Tudo. `mensagem` vem `null`.                                                                                            |
| `"erro"`        | Como em `"processando"`, mais `mensagem` explicando o erro (ex.: "O site demorou mais de 30 segundos para responder."). |

A tela de resultado consulta `GET /api/analises/:id` a cada 2 segundos enquanto o status for
`"processando"` (`aguardarAnalise()` em `public/js/api.js` já faz isso).

---

## `nota`

Inteiros de 0 a 100.

| Campo           | Descrição                                              |
| --------------- | ------------------------------------------------------ |
| `geral`         | Nota da página toda.                                   |
| `perceptivel`   | Princípio 1 da WCAG: dá para perceber o conteúdo?      |
| `operavel`      | Princípio 2: dá para usar (teclado, tempo, navegação)? |
| `compreensivel` | Princípio 3: dá para entender (idioma, formulários)?   |
| `robusto`       | Princípio 4: funciona com tecnologias assistivas?      |

Cálculo (Kayk, `src/nota.js`): peso por gravidade (crítico 10, sério 7, moderado 3, leve 1);
soma dos pesos das regras aprovadas ÷ soma dos pesos de todas as regras testadas × 100. Um
princípio sem nenhuma regra testada fica com 100.

## `resumo`

| Campo             | Tipo   | Descrição                                                 |
| ----------------- | ------ | --------------------------------------------------------- |
| `critico`         | number | Quantidade de **ocorrências** com gravidade crítica.      |
| `serio`           | number | Quantidade de ocorrências com gravidade séria.            |
| `moderado`        | number | Quantidade de ocorrências com gravidade moderada.         |
| `leve`            | number | Quantidade de ocorrências com gravidade leve.             |
| `regrasAprovadas` | number | Quantidade de regras (axe + eMAG) em que a página passou. |

Ocorrência = cada elemento com erro. Uma regra violada em 3 imagens conta 3.

## `screenshot`

| Campo     | Tipo   | Descrição                                                                  |
| --------- | ------ | -------------------------------------------------------------------------- |
| `url`     | string | Endereço da imagem PNG (no mock, `/mocks/print-exemplo.png`).              |
| `largura` | number | Largura do print em pixels. Sempre 1366.                                   |
| `altura`  | number | Altura do print em pixels. No máximo 8.000 (páginas maiores são cortadas). |

---

## `problemas[]`

Cada item é **uma regra** que falhou, com a lista de elementos onde ela falhou. A lista vem
ordenada por gravidade (crítico primeiro). Os textos em português vêm de
[`conteudo/regras.json`](../conteudo/regras.json); o backend junta esses textos ao resultado do
motor.

| Campo          | Tipo           | Descrição                                                                                                                                                                   |
| -------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | string         | Id do problema dentro desta análise: `"p1"`, `"p2"`...                                                                                                                      |
| `regra`        | string         | Id da regra. Da axe-core (ex.: `"image-alt"`) ou do eMAG, sempre com prefixo `emag-` (ex.: `"emag-teclado"`). É a chave em `conteudo/regras.json`.                          |
| `fonte`        | string         | `"axe"` ou `"emag"`.                                                                                                                                                        |
| `principio`    | string         | `"perceptivel"`, `"operavel"`, `"compreensivel"` ou `"robusto"`.                                                                                                            |
| `nivel`        | string \| null | Nível da WCAG: `"A"` ou `"AA"`. `null` para regras do eMAG sem critério WCAG equivalente.                                                                                   |
| `gravidade`    | string         | `"critico"`, `"serio"`, `"moderado"` ou `"leve"`.                                                                                                                           |
| `titulo`       | string         | Título curto em português (ex.: "Imagem sem descrição").                                                                                                                    |
| `explicacao`   | string         | O que está errado e por que atrapalha, sem jargão.                                                                                                                          |
| `quemAfeta`    | string[]       | Quem é afetado (ex.: `["Pessoas cegas", "Pessoas com baixa visão"]`).                                                                                                       |
| `comoCorrigir` | string         | Como corrigir, em português.                                                                                                                                                |
| `referencias`  | objeto         | `{ "wcag": string[], "emag": string[] }`. Ex.: `"1.1.1 Conteúdo Não Textual (A)"`, `"3.6 Fornecer alternativa em texto para as imagens do sítio"`. Listas podem vir vazias. |
| `ocorrencias`  | lista          | Elementos onde a regra falhou. Ver abaixo. Sempre tem pelo menos 1 item.                                                                                                    |

Se uma regra ainda não tiver texto em `conteudo/regras.json`, o `titulo` vem com o texto em
inglês da axe-core e os outros textos vêm vazios (`""` e `[]`).

### Gravidade

| Valor        | Peso na nota | Origem na axe-core |
| ------------ | ------------ | ------------------ |
| `"critico"`  | 10           | `critical`         |
| `"serio"`    | 7            | `serious`          |
| `"moderado"` | 3            | `moderate`         |
| `"leve"`     | 1            | `minor`            |

### `ocorrencias[]`

| Campo     | Tipo           | Descrição                                                                             |
| --------- | -------------- | ------------------------------------------------------------------------------------- |
| `id`      | string         | Id da ocorrência: `"p1-o1"`, `"p1-o2"`... Usado em `POST /api/analises/:id/correcao`. |
| `seletor` | string         | Seletor CSS que encontra o elemento na página (ex.: `"#cpf"`).                        |
| `html`    | string         | Trecho do HTML do elemento (até ~300 caracteres).                                     |
| `caixa`   | objeto \| null | Posição do elemento no print. `null` quando o problema é da página inteira.           |

### `caixa`

Posição em **pixels do print**, com origem no **canto superior esquerdo** da imagem.

| Campo     | Tipo   | Descrição                                |
| --------- | ------ | ---------------------------------------- |
| `x`       | number | Distância da borda esquerda até a caixa. |
| `y`       | number | Distância do topo até a caixa.           |
| `largura` | number | Largura da caixa.                        |
| `altura`  | number | Altura da caixa.                         |

Para desenhar a caixa sobre o print mostrado num tamanho diferente, multiplique tudo pela escala:
`escala = larguraDaImagemNaTela / screenshot.largura`.

A `caixa` vem `null` quando não há o que desenhar no print:

- o problema não está num elemento específico, como a falta do atributo `lang` (seletor `"html"`)
  ou do link "Ir para o conteúdo";
- o elemento não aparece na tela (escondido, com 1 px ou totalmente fora da página, como um link
  "Ir para o conteúdo" que só aparece ao receber o foco);
- o elemento está dentro de um iframe ou de um shadow DOM (o seletor tem `" >>> "`).

O mapa visual mostra esses problemas numa lista à parte ("Problemas da página inteira"). Já os
elementos que ficam além dos 8.000 px do print vêm com caixa, mas com `y` maior que
`screenshot.altura`: não desenhe essas caixas.

---

## `leitorDeTela[]`

O que um leitor de tela anuncia, na ordem de leitura.

| Campo      | Tipo           | Descrição                                                                                                                                                                   |
| ---------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ordem`    | number         | Posição na ordem de leitura, começando em 1.                                                                                                                                |
| `papel`    | string         | Papel em português: `"link"`, `"botão"`, `"imagem"`, `"campo de texto"`, `"texto"`, `"título nível 2"`, `"navegação"`, `"cabeçalho"`, `"conteúdo principal"`, `"rodapé"`... |
| `nome`     | string         | O que o leitor anuncia junto com o papel. `""` quando o elemento não tem nome.                                                                                              |
| `problema` | string \| null | Frase curta em português quando este item tem problema (ex.: "Imagem sem descrição: o leitor não tem o que anunciar."). `null` quando está tudo certo.                      |

Exemplo de como o simulador pode montar a fala: `"Botão, Enviar"`, ou `"Imagem, sem descrição"`
quando `nome` é `""`.

## `ordemTeclado[]`

A ordem em que o foco passa pelos elementos ao apertar Tab. No fim da lista vêm os elementos
clicáveis que o teclado **não** alcança.

| Campo        | Tipo           | Descrição                                                                                    |
| ------------ | -------------- | -------------------------------------------------------------------------------------------- |
| `ordem`      | number \| null | Posição na sequência do Tab, começando em 1. `null` quando o teclado não alcança o elemento. |
| `seletor`    | string         | Seletor CSS do elemento.                                                                     |
| `caixa`      | objeto \| null | Posição no print, no mesmo formato de [`caixa`](#caixa).                                     |
| `alcancavel` | boolean        | `true` se o Tab chega no elemento, `false` se não chega.                                     |

---

## Outras respostas da API

### `POST /api/analises`

Corpo: `{ "url": "https://..." }` **ou** `{ "html": "<html>..." }` (até 2 MB). A `url` pode vir
sem `https://` (ex.: `"www.pi.gov.br"`): o servidor completa.

- `202` → `{ "id": "..." }`. A análise começa com status `"processando"` e roda em segundo plano.
- `400` → `{ "erro": "Envie o endereço do site (url) ou o código HTML (html) para analisar." }`,
  endereço inválido ou endereço de rede interna (bloqueado no site publicado).

Para enviar um **arquivo** `.html`, leia o arquivo no navegador com `lerArquivoHtml()` de
`public/js/api.js` e mande o texto como `{ "html": "..." }`.

Quando a análise termina com `status: "erro"`, a `mensagem` explica o motivo em português.
Exemplos: endereço não encontrado, site fora do ar, mais de 30 segundos para responder, página
com erro 404/403/500, análise com mais de 2 minutos.

### `GET /api/analises/:id`

- `200` → a análise no formato descrito acima.
- `404` → `{ "erro": "Análise não encontrada. Confira o endereço da página." }`
- O id `"mock"` sempre devolve `public/mocks/analise.json`, mesmo com `USAR_MOCK=false`.

### `POST /api/analises/:id/correcao`

Corpo: `{ "problemaId": "p1", "ocorrenciaId": "p1-o1" }`

```json
{
  "codigoAntes": "<img src=\"/img/brasao.svg\">",
  "codigoDepois": "<img src=\"/img/brasao.svg\" alt=\"Brasão da Prefeitura\">",
  "explicacao": "Frase curta explicando o que mudou."
}
```

- `codigoAntes` é o trecho do HTML da ocorrência (o mesmo de `ocorrencias[].html`).
- Leva de 1 a 15 segundos (a IA responde na hora). Pedir de novo a mesma ocorrência devolve a
  resposta guardada, na hora e sem gastar a cota da IA.
- **Mostre `codigoAntes` e `codigoDepois` como texto** (`textContent`), nunca como HTML
  (`innerHTML`): o código vem do site analisado e da IA, e pode ter scripts.
- `400` → faltou `problemaId` ou `ocorrenciaId`.
- `404` → análise ou problema não encontrado.
- `409` → a análise ainda não terminou.
- `503` → as duas IAs (Gemini e Groq) estão indisponíveis; a mensagem pede para tentar depois.

### `GET /api/analises/:id/pdf`

Baixa o relatório em PDF. O servidor abre `public/relatorio.html?id=...` (página da Clara) no
Chromium e imprime: **o visual do PDF é o da página**, com o CSS de impressão (`@media print`,
`@page`). Use `enderecoDoPdf(id)` de `public/js/api.js` num link com `download`.

- `200` → o arquivo PDF (`relatorio-acessibilidade-<site>-<data>.pdf`). Leva alguns segundos.
- `404` → análise não encontrada. `409` → a análise ainda não terminou.

**Combinado com a página do relatório:** quando terminar de montar (dados carregados, imagens
na tela), a página marca `<body data-pronto="true">`; se der erro, `data-pronto="erro"`. O
PDF espera esse sinal por até 10 segundos. Sem o sinal, imprime do jeito que estiver.

### `GET /api/observatorio`

Exemplo: [`public/mocks/observatorio.json`](../public/mocks/observatorio.json) (órgãos fictícios).

```jsonc
{
  "aviso": "Dados FICTÍCIOS de exemplo...", // só no mock
  "atualizadoEm": "2026-12-01T09:00:00.000Z",
  "tipos": { "prefeitura": "Prefeitura", "legislativo": "Poder Legislativo" /* ... */ },
  "sites": [
    {
      "posicao": 1,
      "id": "instituto-exemplo",
      "nome": "Instituto Federal Exemplo (exemplo)",
      "tipo": "educacao", // chave de "tipos"
      "url": "https://instituto-exemplo.example/",
      "nota": 88,
      "notaAnterior": 85, // null se for a primeira análise
      "ultimaAnalise": "2026-12-01T09:00:00.000Z",
      "ultimaAnaliseId": "cmx...", // id para abrir /analise.html?id=... (null no mock)
      "resumo": { "critico": 0, "serio": 0, "moderado": 2, "leve": 3 },
    },
  ],
}
```

- A lista de sites fica em [`conteudo/observatorio.json`](../conteudo/observatorio.json). As
  notas vêm da última análise concluída de cada site (`npm run atualizar-observatorio`).
- Ordem: maior nota primeiro. Sites que ainda não têm análise concluída (ex.: estavam fora do
  ar) vêm **no fim**, com `posicao`, `nota`, `ultimaAnalise`, `ultimaAnaliseId` e `resumo`
  iguais a `null`.
- `tipos` traz só os tipos que têm sites na lista.

### `GET /api/observatorio/:id`

Um site do observatório com o histórico de notas, para o gráfico da página do site. `:id` é o
`id` do ranking (ex.: `"prefeitura-teresina"`).

```json
{
  "id": "prefeitura-teresina",
  "nome": "Prefeitura de Teresina",
  "tipo": "prefeitura",
  "tipoNome": "Prefeitura",
  "url": "https://www.teresina.pi.gov.br/",
  "historico": [{ "analiseId": "cmx...", "data": "2026-12-08T21:24:31.498Z", "nota": 73 }]
}
```

- `historico` vem da análise mais antiga para a mais nova (só as concluídas).
- `404` → o site não faz parte do observatório (ou `USAR_MOCK=true`).

### `POST /api/observatorio/atualizar`

Reanalisa todos os sites da lista em segundo plano (alguns minutos). Protegida: precisa do
cabeçalho `Authorization: Bearer <OBSERVATORIO_TOKEN>`. Feita para um agendador do deploy
chamar (ex.: uma vez por semana). No computador, use `npm run atualizar-observatorio`.

- `202` → `{ "mensagem": "Atualização iniciada: 21 sites na fila." }`
- `401` → token errado. `409` → já está atualizando. `503` → `OBSERVATORIO_TOKEN` não configurado.

### Erros

Toda resposta de erro da API tem o formato `{ "erro": "mensagem em português" }`, pronta para
mostrar ao usuário.

| Status | Quando                                                           |
| ------ | ---------------------------------------------------------------- |
| `400`  | Dados inválidos (falta url/html, URL malformada, JSON inválido). |
| `404`  | Rota da API não existe, ou análise não encontrada.               |
| `413`  | Corpo maior que 2 MB.                                            |
| `501`  | Rota ainda não implementada.                                     |
| `500`  | Erro inesperado no servidor.                                     |
