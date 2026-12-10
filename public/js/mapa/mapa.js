// Responsável: Brenda (versão 2 feita pelo André, combinado com ela)
// Aba "Mapa visual": o print da página com uma caixa numerada sobre cada problema, e ao lado
// a lista dos problemas agrupados. Selecionar uma marca (no print ou na lista) destaca a caixa,
// apaga as outras e mostra os detalhes ali mesmo, com o botão "Ver como corrigir".
//
// Como funciona:
//   - as caixas ficam por cima da imagem, em porcentagem do print (acompanham o zoom);
//   - cada caixa é um botão (dá para navegar pelo print com Tab);
//   - os botões de gravidade filtram e servem de legenda das cores;
//   - Esc no print limpa a seleção.
// Estilos: css/mapa.css · Dados: docs/contrato-analise.md (screenshot, problemas[].ocorrencias[].caixa)
import { anunciar } from '/js/acessibilidade.js';
import {
  GRAVIDADES,
  criar,
  criarCodigo,
  criarSelo,
  nomeDaGravidade,
  plural,
} from '/js/resultado/comum.js';
import { posicionarNumeros } from './posicionar.js';

const ZOOM_MINIMO = 50;
const ZOOM_MAXIMO = 200;
const PASSO_ZOOM = 25;
/** Em telas estreitas o print (1366 px) fica pequeno demais: começa com mais zoom. */
const zoomInicial = () => (matchMedia('(max-width: 40rem)').matches ? 150 : 100);

const movimentoReduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Converte a parte visível da caixa em porcentagens do print (null se estiver fora dele). */
function calcularPosicao(caixa, print) {
  if (!caixa) return null;
  const { x, y, largura, altura } = caixa;
  if (![x, y, largura, altura].every(Number.isFinite)) return null;

  const esquerda = Math.max(0, x);
  const topo = Math.max(0, y);
  const direita = Math.min(print.largura, x + largura);
  const base = Math.min(print.altura, y + altura);
  if (direita <= esquerda || base <= topo) return null;

  return {
    left: `${(100 * esquerda) / print.largura}%`,
    top: `${(100 * topo) / print.altura}%`,
    width: `${(100 * (direita - esquerda)) / print.largura}%`,
    height: `${(100 * (base - topo)) / print.altura}%`,
  };
}

/** Texto curto das marcas de um grupo: "marca 4" ou "marcas 1 a 6" ou "marcas 2, 5 e 9". */
function textoDasMarcas(numeros) {
  if (!numeros.length) return 'sem marca na imagem';
  if (numeros.length === 1) return `marca ${numeros[0]}`;
  const seguidos = numeros.every((n, i) => i === 0 || n === numeros[i - 1] + 1);
  if (seguidos) return `marcas ${numeros[0]} a ${numeros.at(-1)}`;
  return `marcas ${numeros.slice(0, -1).join(', ')} e ${numeros.at(-1)}`;
}

/**
 * Monta o mapa visual no painel.
 * @param {HTMLElement} painel  #painel-mapa
 * @param {object} analise  Análise "concluida"
 * @param {{ aoVerComoCorrigir?: (problemaId: string) => void }} [opcoes]
 *   aoVerComoCorrigir: abre o problema na aba Problemas (onde está a correção com IA)
 * @returns {{ selecionar: (ocorrenciaId: string) => boolean }}  Seleciona uma ocorrência
 *   (usado pelo "Ver no mapa" da aba Problemas). Devolve false se ela não tiver marca.
 */
