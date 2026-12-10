// Responsável: Clara (feito pelo André, combinado com ela)
// Página do relatório (relatorio.html?id=...): capa, resumo, print e todos os problemas,
// pronta para imprimir. O servidor também usa esta página para gerar o PDF.
//
// COMBINADO COM O GERADOR DE PDF (src/pdf.js): quando tudo estiver na tela (dados e
// imagens), a página marca <body data-pronto="true">; se der erro, data-pronto="erro".
import { aguardarAnalise, enderecoDoPdf } from '/js/api.js';
import {
  GRAVIDADES,
  criar,
  criarCodigo,
  criarNota,
  criarPrincipios,
  criarSelo,
  dataPorExtenso,
  enderecoCurto,
  nomeDoPrincipio,
  plural,
} from './comum.js';

/** No relatório, cada problema mostra no máximo estas ocorrências (o resto fica contado). */
const OCORRENCIAS_NO_RELATORIO = 5;

function secao(id, titulo) {
  const el = criar('section', {
    classe: 'relatorio__secao',
    atributos: { 'aria-labelledby': id },
  });
  el.append(criar('h2', { texto: titulo, atributos: { id } }));
  return el;
}

function capa(analise) {
  const el = criar('header', { classe: 'relatorio__capa' });
  const dados = criar('dl', { classe: 'relatorio__dados' });
  const linha = (termo, valor) =>
    dados.append(criar('dt', { texto: termo }), criar('dd', { texto: valor }));
  linha('Site', analise.origem === 'url' ? enderecoCurto(analise.url) : 'Código HTML enviado');
  linha('Data da análise', dataPorExtenso(analise.criadaEm));
  linha('Padrões', 'WCAG 2.1 (níveis A e AA) e eMAG 3.1');

  el.append(
    criar('p', { classe: 'relatorio__marca', texto: 'Acessa+ · Análise de acessibilidade' }),
    dados,
    criarNota(analise.nota.geral),
  );
  return el;
}

function resumo(analise) {
  const el = secao('relatorio-resumo', 'Resumo');

  const tabela = criar('table', { classe: 'relatorio__tabela' });
  tabela.append(criar('caption', { texto: 'Problemas por gravidade' }));
  const cabeca = criar('thead');
  const linhaCabeca = criar('tr');
  for (const texto of ['Gravidade', 'Problemas', 'Regras']) {
    linhaCabeca.append(criar('th', { texto, atributos: { scope: 'col' } }));
  }
  cabeca.append(linhaCabeca);
  const corpo = criar('tbody');
  for (const g of GRAVIDADES) {
    const tr = criar('tr');
    const th = criar('th', { atributos: { scope: 'row' } });
    th.append(criarSelo(g.chave));
    tr.append(
      th,
      criar('td', { texto: String(analise.resumo[g.chave] ?? 0) }),
      criar('td', {
        texto: String(analise.problemas.filter((p) => p.gravidade === g.chave).length),
      }),
    );
    corpo.append(tr);
  }
  tabela.append(cabeca, corpo);

  el.append(
    criar('h3', { texto: 'Nota por princípio' }),
    criarPrincipios(analise.nota),
    tabela,
    criar('p', {
      texto: `${plural(analise.resumo.regrasAprovadas ?? 0, 'regra aprovada', 'regras aprovadas')}: a página passou nessas verificações.`,
    }),
  );
  return el;
}

function print(analise) {
  if (!analise.screenshot?.url) return null;
  const el = secao('relatorio-print', 'Print da página analisada');
  const figura = criar('figure', { classe: 'relatorio__print' });
  const imagem = criar('img', {
    atributos: {
      src: analise.screenshot.url,
      alt: 'Print da parte de cima da página analisada.',
      width: String(analise.screenshot.largura),
      height: String(analise.screenshot.altura),
    },
  });
  figura.append(
    imagem,
    criar('figcaption', {
      texto:
        'Parte de cima da página, em 1366 px de largura. Os problemas marcados no print estão no mapa visual do site.',
    }),
  );
  el.append(figura);
  return el;
}

