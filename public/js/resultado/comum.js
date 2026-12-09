// Responsável: Clara (feito pelo André, combinado com ela)
// Peças comuns da tela de resultado e do relatório: nomes das gravidades e dos princípios,
// classificação da nota, componente de nota (anel) e ajudantes de texto.
//
// Para reaproveitar em outras telas (ex.: observatório e comparação, do Isaac):
//   import { criarNota, criarSelo, classificar } from '/js/resultado/comum.js';
//   area.append(criarNota(76));                 // anel com a nota, classificação e frase
//   area.append(criarSelo('critico', '3 Críticos'));
// Estilos: .nota e .selo em css/componentes.css (Alice).

export const GRAVIDADES = [
  { chave: 'critico', singular: 'Crítico', plural: 'Críticos' },
  { chave: 'serio', singular: 'Sério', plural: 'Sérios' },
  { chave: 'moderado', singular: 'Moderado', plural: 'Moderados' },
  { chave: 'leve', singular: 'Leve', plural: 'Leves' },
];

export const PRINCIPIOS = [
  { chave: 'perceptivel', nome: 'Perceptível', pergunta: 'Dá para ver e ouvir o conteúdo?' },
  { chave: 'operavel', nome: 'Operável', pergunta: 'Dá para usar com o teclado e sem pressa?' },
  {
    chave: 'compreensivel',
    nome: 'Compreensível',
    pergunta: 'Dá para entender os textos e os formulários?',
  },
  {
    chave: 'robusto',
    nome: 'Robusto',
    pergunta: 'Funciona com leitores de tela e outras tecnologias?',
  },
];

/** Faixas da nota geral. A primeira em que a nota couber é a usada. */
export const CLASSIFICACOES = [
  {
    minimo: 90,
    nome: 'Excelente',
    texto:
      'O site atende a quase todos os critérios testados. Vale corrigir os detalhes que faltam.',
  },
  {
    minimo: 75,
    nome: 'Bom',
    texto:
      'O site atende à maior parte dos critérios, mas ainda tem barreiras para algumas pessoas.',
  },
  {
    minimo: 50,
    nome: 'Precisa melhorar',
    texto: 'Há problemas que dificultam o uso por pessoas com deficiência. Comece pelos críticos.',
  },
  {
    minimo: 0,
    nome: 'Ruim',
    texto: 'Muitas pessoas com deficiência terão dificuldade ou não conseguirão usar o site.',
  },
];

/** Classificação da nota (0 a 100): { nome, texto }. */
export function classificar(nota) {
  return CLASSIFICACOES.find((c) => nota >= c.minimo);
}

export const nomeDaGravidade = (chave) =>
  GRAVIDADES.find((g) => g.chave === chave)?.singular ?? chave;

export const nomeDoPrincipio = (chave) => PRINCIPIOS.find((p) => p.chave === chave)?.nome ?? chave;

/** Cria um elemento com classe e texto. Todo texto vai por textContent (nunca innerHTML). */
export function criar(tag, { classe, texto, atributos } = {}) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  for (const [nome, valor] of Object.entries(atributos ?? {})) el.setAttribute(nome, valor);
  return el;
}

/** "1 problema" / "3 problemas" (com o número formatado em português). */
export const plural = (n, singular, varios) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? singular : varios}`;

/** Endereço sem "https://" e sem a barra do fim, para mostrar. */
export const enderecoCurto = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Data e hora por extenso: "8 de dezembro de 2026 às 18:31". */
export const dataPorExtenso = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' });

/** Selo de gravidade (o texto sempre escrito: a cor nunca é a única informação). */
export function criarSelo(gravidade, texto = nomeDaGravidade(gravidade)) {
  return criar('span', { classe: `selo selo--${gravidade}`, texto });
}

/**
 * Componente de nota: anel com o número, classificação ("Bom") e a frase explicando.
 * @param {number} nota  0 a 100
 * @param {{ comTexto?: boolean }} [opcoes]  comTexto: false mostra só o anel e a classificação
 */
export function criarNota(nota, { comTexto = true } = {}) {
  const classificacao = classificar(nota);
  const area = criar('div', { classe: 'nota' });

  const anel = criar('div', { classe: 'nota__anel', atributos: { style: `--nota: ${nota}` } });
  const valor = criar('p', { classe: 'nota__valor' });
  valor.append(
    criar('span', { classe: 'nota__numero', texto: String(nota) }),
    criar('span', { classe: 'nota__total', texto: 'de 100' }),
  );
  anel.append(valor);

  const descricao = criar('div', { classe: 'nota__descricao' });
  descricao.append(criar('p', { classe: 'nota__classificacao', texto: classificacao.nome }));
  if (comTexto) descricao.append(criar('p', { texto: classificacao.texto }));

  area.append(anel, descricao);
  return area;
}

/** Bloco de código (trecho de HTML), sempre como texto. */
export function criarCodigo(texto, rotulo) {
  const pre = criar('pre', {
    classe: 'codigo',
    atributos: { tabindex: '0', ...(rotulo && { 'aria-label': rotulo }) },
  });
  pre.append(criar('code', { texto }));
  return pre;
}

/** Barras das notas dos 4 princípios. */
export function criarPrincipios(nota) {
  const lista = criar('ul', { classe: 'principios', atributos: { role: 'list' } });
  for (const p of PRINCIPIOS) {
    const valor = nota[p.chave];
    const item = criar('li', { classe: 'principio' });

    const cabecalho = criar('div', { classe: 'principio__cabecalho' });
    cabecalho.append(
      criar('span', { classe: 'principio__nome', texto: p.nome }),
      criar('span', { classe: 'principio__valor', texto: `${valor} de 100` }),
    );

    // A barra é só visual: o número já está escrito ao lado.
    const barra = criar('div', {
      classe: 'principio__barra',
      atributos: { 'aria-hidden': 'true' },
    });
    barra.append(criar('span', { atributos: { style: `--valor: ${valor}%` } }));

    item.append(cabecalho, barra, criar('p', { classe: 'principio__pergunta', texto: p.pergunta }));
    lista.append(item);
  }
  return lista;
}