export function mostrarMapa(painel, analise, { aoVerComoCorrigir } = {}) {
  const print =
    analise.screenshot?.url && analise.screenshot.altura > 0 ? analise.screenshot : null;
  const problemas = analise.problemas ?? [];

  const raiz = criar('section', {
    classe: 'mapa',
    atributos: { 'aria-labelledby': 'mapa-titulo' },
  });
  const cabecalho = criar('div', { classe: 'mapa__cabecalho' });
  cabecalho.append(
    criar('h2', { texto: 'Mapa visual', atributos: { id: 'mapa-titulo' } }),
    criar('p', {
      classe: 'mapa__ajuda',
      texto: print
        ? 'Os números localizam os problemas na imagem. As letras indicam a gravidade. Abra uma marca ou um cartão para ver os detalhes.'
        : 'A imagem da página não está disponível. Os problemas estão na lista abaixo.',
    }),
  );
  raiz.append(cabecalho);

  // Avisos para o leitor de tela (seleção, zoom, filtros).
  const avisar = (texto) => anunciar(texto);

  // ---------------------------------------------------------------------------
  // Dados: numera as ocorrências que aparecem no print e agrupa por problema.
  // ---------------------------------------------------------------------------
  let numero = 0;
  const grupos = problemas.map((problema) => {
    const ocorrencias = problema.ocorrencias.map((ocorrencia) => {
      const posicao = print ? calcularPosicao(ocorrencia.caixa, print) : null;
      return { ocorrencia, posicao, numero: posicao ? ++numero : null };
    });
    return { problema, ocorrencias, marcadas: ocorrencias.filter((o) => o.numero) };
  });
  const porOcorrencia = new Map();
  for (const g of grupos)
    for (const o of g.ocorrencias) porOcorrencia.set(o.ocorrencia.id, { grupo: g, item: o });

  const comMarca = grupos.filter((g) => g.marcadas.length);
  const semMarca = grupos.filter((g) => !g.marcadas.length);

  // ---------------------------------------------------------------------------
  // Filtros de gravidade (servem também de legenda das cores das caixas)
  // ---------------------------------------------------------------------------
  const ativas = new Set(GRAVIDADES.map((g) => g.chave));
  const filtros = criar('div', {
    classe: 'mapa__filtros',
    atributos: { role: 'group', 'aria-label': 'Mostrar problemas por gravidade' },
  });
  for (const g of GRAVIDADES) {
    const quantos = grupos
      .filter((x) => x.problema.gravidade === g.chave)
      .reduce((soma, x) => soma + x.marcadas.length, 0);
    if (!grupos.some((x) => x.problema.gravidade === g.chave)) continue;
    const botao = criar('button', {
      classe: `mapa__filtro mapa__filtro--${g.chave}`,
      atributos: { type: 'button', 'aria-pressed': 'true', 'data-gravidade': g.chave },
    });
    botao.append(
      criar('span', {
        classe: 'mapa__amostra',
        texto: g.singular[0],
        atributos: { 'aria-hidden': 'true' },
      }),
      criar('span', { texto: g.plural }),
      criar('span', { classe: 'mapa__filtro-numero', texto: String(quantos) }),
    );
    botao.addEventListener('click', () => {
      const ligar = !ativas.has(g.chave);
      if (ligar) ativas.add(g.chave);
      else ativas.delete(g.chave);
      botao.setAttribute('aria-pressed', String(ligar));
      aplicarFiltros();
      avisar(`${g.plural} ${ligar ? 'aparecem' : 'escondidos'} no mapa.`);
    });
    filtros.append(botao);
  }

  // ---------------------------------------------------------------------------
  // Print com as caixas
  // ---------------------------------------------------------------------------
  const palco = criar('div', { classe: 'mapa__palco' });
  const imagem = criar('div', { classe: 'mapa__imagem' });
  const viewport = criar('div', {
    classe: 'mapa__viewport',
    atributos: {
      role: 'region',
      'aria-label': 'Imagem da página analisada',
      'aria-describedby': 'mapa-rolagem',
      tabindex: '0',
    },
  });
  const dicaRolagem = criar('p', {
    classe: 'mapa__dica-rolagem',
    atributos: { id: 'mapa-rolagem' },
    texto: 'Para rolar a imagem pelo teclado, coloque o foco nela e use as setas.',
  });
  const carregando = criar('p', { classe: 'mapa__carregando', texto: 'Carregando a imagem...' });
  const caixas = new Map(); // ocorrenciaId → elemento da caixa
  const marcas = [];
  let reposicaoAgendada = false;

  function agendarPosicoes() {
    if (reposicaoAgendada) return;
    reposicaoAgendada = true;
    requestAnimationFrame(() => {
      reposicaoAgendada = false;
      if (!imagem.isConnected || !imagem.classList.contains('mapa__imagem--pronta')) return;
      posicionarNumeros(imagem, marcas);
    });
  }

  let zoom = zoomInicial();
  const ferramentas = criar('div', { classe: 'mapa__ferramentas' });
  const zoomGrupo = criar('div', {
    classe: 'mapa__zoom',
    atributos: { role: 'group', 'aria-label': 'Zoom da imagem' },
  });
  const botaoMenos = criar('button', {
    classe: 'mapa__botao-zoom',
    texto: '−',
    atributos: { type: 'button', 'aria-label': 'Diminuir zoom' },
  });
  const nivel = criar('span', { classe: 'mapa__nivel', texto: `${zoom}%` });
  imagem.style.setProperty('--mapa-zoom', `${zoom}%`);
  const botaoMais = criar('button', {
    classe: 'mapa__botao-zoom',
    texto: '+',
    atributos: { type: 'button', 'aria-label': 'Aumentar zoom' },
  });
  const botaoAjustar = criar('button', {
    classe: 'mapa__botao-zoom mapa__botao-zoom--texto',
    texto: 'Ajustar',
    atributos: { type: 'button', 'aria-label': 'Ajustar a imagem à largura (100%)' },
  });
  const mudarZoom = (novo) => {
    zoom = Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, novo));
    imagem.style.setProperty('--mapa-zoom', `${zoom}%`);
    nivel.textContent = `${zoom}%`;
    botaoMenos.disabled = zoom === ZOOM_MINIMO;
    botaoMais.disabled = zoom === ZOOM_MAXIMO;
    avisar(`Zoom em ${zoom}%.`);
    if (selecionada) centralizar(selecionada, false);
  };
  botaoMenos.addEventListener('click', () => mudarZoom(zoom - PASSO_ZOOM));
  botaoMais.addEventListener('click', () => mudarZoom(zoom + PASSO_ZOOM));
  botaoAjustar.addEventListener('click', () => mudarZoom(100));
  zoomGrupo.append(botaoMenos, nivel, botaoMais, botaoAjustar);
  ferramentas.append(filtros, zoomGrupo);

  if (print) {
    const foto = criar('img', {
      atributos: {
        alt: 'Imagem da página analisada com marcas que localizam os problemas.',
        width: String(print.largura),
        height: String(print.altura),
        decoding: 'async',
      },
    });
    foto.addEventListener(
      'load',
      () => {
        carregando.remove();
        imagem.classList.add('mapa__imagem--pronta');
        const observarTamanho = new ResizeObserver(() => {
          if (imagem.isConnected) agendarPosicoes();
          else observarTamanho.disconnect();
        });
        observarTamanho.observe(imagem);
        for (const { numero } of marcas) observarTamanho.observe(numero);
        agendarPosicoes();
      },
      { once: true },
    );
    foto.addEventListener('error', () => {
      carregando.textContent = 'A imagem não carregou. Use a lista de problemas.';
      carregando.classList.add('mapa__carregando--erro');
    });
    foto.src = print.url;
    imagem.append(foto);

    for (const g of comMarca) {
      for (const o of g.marcadas) {
        const gravidade = nomeDaGravidade(g.problema.gravidade);
        const rotulo = `${gravidade[0]} ${o.numero}`;
        const caixa = criar('div', {
          classe: `mapa__caixa mapa__caixa--${g.problema.gravidade}`,
          atributos: { 'data-gravidade': g.problema.gravidade },
        });
        Object.assign(caixa.style, o.posicao);
        const marca = criar('button', {
          classe: 'mapa__marca',
          atributos: {
            type: 'button',
            'data-ocorrencia-id': o.ocorrencia.id,
            'aria-label': `${rotulo}, ${g.problema.titulo}, gravidade ${gravidade.toLowerCase()}`,
          },
        });
        const selo = criar('span', {
          classe: 'mapa__numero',
          texto: rotulo,
          atributos: { 'aria-hidden': 'true' },
        });
        marca.append(selo);
        marca.addEventListener('click', (evento) =>
          selecionar(o.ocorrencia.id, { origem: 'print', peloTeclado: evento.detail === 0 }),
        );
        caixa.append(marca);
        imagem.append(caixa);
        caixas.set(o.ocorrencia.id, caixa);
        marcas.push({ caixa, numero: selo });
      }
    }
    viewport.append(imagem, carregando);
    viewport.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && selecionada) {
        evento.stopPropagation();
        limparSelecao();
        avisar('Seleção limpa.');
      }
    });
    palco.append(ferramentas, dicaRolagem, viewport);
  } else {
    palco.append(ferramentas);
  }

  // ---------------------------------------------------------------------------
  // Lista lateral, agrupada por problema
  // ---------------------------------------------------------------------------
  const lateral = criar('div', { classe: 'mapa__lateral' });
  const cartoes = new Map(); // problemaId → { cartao, detalhes, grupo }

  const montarCartao = (grupo) => {
    const { problema, marcadas } = grupo;
    const idDetalhes = `mapa-detalhes-${cartoes.size + 1}`;
    const cartao = criar('li', {
      classe: `mapa__grupo mapa__grupo--${problema.gravidade}`,
      atributos: { 'data-gravidade': problema.gravidade },
    });
    const topo = criar('button', {
      classe: 'mapa__grupo-topo',
      atributos: { type: 'button', 'aria-expanded': 'false', 'aria-controls': idDetalhes },
    });
    const textos = criar('span', { classe: 'mapa__grupo-textos' });
    textos.append(
      criar('span', { classe: 'mapa__grupo-titulo', texto: problema.titulo }),
      criar('span', {
        classe: 'mapa__grupo-meta',
        texto:
          textoDasMarcas(marcadas.map((o) => o.numero)) +
          (marcadas.length && problema.ocorrencias.length > marcadas.length
            ? ` · +${problema.ocorrencias.length - marcadas.length} sem marca na imagem`
            : ''),
      }),
    );
    topo.append(
      criarSelo(problema.gravidade),
      textos,
      criar('span', { classe: 'mapa__grupo-seta', atributos: { 'aria-hidden': 'true' } }),
    );
    topo.addEventListener('click', () => {
      const aberto = topo.getAttribute('aria-expanded') === 'true';
      if (aberto) {
        fecharGrupo();
      } else if (marcadas.length) {
        const id = grupoSelecionado === problema.id ? selecionada : marcadas[0].ocorrencia.id;
        selecionar(id, { origem: 'lista' });
      } else {
        abrirSemMarca(grupo);
      }
    });

    const detalhes = criar('div', {
      classe: 'mapa__detalhes',
      atributos: {
        id: idDetalhes,
        role: 'region',
        'aria-label': `Detalhes de ${problema.titulo}`,
        tabindex: '-1',
      },
    });
    detalhes.hidden = true;
    detalhes.addEventListener('keydown', (evento) => {
      if (evento.key !== 'Escape') return;
      evento.stopPropagation();
      minimizarDetalhes();
    });
    cartao.append(topo, detalhes);
    cartoes.set(problema.id, { cartao, topo, detalhes, grupo });
    return cartao;
  };

  if (comMarca.length) {
    const lista = criar('ul', { classe: 'mapa__grupos', atributos: { role: 'list' } });
    lista.append(...comMarca.map(montarCartao));
    lateral.append(
      criar('h3', { classe: 'mapa__subtitulo', texto: `Marcados na imagem (${numero})` }),
      lista,
    );
  }
  if (semMarca.length) {
    const lista = criar('ul', { classe: 'mapa__grupos', atributos: { role: 'list' } });
    lista.append(...semMarca.map(montarCartao));
    lateral.append(
      criar('h3', { classe: 'mapa__subtitulo', texto: 'Sem marca na imagem' }),
      criar('p', {
        classe: 'mapa__nota',
        texto: 'Problemas da página inteira ou em elementos que não aparecem na imagem.',
      }),
      lista,
    );
  }
  if (!problemas.length) {
    lateral.append(criar('p', { texto: 'Nenhum problema encontrado nas regras testadas.' }));
  }

  const corpo = criar('div', { classe: `mapa__corpo${print ? '' : ' mapa__corpo--sem-print'}` });
  corpo.append(palco, lateral);
  raiz.append(corpo);
  painel.replaceChildren(raiz);

  // ---------------------------------------------------------------------------
  // Seleção
  // ---------------------------------------------------------------------------
  let selecionada = null; // ocorrenciaId
  let grupoSelecionado = null; // problemaId
  let grupoAberto = null; // problemaId
  let acionadorDetalhes = null;

  function fecharGrupo() {
    if (!grupoAberto) return;
    const atual = cartoes.get(grupoAberto);
    atual.topo.setAttribute('aria-expanded', 'false');
    atual.cartao.classList.remove('mapa__grupo--aberto');
    atual.detalhes.hidden = true;
    atual.detalhes.replaceChildren();
    grupoAberto = null;
    acionadorDetalhes = null;
  }

  function minimizarDetalhes() {
    const acionador = acionadorDetalhes;
    fecharGrupo();
    acionador?.focus();
  }

  function destacar(grupoId, ocorrenciaId = null) {
    if (grupoId === grupoSelecionado && ocorrenciaId === selecionada) return;

    const caixaAnterior = caixas.get(selecionada);
    caixaAnterior?.classList.remove('mapa__caixa--ativa');
    caixaAnterior?.querySelector('.mapa__marca').removeAttribute('aria-current');
    cartoes.get(grupoSelecionado)?.topo.removeAttribute('aria-current');

    grupoSelecionado = grupoId;
    selecionada = ocorrenciaId;
    const caixa = caixas.get(selecionada);
    caixa?.classList.add('mapa__caixa--ativa');
    caixa?.querySelector('.mapa__marca').setAttribute('aria-current', 'true');
    cartoes.get(grupoSelecionado)?.topo.setAttribute('aria-current', 'true');
    imagem.classList.toggle('mapa__imagem--com-selecao', Boolean(caixa));
  }

  function limparSelecao() {
    destacar(null);
    fecharGrupo();
  }

  /** Rola o print até a caixa ficar no meio da área visível. */
  function centralizar(ocorrenciaId, suave = true) {
    const caixa = caixas.get(ocorrenciaId);
    if (!caixa) return;
    viewport.scrollTo({
      // A caixa é medida dentro da imagem; a imagem tem uma folga dentro da área do print.
      top: imagem.offsetTop + caixa.offsetTop - viewport.clientHeight / 2 + caixa.offsetHeight / 2,
      left: imagem.offsetLeft + caixa.offsetLeft - viewport.clientWidth / 2 + caixa.offsetWidth / 2,
      behavior: suave && !movimentoReduzido() ? 'smooth' : 'auto',
    });
  }

  /** Abre os detalhes de um grupo, mostrando a ocorrência escolhida. */
  function preencherDetalhes(grupo, item) {
    const { problema, marcadas } = grupo;
    const { detalhes } = cartoes.get(problema.id);
    const partes = [];

    if (item) {
      const indice = marcadas.indexOf(item);
      const navegacao = criar('div', { classe: 'mapa__navegacao' });
      const anterior = criar('button', {
        classe: 'mapa__seta',
        texto: '‹',
        atributos: { type: 'button', 'aria-label': 'Marca anterior deste problema' },
      });
      const proxima = criar('button', {
        classe: 'mapa__seta',
        texto: '›',
        atributos: { type: 'button', 'aria-label': 'Próxima marca deste problema' },
      });
      anterior.disabled = indice === 0;
      proxima.disabled = indice === marcadas.length - 1;
      anterior.addEventListener('click', () =>
        selecionar(marcadas[indice - 1].ocorrencia.id, { origem: 'seta', foco: 'anterior' }),
      );
      proxima.addEventListener('click', () =>
        selecionar(marcadas[indice + 1].ocorrencia.id, { origem: 'seta', foco: 'proxima' }),
      );
      const contador = criar('p', { classe: 'mapa__contador' });
      contador.append(
        criar('span', {
          classe: 'mapa__numero mapa__numero--grande',
          texto: `${nomeDaGravidade(problema.gravidade)[0]} ${item.numero}`,
          atributos: { 'aria-hidden': 'true' },
        }),
        `Marca ${item.numero} na imagem${marcadas.length > 1 ? ` · ${indice + 1} de ${marcadas.length} deste problema` : ''}`,
      );
      navegacao.append(contador);
      if (marcadas.length > 1) navegacao.append(anterior, proxima);
      partes.push(navegacao);
      const escondidas = problema.ocorrencias.length - marcadas.length;
      if (escondidas > 0) {
        partes.push(
          criar('p', {
            classe: 'mapa__nota',
            texto: `Mais ${plural(escondidas, 'ocorrência', 'ocorrências')} sem marca na imagem. Veja todas na aba Problemas.`,
          }),
        );
      }
    } else {
      partes.push(
        criar('p', {
          classe: 'mapa__nota',
          texto: `${plural(problema.ocorrencias.length, 'ocorrência', 'ocorrências')}, nenhuma visível na imagem.`,
        }),
      );
    }

    partes.push(
      criar('p', {
        classe: 'mapa__explicacao',
        texto:
          problema.explicacao ||
          'Ainda não temos a explicação desta regra em português. Veja a aba Problemas.',
      }),
    );
    const ocorrencia = item?.ocorrencia ?? problema.ocorrencias[0];
    if (ocorrencia?.seletor === 'html') {
      partes.push(
        criar('p', {
          classe: 'mapa__nota',
          texto: 'Problema da página inteira: não está num elemento específico.',
        }),
      );
    } else if (ocorrencia?.html) {
      partes.push(criarCodigo(ocorrencia.html, 'Trecho do código com o problema'));
    }

    const acoes = criar('div', { classe: 'mapa__detalhes-acoes' });
    if (aoVerComoCorrigir) {
      const corrigir = criar('button', {
        classe: 'botao botao--pequeno mapa__corrigir',
        texto: 'Ver como corrigir',
        atributos: { type: 'button' },
      });
      corrigir.addEventListener('click', () => aoVerComoCorrigir(problema.id));
      acoes.append(corrigir);
    }
    if (item) {
      const verImagem = criar('button', {
        classe: 'botao botao--secundario botao--pequeno mapa__ver-imagem',
        atributos: { type: 'button' },
      });
      verImagem.append(
        criar('span', { texto: '↑', atributos: { 'aria-hidden': 'true' } }),
        `Ver marca ${item.numero} na imagem`,
      );
      verImagem.addEventListener('click', () => {
        const marca = caixas.get(item.ocorrencia.id).querySelector('.mapa__marca');
        marca.focus({ preventScroll: true });
        marca.querySelector('.mapa__numero').scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: movimentoReduzido() ? 'instant' : 'smooth',
        });
      });
      acoes.append(verImagem);
    }
    const minimizar = criar('button', {
      classe: 'botao botao--pequeno mapa__minimizar',
      texto: 'Minimizar detalhes',
      atributos: { type: 'button' },
    });
    minimizar.addEventListener('click', minimizarDetalhes);
    acoes.append(minimizar);
    partes.push(acoes);

    detalhes.replaceChildren(...partes);
  }

  function abrirGrupo(grupo) {
    if (grupoAberto === grupo.problema.id) return;
    fecharGrupo();
    const atual = cartoes.get(grupo.problema.id);
    atual.topo.setAttribute('aria-expanded', 'true');
    atual.cartao.classList.add('mapa__grupo--aberto');
    atual.detalhes.hidden = false;
    grupoAberto = grupo.problema.id;
  }

  function abrirSemMarca(grupo) {
    destacar(grupo.problema.id);
    abrirGrupo(grupo);
    acionadorDetalhes = cartoes.get(grupo.problema.id).topo;
    preencherDetalhes(grupo, null);
  }

  /**
   * Seleciona uma ocorrência: destaca a caixa, apaga as outras, rola o print até ela e abre
   * os detalhes no grupo da lista.
   */
  function selecionar(ocorrenciaId, { origem = 'externo', foco, peloTeclado = false } = {}) {
    const achado = porOcorrencia.get(ocorrenciaId);
    if (!achado?.item.numero) return false;
    const { grupo, item } = achado;

    // Se o filtro escondia essa gravidade, mostra de novo.
    if (!ativas.has(grupo.problema.gravidade)) {
      ativas.add(grupo.problema.gravidade);
      filtros
        .querySelector(`[data-gravidade="${grupo.problema.gravidade}"]`)
        ?.setAttribute('aria-pressed', 'true');
      aplicarFiltros();
    }

    const marca = caixas.get(ocorrenciaId).querySelector('.mapa__marca');
    destacar(grupo.problema.id, ocorrenciaId);

    abrirGrupo(grupo);
    preencherDetalhes(grupo, item);
    centralizar(ocorrenciaId);

    const { cartao, detalhes, topo } = cartoes.get(grupo.problema.id);
    if (origem !== 'seta') acionadorDetalhes = origem === 'lista' ? topo : marca;
    if (origem === 'print') {
      if (peloTeclado && !matchMedia('(min-width: 64rem)').matches) {
        // No layout empilhado, os detalhes ficam fora da área do print.
        detalhes.focus({ preventScroll: true });
        detalhes.scrollIntoView({ block: 'start', behavior: 'instant' });
      } else {
        cartao.scrollIntoView({
          block: 'nearest',
          behavior: movimentoReduzido() ? 'auto' : 'smooth',
        });
      }
    }
    if (origem === 'seta') {
      // Mantém o foco na seta usada (ou na outra, se esta ficou desativada).
      const setas = detalhes.querySelectorAll('.mapa__seta');
      const alvo = foco === 'anterior' ? setas[0] : setas[1];
      (alvo && !alvo.disabled ? alvo : [...setas].find((s) => !s.disabled))?.focus();
    }
    if (origem === 'externo') {
      marca.focus({ preventScroll: true });
    }
    avisar(`Marca ${item.numero}: ${grupo.problema.titulo}.`);
    return true;
  }

  function aplicarFiltros() {
    for (const caixa of caixas.values()) caixa.hidden = !ativas.has(caixa.dataset.gravidade);
    for (const { cartao, grupo } of cartoes.values()) {
      cartao.hidden = !ativas.has(grupo.problema.gravidade);
    }
    if (cartoes.get(grupoSelecionado)?.cartao.hidden) limparSelecao();
    agendarPosicoes();
  }

  return { selecionar: (id) => selecionar(id, { origem: 'externo' }) };
}