function problema(p, numero) {
  const el = criar('article', {
    classe: `relatorio__problema relatorio__problema--${p.gravidade}`,
    atributos: { 'aria-labelledby': `relatorio-${p.id}` },
  });

  const cabecalho = criar('div', { classe: 'relatorio__problema-cabecalho' });
  cabecalho.append(
    criar('h3', { texto: `${numero}. ${p.titulo}`, atributos: { id: `relatorio-${p.id}` } }),
    criarSelo(p.gravidade),
  );
  const meta = [
    nomeDoPrincipio(p.principio),
    p.fonte === 'emag' ? 'eMAG' : `WCAG ${p.nivel ?? ''}`.trim(),
    plural(p.ocorrencias.length, 'ocorrência', 'ocorrências'),
  ];
  el.append(cabecalho, criar('p', { classe: 'relatorio__meta', texto: meta.join(' · ') }));

  const campo = (titulo, ...conteudo) => {
    const bloco = criar('div', { classe: 'relatorio__campo' });
    bloco.append(criar('h4', { texto: titulo }), ...conteudo);
    el.append(bloco);
  };
  campo(
    'O que está errado',
    criar('p', {
      texto: p.explicacao || 'Ainda não temos a explicação desta regra em português.',
    }),
  );
  if (p.quemAfeta?.length) campo('Quem é afetado', criar('p', { texto: p.quemAfeta.join(', ') }));
  if (p.comoCorrigir) campo('Como corrigir', criar('p', { texto: p.comoCorrigir }));

  const lista = criar('ol', { classe: 'relatorio__ocorrencias' });
  for (const o of p.ocorrencias.slice(0, OCORRENCIAS_NO_RELATORIO)) {
    const item = criar('li');
    item.append(
      o.seletor === 'html'
        ? criar('p', { texto: 'Problema da página inteira (não está num elemento específico).' })
        : criarCodigo(o.html),
    );
    lista.append(item);
  }
  const restantes = p.ocorrencias.length - OCORRENCIAS_NO_RELATORIO;
  const extra =
    restantes > 0
      ? criar('p', {
          classe: 'relatorio__meta',
          texto: `E mais ${plural(restantes, 'ocorrência', 'ocorrências')} (veja todas no site).`,
        })
      : null;
  campo('Onde aparece', lista, ...(extra ? [extra] : []));

  const { wcag = [], emag = [] } = p.referencias ?? {};
  const refs = [...wcag.map((r) => `WCAG ${r}`), ...emag.map((r) => `eMAG ${r}`)];
  if (refs.length) campo('Referências', criar('p', { texto: refs.join(' · ') }));

  return el;
}

function problemas(analise) {
  const el = secao('relatorio-problemas', 'Problemas encontrados');
  el.classList.add('relatorio__secao--problemas');
  if (!analise.problemas.length) {
    el.append(criar('p', { texto: 'Nenhum problema encontrado nas regras testadas.' }));
    return el;
  }
  el.append(
    criar('p', {
      texto: 'Do mais grave para o mais leve. Cada elemento com erro conta como uma ocorrência.',
    }),
  );
  analise.problemas.forEach((p, i) => el.append(problema(p, i + 1)));
  return el;
}

/** Espera todas as imagens carregarem (ou falharem), para o PDF não sair sem o print. */
function esperarImagens(raiz) {
  return Promise.all([...raiz.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
}

/** Monta a página do relatório dentro do elemento. */
export async function montarRelatorio(raiz, id) {
  const status = document.getElementById('status-relatorio');
  try {
    const analise = await aguardarAnalise(id);

    document.title = `Relatório: ${
      analise.origem === 'url' ? enderecoCurto(analise.url) : 'código HTML'
    } · Acessa+`;
    const pdf = document.getElementById('relatorio-pdf');
    if (pdf) pdf.href = enderecoDoPdf(id);
    const voltar = document.getElementById('relatorio-voltar');
    if (voltar) voltar.href = `/analise.html?id=${encodeURIComponent(id)}`;

    const conteudo = [capa(analise), resumo(analise), print(analise), problemas(analise)];
    raiz.replaceChildren(...conteudo.filter(Boolean));
    raiz.append(
      criar('p', {
        classe: 'relatorio__rodape',
        texto:
          `Relatório gerado pelo Acessa+ a partir da análise de ${dataPorExtenso(analise.criadaEm)}. ` +
          'A análise automática encontra boa parte dos problemas, mas não substitui testes com ' +
          'pessoas com deficiência.',
      }),
    );

    await esperarImagens(raiz);
    status.textContent = 'Relatório pronto.';
    document.body.dataset.pronto = 'true';
  } catch (erro) {
    raiz.replaceChildren(
      criar('p', { classe: 'cartao', texto: erro.message, atributos: { role: 'alert' } }),
    );
    status.textContent = 'Não foi possível montar o relatório.';
    document.body.dataset.pronto = 'erro';
  }
}
