// Responsável: Brenda

const ZOOM_AJUSTADO = 100;
const ZOOM_MAXIMO = 300;
const PASSO_ZOOM = 25;

/** Configura o zoom relativo à largura da janela da captura. */
export function montarZoom(quadro, superficie, larguraMinimaInicialEmRem = 0) {
  const zoom = document.createElement('div');
  zoom.className = 'simulador__zoom';
  zoom.hidden = true;
  zoom.innerHTML = `
    <div class="simulador__zoom-acoes" role="group" aria-label="Zoom da captura">
      <button type="button" class="botao botao--secundario botao--pequeno"
        data-zoom="-25" aria-label="Diminuir zoom da captura">−</button>
      <p role="status" aria-atomic="true">
        <span class="visualmente-oculto">Zoom em </span>
        <span class="simulador__nivel-zoom">100%</span>
      </p>
      <button type="button" class="botao botao--secundario botao--pequeno"
        data-zoom="25" aria-label="Aumentar zoom da captura">+</button>
      <button type="button" class="botao botao--secundario botao--pequeno"
        data-zoom="ajustar" aria-label="Ajustar à largura da captura">Ajustar à largura</button>
    </div>
    <p id="simulador-dica-rolagem" class="simulador__rolagem campo__dica" hidden></p>
  `;

  const diminuir = zoom.querySelector('[data-zoom="-25"]');
  const aumentar = zoom.querySelector('[data-zoom="25"]');
  const ajustar = zoom.querySelector('[data-zoom="ajustar"]');
  const nivel = zoom.querySelector('.simulador__nivel-zoom');
  const rolagem = zoom.querySelector('.simulador__rolagem');
  let escala = ZOOM_AJUSTADO;
  let zoomEscolhido = false;

  function aplicar(novaEscala) {
    if (novaEscala !== escala) {
      const proporcao = novaEscala / escala;
      const esquerda = quadro.scrollLeft * proporcao;
      const topo = quadro.scrollTop * proporcao;
      escala = novaEscala;
      superficie.style.setProperty('--zoom-print', `${escala}%`);
      nivel.textContent = `${escala}%`;
      quadro.scrollTo(esquerda, topo);
    }
    diminuir.setAttribute('aria-disabled', String(escala === ZOOM_AJUSTADO));
    aumentar.setAttribute('aria-disabled', String(escala === ZOOM_MAXIMO));
    ajustar.setAttribute('aria-disabled', String(escala === ZOOM_AJUSTADO));
  }

  function atualizarRolagem() {
    const horizontal = quadro.scrollWidth > quadro.clientWidth + 1;
    const vertical = quadro.scrollHeight > quadro.clientHeight + 1;
    rolagem.hidden = !(horizontal || vertical);
    if (rolagem.hidden) {
      quadro.removeAttribute('aria-describedby');
      return;
    }

    const direcao =
      horizontal && vertical
        ? 'para os lados e na vertical'
        : horizontal
          ? 'para os lados'
          : 'na vertical';
    rolagem.textContent = `Role a captura ${direcao}. Pelo teclado, coloque o foco na captura e use as setas.`;
    quadro.setAttribute('aria-describedby', rolagem.id);
  }

  function ajustarAoEspaco() {
    if (!zoomEscolhido && larguraMinimaInicialEmRem && quadro.clientWidth) {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const percentual = (100 * larguraMinimaInicialEmRem * rem) / quadro.clientWidth;
      const emPassos = Math.ceil(percentual / PASSO_ZOOM) * PASSO_ZOOM;
      aplicar(Math.min(ZOOM_MAXIMO, Math.max(ZOOM_AJUSTADO, emPassos)));
    }
    atualizarRolagem();
  }

  for (const botao of [diminuir, aumentar, ajustar]) {
    botao.addEventListener('click', () => {
      if (botao.getAttribute('aria-disabled') === 'true') return;
      zoomEscolhido = true;
      const destino = botao === ajustar ? ZOOM_AJUSTADO : escala + Number(botao.dataset.zoom);
      aplicar(destino);
      atualizarRolagem();
    });
  }

  quadro.before(zoom);
  aplicar(ZOOM_AJUSTADO);
  return () => {
    zoom.hidden = false;
    ajustarAoEspaco();
    const observador = new ResizeObserver(() => {
      if (quadro.isConnected) ajustarAoEspaco();
      else observador.disconnect();
    });
    observador.observe(quadro);
    observador.observe(superficie);
  };
}

/** Mantém a escolha do filtro enquanto alterna entre a captura original e a simulada. */
export function criarComparacao(aplicar) {
  const elemento = document.createElement('div');
  elemento.className = 'simulador__comparacao';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'botao botao--secundario botao--pequeno simulador__comparar';
  botao.textContent = 'Comparar com o original';
  botao.setAttribute('aria-pressed', 'false');

  const estado = document.createElement('p');
  estado.className = 'simulador__modo-visual campo__dica';
  estado.setAttribute('role', 'status');
  elemento.append(botao, estado);

  botao.addEventListener('click', () => {
    const original = botao.getAttribute('aria-pressed') !== 'true';
    botao.setAttribute('aria-pressed', String(original));
    aplicar(original);
    estado.textContent = original ? 'Captura original em exibição.' : 'Simulação em exibição.';
  });

  return {
    elemento,
    atualizar(filtroAtivo) {
      elemento.hidden = !filtroAtivo;
      botao.setAttribute('aria-pressed', 'false');
      estado.textContent = '';
      aplicar(false);
    },
  };
}

/** Exibe a captura e, quando fornecidos, os controles que dependem dela. */
export function montarPrint(container, captura, controles, { larguraMinimaInicialEmRem = 0 } = {}) {
  const aviso = document.createElement('p');
  aviso.className = 'simulador__aviso texto-secundario';
  aviso.setAttribute('role', 'status');

  const quadro = document.createElement('div');
  quadro.className = 'simulador__print';
  quadro.setAttribute('role', 'region');
  quadro.setAttribute('aria-label', 'Captura simulada');
  quadro.tabIndex = 0;
  quadro.hidden = true;

  const print = document.createElement('img');
  print.alt = 'Captura de tela da página analisada';
  const superficie = document.createElement('div');
  superficie.className = 'simulador__superficie';
  superficie.append(print);
  quadro.append(superficie);
  container.replaceChildren(aviso, quadro);
  if (controles) {
    controles.hidden = true;
    quadro.before(controles);
  }

  if (!captura?.url) {
    aviso.textContent = 'Esta análise não tem um print para simular.';
    return null;
  }

  const mostrarZoom = montarZoom(quadro, superficie, larguraMinimaInicialEmRem);
  aviso.textContent = 'Carregando o print...';
  print.addEventListener(
    'load',
    () => {
      aviso.textContent = '';
      if (controles) controles.hidden = false;
      quadro.hidden = false;
      mostrarZoom();
    },
    { once: true },
  );
  print.addEventListener(
    'error',
    () => {
      aviso.textContent = 'Não foi possível carregar o print desta análise.';
    },
    { once: true },
  );
  print.width = captura.largura;
  print.height = captura.altura;
  print.src = captura.url;
  return print;
}
