// Responsável: Clara (feito pelo André, combinado com ela)
// Aba "Resumo" da tela de resultado: site analisado, nota geral, notas dos 4 princípios,
// problemas por gravidade e os problemas mais graves.
// Formato dos dados: docs/contrato-analise.md · Estilos: css/resultado.css

const PRINCIPIOS = [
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

const GRAVIDADES = [
  { chave: 'critico', singular: 'Crítico', plural: 'Críticos' },
  { chave: 'serio', singular: 'Sério', plural: 'Sérios' },
  { chave: 'moderado', singular: 'Moderado', plural: 'Moderados' },
  { chave: 'leve', singular: 'Leve', plural: 'Leves' },
];

/** Faixas da nota geral. A primeira em que a nota couber é a usada. */
const CLASSIFICACOES = [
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

/** Quantos problemas mostrar em "Problemas mais graves". */
const QUANTOS_DESTAQUES = 3;

// ---------------------------------------------------------------------------
// Ajudantes
// ---------------------------------------------------------------------------

/** Cria um elemento com classe e texto. Todo texto vai por textContent (nunca innerHTML). */
function criar(tag, { classe, texto, atributos } = {}) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  for (const [nome, valor] of Object.entries(atributos ?? {})) el.setAttribute(nome, valor);
  return el;
}

/** Seção com título h2 (id próprio para o aria-labelledby). */
function secao(id, titulo, classe = 'cartao') {
  const el = criar('section', { classe, atributos: { 'aria-labelledby': id } });
  el.append(criar('h2', { classe: 'cartao__titulo', texto: titulo, atributos: { id } }));
  return el;
}

const plural = (n, singular, varios) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? singular : varios}`;

export function classificar(nota) {
  return CLASSIFICACOES.find((c) => nota >= c.minimo);
}

// ---------------------------------------------------------------------------
// Blocos
// ---------------------------------------------------------------------------

/** Faixa "Site analisado: ... · data · tempo". */
function blocoSite(analise) {
  const faixa = criar('div', { classe: 'faixa resumo__site' });

  const onde = criar('p');
  onde.append(
    criar('strong', { texto: analise.origem === 'url' ? 'Site analisado: ' : 'Analisado: ' }),
  );
  if (analise.origem === 'url' && analise.url) {
    onde.append(
      criar('a', {
        texto: analise.url.replace(/^https?:\/\//, '').replace(/\/$/, ''),
        atributos: { href: analise.url, target: '_blank', rel: 'noopener noreferrer' },
      }),
      criar('span', { classe: 'visualmente-oculto', texto: ' (abre em nova aba)' }),
    );
  } else {
    onde.append('código HTML enviado');
  }

  const data = new Date(analise.criadaEm).toLocaleString('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  const detalhes = [data];
  if (analise.duracaoMs) {
    const segundos = (analise.duracaoMs / 1000).toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    });
    detalhes.push(`análise feita em ${segundos} s`);
  }

  faixa.append(onde, criar('p', { classe: 'resumo__quando', texto: detalhes.join(' · ') }));
  return faixa;
}

/** Nota geral no anel, com a classificação e a explicação. */
function blocoNota(analise) {
  const nota = analise.nota.geral;
  const classificacao = classificar(nota);
  const el = secao('resumo-titulo-nota', 'Nota geral');

  const area = criar('div', { classe: 'nota' });
  const anel = criar('div', { classe: 'nota__anel', atributos: { style: `--nota: ${nota}` } });
  const valor = criar('p', { classe: 'nota__valor' });
  valor.append(
    criar('span', { classe: 'nota__numero', texto: String(nota) }),
    criar('span', { classe: 'nota__total', texto: 'de 100' }),
  );
  anel.append(valor);

  const descricao = criar('div', { classe: 'nota__descricao' });
  descricao.append(
    criar('p', { classe: 'nota__classificacao', texto: classificacao.nome }),
    criar('p', { texto: classificacao.texto }),
  );

  area.append(anel, descricao);
  el.append(area, listaPrincipios(analise));
  return el;
}

/** As notas dos 4 princípios da WCAG, em barras (vai dentro do cartão da nota). */
function listaPrincipios(analise) {
  const el = criar('div', { classe: 'resumo__principios' });
  el.append(
    criar('h3', { classe: 'resumo__subtitulo', texto: 'Nota por princípio' }),
    criar('p', {
      classe: 'resumo__ajuda',
      texto: 'A WCAG organiza a acessibilidade em 4 princípios. Cada um tem a sua nota.',
    }),
  );

  const lista = criar('ul', { classe: 'principios', atributos: { role: 'list' } });
  for (const p of PRINCIPIOS) {
    const valor = analise.nota[p.chave];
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
  el.append(lista);
  return el;
}

/** Quantos problemas há em cada gravidade, e em quantas regras. */
function blocoGravidades(analise) {
  const el = secao('resumo-titulo-gravidade', 'Problemas por gravidade');

  const total = GRAVIDADES.reduce((soma, g) => soma + (analise.resumo[g.chave] ?? 0), 0);
  const regras = analise.problemas.length;
  el.append(
    criar('p', {
      classe: 'resumo__ajuda',
      texto:
        total === 0
          ? 'Nenhum problema encontrado nas regras testadas.'
          : `${plural(total, 'problema encontrado', 'problemas encontrados')} em ${plural(regras, 'regra', 'regras')}. Cada elemento com erro conta como um problema.`,
    }),
  );

  const lista = criar('ul', { classe: 'gravidades', atributos: { role: 'list' } });
  for (const g of GRAVIDADES) {
    const quantidade = analise.resumo[g.chave] ?? 0;
    const regrasDaGravidade = analise.problemas.filter((p) => p.gravidade === g.chave).length;
    const item = criar('li', {
      classe: `gravidade gravidade--${g.chave}${quantidade === 0 ? ' gravidade--zero' : ''}`,
    });
    item.append(
      criar('span', { classe: 'gravidade__numero', texto: quantidade.toLocaleString('pt-BR') }),
      criar('span', {
        classe: `selo selo--${g.chave}`,
        texto: quantidade === 1 ? g.singular : g.plural,
      }),
      criar('span', {
        classe: 'gravidade__regras',
        texto: quantidade === 0 ? 'nenhum' : `em ${plural(regrasDaGravidade, 'regra', 'regras')}`,
      }),
    );
    lista.append(item);
  }
  el.append(lista);

  const aprovadas = analise.resumo.regrasAprovadas ?? 0;
  const ok = criar('p', { classe: 'resumo__aprovadas' });
  ok.append(
    criar('span', { classe: 'resumo__marca', texto: '✓', atributos: { 'aria-hidden': 'true' } }),
    ` ${plural(aprovadas, 'regra aprovada', 'regras aprovadas')}: a página passou nessas verificações.`,
  );
  el.append(ok);
  return el;
}

/** Os problemas mais graves, com o botão para a aba Problemas. */
function blocoDestaques(analise, aoVerTodos) {
  if (!analise.problemas.length) return null;
  const el = secao('resumo-titulo-destaques', 'Problemas mais graves');

  const lista = criar('ol', { classe: 'destaques', atributos: { role: 'list' } });
  for (const p of analise.problemas.slice(0, QUANTOS_DESTAQUES)) {
    const g = GRAVIDADES.find((x) => x.chave === p.gravidade);
    const item = criar('li', { classe: 'destaque' });
    const texto = criar('div', { classe: 'destaque__texto' });
    texto.append(
      criar('p', { classe: 'destaque__titulo', texto: p.titulo }),
      criar('p', {
        classe: 'destaque__detalhe',
        texto: `${plural(p.ocorrencias.length, 'ocorrência', 'ocorrências')}${p.quemAfeta?.length ? ` · Afeta: ${p.quemAfeta.join(', ').toLowerCase()}` : ''}`,
      }),
    );
    item.append(
      criar('span', { classe: `selo selo--${p.gravidade}`, texto: g?.singular ?? p.gravidade }),
      texto,
    );
    lista.append(item);
  }
  el.append(lista);

  if (aoVerTodos) {
    const total = analise.problemas.length;
    const acoes = criar('p', { classe: 'acoes' });
    const botao = criar('button', {
      classe: 'botao botao--secundario',
      texto: total === 1 ? 'Ver o problema em detalhes' : `Ver os ${total} problemas`,
      atributos: { type: 'button' },
    });
    botao.addEventListener('click', aoVerTodos);
    acoes.append(botao);
    el.append(acoes);
  }
  return el;
}

// ---------------------------------------------------------------------------

/**
 * Monta a aba Resumo dentro do painel.
 * @param {HTMLElement} painel  O painel da aba (#painel-resumo)
 * @param {object} analise  Análise com status "concluida" (docs/contrato-analise.md)
 * @param {{ aoVerTodos?: () => void }} [opcoes]  aoVerTodos: abre a aba Problemas
 */
export function mostrarResumo(painel, analise, { aoVerTodos } = {}) {
  const conteudo = criar('div', { classe: 'resumo' });
  const grade = criar('div', { classe: 'resumo__grade' });
  grade.append(blocoNota(analise), blocoGravidades(analise));

  conteudo.append(blocoSite(analise), grade);
  const destaques = blocoDestaques(analise, aoVerTodos);
  if (destaques) conteudo.append(destaques);

  painel.replaceChildren(conteudo);
}

/**
 * Mostra no painel que a análise está rodando, com o tempo passando.
 * O tempo fica fora do role="status" para o leitor de tela não anunciar a cada segundo.
 * @param {HTMLElement} painel
 * @returns {() => void}  Função que para o relógio
 */
export function mostrarEspera(painel) {
  const caixa = criar('div', { classe: 'resumo__espera' });
  const barra = criar('div', {
    classe: 'resumo__barra-espera',
    atributos: { 'aria-hidden': 'true' },
  });
  barra.append(criar('span'));
  const relogio = criar('p', { classe: 'resumo__relogio', atributos: { 'aria-hidden': 'true' } });
  caixa.append(
    barra,
    criar('p', {
      texto: 'Estamos abrindo o site e testando cada regra. Costuma levar de 10 a 30 segundos.',
    }),
    relogio,
  );
  painel.replaceChildren(caixa);

  const inicio = Date.now();
  const atualizar = () => {
    relogio.textContent = `${Math.round((Date.now() - inicio) / 1000)} s`;
  };
  atualizar();
  const intervalo = setInterval(atualizar, 1000);
  return () => clearInterval(intervalo);
}
