// Responsável: Clara (feito pelo André, combinado com ela)
// Aba "Problemas": lista com filtros por gravidade, princípio e origem (WCAG ou eMAG).
// Cada problema abre e mostra: o que está errado, quem é afetado, como corrigir, onde aparece
// (trecho do código, "Ver no mapa" e "Gerar correção com IA") e as referências.
// Acessível: cada problema é um botão com aria-expanded dentro de um título (padrão sanfona).
import { anunciar } from '/js/acessibilidade.js';
import {
  GRAVIDADES,
  PRINCIPIOS,
  criar,
  criarCodigo,
  criarSelo,
  nomeDoPrincipio,
  plural,
} from './comum.js';
import { criarCorrecao } from './correcao.js';

/** Quantas ocorrências mostrar antes do botão "Mostrar mais". */
const OCORRENCIAS_INICIAIS = 3;

const SETA =
  '<svg class="problema__seta" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** A caixa da ocorrência aparece no print (e por isso no mapa)? */
function apareceNoPrint(ocorrencia, screenshot) {
  const c = ocorrencia.caixa;
  if (!c || !screenshot) return false;
  return c.x < screenshot.largura && c.y < screenshot.altura && c.x + c.largura > 0;
}

/** Título h4 + conteúdo, só se houver conteúdo. */
function bloco(titulo, ...conteudo) {
  const el = criar('div', { classe: 'problema__bloco' });
  el.append(criar('h4', { texto: titulo }), ...conteudo);
  return el;
}

/** Uma ocorrência: trecho do código, onde fica e as ações. */
function criarOcorrencia(analise, problema, ocorrencia, numero, aoVerNoMapa) {
  const item = criar('li', { classe: 'ocorrencia' });
  item.append(criar('p', { classe: 'ocorrencia__titulo', texto: `Ocorrência ${numero}` }));
  // Na página inteira, o trecho seria só a tag <html> (às vezes enorme): não ajuda a corrigir.
  if (ocorrencia.seletor !== 'html') {
    item.append(criarCodigo(ocorrencia.html, `Trecho do código da ocorrência ${numero}`));
  }
  if (ocorrencia.seletor && ocorrencia.seletor !== 'html') {
    const onde = criar('p', { classe: 'ocorrencia__seletor' });
    onde.append('Seletor: ', criar('code', { texto: ocorrencia.seletor }));
    item.append(onde);
  } else if (ocorrencia.seletor === 'html') {
    item.append(
      criar('p', {
        classe: 'ocorrencia__seletor',
        texto: 'Problema da página inteira (não está num elemento específico).',
      }),
    );
  }

  const correcao = criarCorrecao(analise.id, problema, ocorrencia);
  const acoes = criar('div', { classe: 'ocorrencia__acoes' });
  acoes.append(correcao.botao);
  if (aoVerNoMapa && apareceNoPrint(ocorrencia, analise.screenshot)) {
    const botaoMapa = criar('button', {
      classe: 'botao botao--secundario botao--pequeno',
      texto: 'Ver no mapa',
      atributos: { type: 'button' },
    });
    botaoMapa.addEventListener('click', () => aoVerNoMapa(ocorrencia.id));
    acoes.append(botaoMapa);
  }
  item.append(acoes, correcao.area);
  return item;
}

/** O conteúdo de um problema aberto (montado só na primeira vez que abre). */
function criarDetalhes(analise, problema, aoVerNoMapa) {
  const partes = [];

  partes.push(
    bloco(
      'O que está errado',
      criar('p', {
        texto:
          problema.explicacao ||
          'Ainda não temos a explicação desta regra em português. Veja as referências abaixo.',
      }),
    ),
  );

  if (problema.quemAfeta?.length) {
    const lista = criar('ul', { classe: 'problema__afetados' });
    for (const pessoa of problema.quemAfeta) lista.append(criar('li', { texto: pessoa }));
    partes.push(bloco('Quem é afetado', lista));
  }

  if (problema.comoCorrigir) {
    partes.push(bloco('Como corrigir', criar('p', { texto: problema.comoCorrigir })));
  }

  // Onde aparece
  const lista = criar('ol', { classe: 'ocorrencias', atributos: { role: 'list' } });
  problema.ocorrencias.forEach((o, i) => {
    const item = criarOcorrencia(analise, problema, o, i + 1, aoVerNoMapa);
    if (i >= OCORRENCIAS_INICIAIS) item.hidden = true;
    lista.append(item);
  });
  const onde = bloco(
    `Onde aparece (${plural(problema.ocorrencias.length, 'ocorrência', 'ocorrências')})`,
    lista,
  );
  const escondidas = problema.ocorrencias.length - OCORRENCIAS_INICIAIS;
  if (escondidas > 0) {
    const mais = criar('button', {
      classe: 'botao botao--secundario botao--pequeno',
      texto: `Mostrar mais ${plural(escondidas, 'ocorrência', 'ocorrências')}`,
      atributos: { type: 'button' },
    });
    mais.addEventListener('click', () => {
      const primeiraNova = lista.children[OCORRENCIAS_INICIAIS];
      for (const item of lista.children) item.hidden = false;
      mais.remove();
      // Leva o foco para a primeira ocorrência que apareceu, para não se perder.
      const alvo = primeiraNova.querySelector('.ocorrencia__titulo');
      alvo.tabIndex = -1;
      alvo.focus();
    });
    onde.append(mais);
  }
  partes.push(onde);

  // Referências
  const { wcag = [], emag = [] } = problema.referencias ?? {};
  if (wcag.length || emag.length) {
    const refs = criar('dl', { classe: 'problema__referencias' });
    if (wcag.length) {
      refs.append(criar('dt', { texto: 'WCAG 2.1' }));
      for (const r of wcag) refs.append(criar('dd', { texto: r }));
    }
    if (emag.length) {
      refs.append(criar('dt', { texto: 'eMAG 3.1' }));
      for (const r of emag) refs.append(criar('dd', { texto: r }));
    }
    partes.push(bloco('Referências', refs));
  }

  const guia = criar('p', { classe: 'problema__guia' });
  guia.append(
    criar('a', {
      texto: 'Saiba mais sobre esta regra no Guia de acessibilidade',
      atributos: { href: `/regra.html?regra=${encodeURIComponent(problema.regra)}` },
    }),
  );
  partes.push(guia);

  return partes;
}

