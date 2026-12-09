// Responsável: Brenda
const SVG = 'http://www.w3.org/2000/svg';
const PREFIXO_FILTRO = 'simulador-daltonismo';

// Matrizes RGB de Machado, Oliveira e Fernandes (2009), para gravidade 1,0.
// https://doi.org/10.1109/TVCG.2009.113
const MATRIZES = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

/** Tipos do seletor, na ordem em que aparecem. */
export const TIPOS_DALTONISMO = ['protanopia', 'deuteranopia', 'tritanopia', 'acromatopsia'];

function criarFiltros() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const definicoes = document.createElementNS(SVG, 'defs');

  for (const tipo of TIPOS_DALTONISMO) {
    const filtro = document.createElementNS(SVG, 'filter');
    filtro.id = `${PREFIXO_FILTRO}-${tipo}`;
    filtro.setAttribute('color-interpolation-filters', 'linearRGB');
    const conversao = document.createElementNS(SVG, 'feColorMatrix');
    if (tipo === 'acromatopsia') {
      conversao.setAttribute('type', 'saturate');
      conversao.setAttribute('values', '0');
    } else {
      // Cada linha ganha coeficientes de alfa e deslocamento. A última preserva a opacidade.
      const valores = [...MATRIZES[tipo].flatMap((linha) => [...linha, 0, 0]), 0, 0, 0, 1, 0];
      conversao.setAttribute('type', 'matrix');
      conversao.setAttribute('values', valores.join(' '));
    }
    filtro.append(conversao);
    definicoes.append(filtro);
  }

  svg.append(definicoes);
  return svg;
}

/**
 * Monta o seletor de daltonismo e aplica o filtro escolhido à captura da análise.
 *
 * @param {HTMLElement} container
 * @param {{ screenshot: { url: string, largura: number, altura: number } | null }} analise
 *   Resultado da análise (docs/contrato-analise.md).
 */
export function iniciarDaltonismo(container, analise) {
  const simulador = document.createElement('div');
  simulador.className = 'daltonismo';
  simulador.innerHTML = `
    <p class="daltonismo__aviso texto-secundario" role="status"></p>
    <div class="campo daltonismo__controle" hidden>
      <label for="daltonismo-tipo">Tipo de daltonismo</label>
      <select id="daltonismo-tipo" aria-describedby="daltonismo-ajuda">
        <option value="normal">Visão padrão</option>
      </select>
      <p id="daltonismo-ajuda" class="campo__dica">Veja uma aproximação de como as cores da captura são percebidas.</p>
    </div>
    <div class="daltonismo__print" role="region" aria-label="Captura simulada" tabindex="0" hidden>
      <img alt="Captura de tela da página analisada">
    </div>
  `;
  container.replaceChildren(simulador);

  const aviso = simulador.querySelector('.daltonismo__aviso');
  const captura = analise.screenshot;
  if (!captura?.url) {
    aviso.textContent = 'Esta análise não tem um print para simular.';
    return;
  }

  const controle = simulador.querySelector('.daltonismo__controle');
  const tipo = simulador.querySelector('#daltonismo-tipo');
  const quadro = simulador.querySelector('.daltonismo__print');
  const print = quadro.querySelector('img');

  for (const valor of TIPOS_DALTONISMO) {
    tipo.add(new Option(valor[0].toUpperCase() + valor.slice(1), valor));
  }
  simulador.append(criarFiltros());
  tipo.addEventListener('change', () => {
    print.style.filter = tipo.value === 'normal' ? '' : `url(#${PREFIXO_FILTRO}-${tipo.value})`;
  });

  aviso.textContent = 'Carregando o print...';
  print.addEventListener(
    'load',
    () => {
      aviso.textContent = '';
      controle.hidden = false;
      quadro.hidden = false;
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
}
