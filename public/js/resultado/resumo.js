// Responsável: Clara (feito pelo André, combinado com ela)
// Aba "Resumo" da tela de resultado: site analisado, nota geral, notas dos 4 princípios,
// problemas por gravidade e os problemas mais graves.
// Formato dos dados: docs/contrato-analise.md · Estilos: css/resultado.css
import {
  GRAVIDADES,
  classificar,
  criar,
  criarNota,
  criarPrincipios,
  criarSelo,
  dataPorExtenso,
  enderecoCurto,
  plural,
} from './comum.js';

export { classificar };

/** Quantos problemas mostrar em "Problemas mais graves". */
const QUANTOS_DESTAQUES = 3;

/** Seção com título h2 (id próprio para o aria-labelledby). */
function secao(id, titulo, classe = 'cartao') {
  const el = criar('section', { classe, atributos: { 'aria-labelledby': id } });
  el.append(criar('h2', { classe: 'cartao__titulo', texto: titulo, atributos: { id } }));
  return el;
}

/** Faixa com o site analisado, a data e quanto tempo levou (usada também no relatório). */
export function criarFaixaDoSite(analise) {
  return blocoSite(analise);
}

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
        texto: enderecoCurto(analise.url),
        atributos: { href: analise.url, target: '_blank', rel: 'noopener noreferrer' },
      }),
      criar('span', { classe: 'visualmente-oculto', texto: ' (abre em nova aba)' }),
    );
  } else {
    onde.append('código HTML enviado');
  }

  const detalhes = [dataPorExtenso(analise.criadaEm)];
  if (analise.duracaoMs) {
    const segundos = (analise.duracaoMs / 1000).toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    });
    detalhes.push(`análise feita em ${segundos} s`);
  }

  faixa.append(onde, criar('p', { classe: 'resumo__quando', texto: detalhes.join(' · ') }));
  return faixa;
}

/** Nota geral no anel, com a classificação e a explicação, e as notas dos 4 princípios. */
function blocoNota(analise) {
  const el = secao('resumo-titulo-nota', 'Nota geral');

  const principios = criar('div', { classe: 'resumo__principios' });
  principios.append(
    criar('h3', { classe: 'resumo__subtitulo', texto: 'Nota por princípio' }),
    criar('p', {
      classe: 'resumo__ajuda',
      texto: 'A WCAG organiza a acessibilidade em 4 princípios. Cada um tem a sua nota.',
    }),
    criarPrincipios(analise.nota),
  );

  el.append(criarNota(analise.nota.geral), principios);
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
      criarSelo(g.chave, quantidade === 1 ? g.singular : g.plural),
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
function blocoDestaques(analise, aoVerTodos, aoAbrirProblema) {
  if (!analise.problemas.length) return null;
  const el = secao('resumo-titulo-destaques', 'Problemas mais graves');

  const lista = criar('ol', { classe: 'destaques', atributos: { role: 'list' } });
  for (const p of analise.problemas.slice(0, QUANTOS_DESTAQUES)) {
    const item = criar('li', { classe: 'destaque' });
    const texto = criar('div', { classe: 'destaque__texto' });
    // Com aoAbrirProblema, o título vira um botão que abre o problema na aba Problemas.
    const titulo = criar('p', { classe: 'destaque__titulo' });
    if (aoAbrirProblema) {
      const botao = criar('button', {
        classe: 'destaque__link',
        texto: p.titulo,
        atributos: { type: 'button' },
      });
      botao.addEventListener('click', () => aoAbrirProblema(p.id));
      titulo.append(botao);
    } else {
      titulo.textContent = p.titulo;
    }
    texto.append(
      titulo,
      criar('p', {
        classe: 'destaque__detalhe',
        texto: `${plural(p.ocorrencias.length, 'ocorrência', 'ocorrências')}${p.quemAfeta?.length ? ` · Afeta: ${p.quemAfeta.join(', ').toLowerCase()}` : ''}`,
      }),
    );
    item.append(criarSelo(p.gravidade), texto);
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
 * @param {{ aoVerTodos?: () => void, aoAbrirProblema?: (problemaId: string) => void }} [opcoes]
 *   aoVerTodos: abre a aba Problemas; aoAbrirProblema: abre um problema nela
 */
export function mostrarResumo(painel, analise, { aoVerTodos, aoAbrirProblema } = {}) {
  const conteudo = criar('div', { classe: 'resumo' });
  const grade = criar('div', { classe: 'resumo__grade' });
  grade.append(blocoNota(analise), blocoGravidades(analise));

  conteudo.append(blocoSite(analise), grade);
  const destaques = blocoDestaques(analise, aoVerTodos, aoAbrirProblema);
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