/** Um problema da lista: título-botão (abre e fecha) e o painel de detalhes. */
function criarProblema(analise, problema, aoVerNoMapa) {
  const item = criar('li', {
    classe: `problema problema--${problema.gravidade}`,
    atributos: {
      'data-gravidade': problema.gravidade,
      'data-principio': problema.principio,
      'data-fonte': problema.fonte,
      'data-problema-id': problema.id,
    },
  });
  const idDetalhes = `problema-${problema.id}-detalhes`;

  const titulo = criar('h3', { classe: 'problema__titulo' });
  const botao = criar('button', {
    classe: 'problema__botao',
    atributos: { type: 'button', 'aria-expanded': 'false', 'aria-controls': idDetalhes },
  });
  const textos = criar('span', { classe: 'problema__textos' });
  const meta = [
    nomeDoPrincipio(problema.principio),
    problema.fonte === 'emag' ? 'eMAG' : `WCAG ${problema.nivel ?? ''}`.trim(),
    plural(problema.ocorrencias.length, 'ocorrência', 'ocorrências'),
  ];
  textos.append(
    criar('span', { classe: 'problema__nome', texto: problema.titulo }),
    criar('span', { classe: 'problema__meta', texto: meta.join(' · ') }),
  );
  botao.append(criarSelo(problema.gravidade), textos);
  botao.insertAdjacentHTML('beforeend', SETA); // ícone fixo do próprio código, não dado da análise
  titulo.append(botao);

  const detalhes = criar('div', {
    classe: 'problema__detalhes',
    atributos: { id: idDetalhes, role: 'region', 'aria-labelledby': `${idDetalhes}-rotulo` },
  });
  botao.id = `${idDetalhes}-rotulo`;
  detalhes.hidden = true;

  let montado = false;
  const alternar = (abrir = botao.getAttribute('aria-expanded') !== 'true') => {
    if (abrir && !montado) {
      detalhes.append(...criarDetalhes(analise, problema, aoVerNoMapa));
      montado = true;
    }
    botao.setAttribute('aria-expanded', String(abrir));
    detalhes.hidden = !abrir;
  };
  botao.addEventListener('click', () => alternar());

  item.append(titulo, detalhes);
  item.abrir = () => alternar(true);
  item.focar = () => botao.focus();
  return item;
}

/** Os filtros: gravidade (caixas de seleção), princípio e origem (listas). */
function criarFiltros(analise) {
  const form = criar('form', {
    classe: 'filtros',
    atributos: { 'aria-label': 'Filtrar problemas' },
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  const contar = (campo, valor) => analise.problemas.filter((p) => p[campo] === valor).length;

  const gravidades = criar('fieldset', { classe: 'filtros__grupo' });
  gravidades.append(criar('legend', { texto: 'Gravidade' }));
  const opcoes = criar('div', { classe: 'filtros__opcoes' });
  for (const g of GRAVIDADES) {
    const n = contar('gravidade', g.chave);
    if (!n) continue;
    const id = `filtro-gravidade-${g.chave}`;
    const opcao = criar('div', { classe: 'filtros__opcao' });
    const caixa = criar('input', {
      atributos: { type: 'checkbox', id, name: 'gravidade', value: g.chave, checked: '' },
    });
    const rotulo = criar('label', { atributos: { for: id } });
    rotulo.append(criarSelo(g.chave), ` ${n}`);
    opcao.append(caixa, rotulo);
    opcoes.append(opcao);
  }
  gravidades.append(opcoes);

  const lista = (id, rotulo, itens) => {
    const campo = criar('div', { classe: 'campo filtros__campo' });
    const select = criar('select', { atributos: { id, name: id } });
    for (const [valor, texto] of itens)
      select.append(criar('option', { texto, atributos: { value: valor } }));
    campo.append(criar('label', { texto: rotulo, atributos: { for: id } }), select);
    return campo;
  };

  const principios = lista('filtro-principio', 'Princípio', [
    ['', 'Todos os princípios'],
    ...PRINCIPIOS.filter((p) => contar('principio', p.chave)).map((p) => [
      p.chave,
      `${p.nome} (${contar('principio', p.chave)})`,
    ]),
  ]);
  const fontes = lista('filtro-fonte', 'Origem da regra', [
    ['', 'WCAG e eMAG'],
    ...[
      ['axe', 'WCAG'],
      ['emag', 'eMAG'],
    ]
      .filter(([f]) => contar('fonte', f))
      .map(([f, nome]) => [f, `${nome} (${contar('fonte', f)})`]),
  ]);

  const limpar = criar('button', {
    classe: 'botao botao--secundario botao--pequeno filtros__limpar',
    texto: 'Limpar filtros',
    atributos: { type: 'reset' },
  });

  form.append(gravidades, principios, fontes, limpar);
  return form;
}

/**
 * Monta a aba Problemas.
 * @param {HTMLElement} painel  #painel-problemas
 * @param {object} analise  Análise "concluida" (docs/contrato-analise.md)
 * @param {{ aoVerNoMapa?: (ocorrenciaId: string) => void }} [opcoes]
 * @returns {{ abrirProblema: (problemaId: string) => void }}
 */
export function mostrarProblemas(painel, analise, { aoVerNoMapa } = {}) {
  const secao = criar('section', {
    classe: 'problemas-aba',
    atributos: { 'aria-labelledby': 'problemas-titulo' },
  });
  secao.append(
    criar('h2', { texto: 'Problemas encontrados', atributos: { id: 'problemas-titulo' } }),
  );

  if (!analise.problemas.length) {
    secao.append(
      criar('p', {
        classe: 'cartao',
        texto: 'Nenhum problema encontrado nas regras testadas. Parabéns!',
      }),
    );
    painel.replaceChildren(secao);
    return { abrirProblema: () => {} };
  }

  secao.append(
    criar('p', {
      classe: 'problemas-aba__ajuda',
      texto:
        'Do mais grave para o mais leve. Abra um problema para ver como corrigir e pedir uma ' +
        'correção à IA.',
    }),
  );

  const filtros = criarFiltros(analise);
  const contagem = criar('p', { classe: 'filtros__contagem', atributos: { role: 'status' } });
  const lista = criar('ol', { classe: 'problemas', atributos: { role: 'list' } });
  const itens = analise.problemas.map((p) => criarProblema(analise, p, aoVerNoMapa));
  lista.append(...itens);
  const vazio = criar('p', {
    classe: 'problemas__vazio',
    texto: 'Nenhum problema com esses filtros. Marque outras opções ou limpe os filtros.',
  });
  vazio.hidden = true;

  const aplicar = () => {
    const marcadas = new Set(
      [...filtros.querySelectorAll('input[name="gravidade"]:checked')].map((c) => c.value),
    );
    const principio = filtros.querySelector('#filtro-principio').value;
    const fonte = filtros.querySelector('#filtro-fonte').value;
    let visiveis = 0;
    for (const item of itens) {
      const mostra =
        marcadas.has(item.dataset.gravidade) &&
        (!principio || item.dataset.principio === principio) &&
        (!fonte || item.dataset.fonte === fonte);
      item.hidden = !mostra;
      if (mostra) visiveis++;
    }
    vazio.hidden = visiveis > 0;
    const total = itens.length;
    if (visiveis === total) {
      contagem.textContent =
        total === 1 ? 'Mostrando 1 problema.' : `Mostrando todos os ${total} problemas.`;
    } else {
      contagem.textContent = `Mostrando ${visiveis} de ${plural(total, 'problema', 'problemas')}.`;
    }
  };
  filtros.addEventListener('change', aplicar);
  filtros.addEventListener('reset', () => setTimeout(aplicar)); // depois de o navegador limpar

  secao.append(filtros, contagem, lista, vazio);
  painel.replaceChildren(secao);
  aplicar();

  return {
    abrirProblema(problemaId) {
      const item = itens.find((i) => i.dataset.problemaId === problemaId);
      if (!item) return;
      if (item.hidden) {
        filtros.reset();
        aplicar();
      }
      item.abrir();
      item.focar();
      item.scrollIntoView({ block: 'start' });
      anunciar(`Problema aberto: ${item.querySelector('.problema__nome').textContent}.`);
    },
  };
}
