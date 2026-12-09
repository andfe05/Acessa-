// Responsável: Brenda
const GRAVIDADES = { critico: 'Crítico', serio: 'Sério', moderado: 'Moderado', leve: 'Leve' };
const ZOOM_MINIMO = 75;
const ZOOM_MAXIMO = 200;

/** Mantém dados da análise como texto, sem interpretar o HTML da página analisada. */
function criar(tag, { classe, texto, atributos } = {}) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  for (const [nome, valor] of Object.entries(atributos ?? {})) {
    elemento.setAttribute(nome, valor);
  }
  return elemento;
}

/** Converte a parte visível da caixa em porcentagens do print. */
function calcularPosicao(caixa, print) {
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

function configurarZoom(mapa, imagem) {
  const nivel = mapa.querySelector('.mapa__nivel-zoom');
  const reduzir = mapa.querySelector('[data-zoom="-25"]');
  const aumentar = mapa.querySelector('[data-zoom="25"]');
  let zoom = 100;

  for (const botao of [reduzir, aumentar]) {
    botao.addEventListener('click', () => {
      if (botao.getAttribute('aria-disabled') === 'true') return;
      zoom += Number(botao.dataset.zoom);
      imagem.style.setProperty('--mapa-zoom', `${zoom}%`);
      nivel.textContent = `${zoom}%`;
      reduzir.setAttribute('aria-disabled', String(zoom === ZOOM_MINIMO));
      aumentar.setAttribute('aria-disabled', String(zoom === ZOOM_MAXIMO));
    });
  }
}

/** Monta a captura e a lista de ocorrências com os dados já carregados pela análise. */
export function mostrarMapa(painel, analise) {
  const mapa = criar('section', { classe: 'cartao mapa' });
  mapa.setAttribute('aria-labelledby', 'mapa-titulo');
  mapa.innerHTML = `
    <h2 id="mapa-titulo" class="cartao__titulo">Mapa visual</h2>
    <p class="mapa__aviso" role="status" hidden></p>
    <div class="mapa__captura" hidden>
      <p>Selecione uma marca no print para ler os detalhes do problema.</p>
      <div class="mapa__zoom" role="group" aria-label="Zoom do print">
        <button type="button" class="botao botao--secundario botao--pequeno"
          data-zoom="-25" aria-label="Diminuir zoom">−</button>
        <p role="status"><span class="visualmente-oculto">Zoom em </span><span
          class="mapa__nivel-zoom">100%</span></p>
        <button type="button" class="botao botao--secundario botao--pequeno"
          data-zoom="25" aria-label="Aumentar zoom">+</button>
      </div>
      <div class="mapa__viewport" role="region" aria-label="Print da página analisada" tabindex="0">
        <div class="mapa__imagem"></div>
      </div>
    </div>
    <section class="mapa__detalhes" id="mapa-detalhes" aria-labelledby="mapa-detalhes-titulo" hidden>
      <h3 id="mapa-detalhes-titulo" tabindex="-1"></h3>
      <p data-explicacao></p>
      <div data-correcao>
        <h4>Como corrigir</h4>
        <p></p>
      </div>
      <button type="button" class="botao botao--secundario botao--pequeno" data-voltar></button>
    </section>
    <div class="mapa__listas"></div>
  `;

  const aviso = mapa.querySelector('.mapa__aviso');
  const captura = mapa.querySelector('.mapa__captura');
  const imagem = mapa.querySelector('.mapa__imagem');
  const listas = mapa.querySelector('.mapa__listas');
  const detalhes = mapa.querySelector('.mapa__detalhes');
  const titulo = detalhes.querySelector('h3');
  const explicacao = detalhes.querySelector('[data-explicacao]');
  const correcao = detalhes.querySelector('[data-correcao]');
  const instrucao = correcao.querySelector('p');
  const voltar = detalhes.querySelector('[data-voltar]');
  let origem = null;

  function abrirDetalhes(problema, botao, numero) {
    origem?.setAttribute('aria-expanded', 'false');
    origem = botao;
    origem.setAttribute('aria-expanded', 'true');
    titulo.textContent = `${problema.titulo} · ${GRAVIDADES[problema.gravidade]}`;
    explicacao.textContent = problema.explicacao;
    explicacao.hidden = !problema.explicacao;
    instrucao.textContent = problema.comoCorrigir;
    correcao.hidden = !problema.comoCorrigir;
    voltar.textContent = numero ? `Voltar à marca ${numero}` : 'Voltar à ocorrência na lista';
    detalhes.hidden = false;
    titulo.focus();
  }

  function fecharDetalhes() {
    origem.setAttribute('aria-expanded', 'false');
    origem.focus();
    detalhes.hidden = true;
    origem = null;
  }

  voltar.addEventListener('click', fecharDetalhes);
  detalhes.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    evento.stopPropagation();
    fecharDetalhes();
  });

  function ligarDetalhes(botao, problema, numero) {
    botao.setAttribute('aria-controls', detalhes.id);
    botao.setAttribute('aria-expanded', 'false');
    botao.addEventListener('click', () => abrirDetalhes(problema, botao, numero));
  }

  function montarListas(print) {
    const marcados = criar('ul', { atributos: { role: 'list' } });
    const paginaInteira = criar('ul', { atributos: { role: 'list' } });
    const foraDoPrint = criar('ul', { atributos: { role: 'list' } });
    let numero = 0;

    for (const problema of analise.problemas ?? []) {
      for (const ocorrencia of problema.ocorrencias) {
        const posicao = print && ocorrencia.caixa && calcularPosicao(ocorrencia.caixa, print);
        const gravidade = GRAVIDADES[problema.gravidade];
        const atributos = { type: 'button', 'data-ocorrencia-id': ocorrencia.id };
        const item = criar('li');
        const botao = criar('button', { classe: 'mapa__item', atributos });
        let lista = ocorrencia.caixa ? foraDoPrint : paginaInteira;

        if (posicao) {
          numero += 1;
          const caixa = criar('div', { classe: `mapa__caixa mapa__caixa--${problema.gravidade}` });
          Object.assign(caixa.style, posicao);
          const marca = criar('button', {
            classe: 'mapa__marca',
            atributos: {
              ...atributos,
              'aria-label': `Marca ${numero} · ${problema.titulo} · ${gravidade}`,
            },
          });
          marca.append(criar('span', { classe: 'mapa__numero', texto: String(numero) }));
          caixa.append(marca);
          imagem.append(caixa);
          ligarDetalhes(marca, problema, numero);

          botao.append(criar('span', { classe: 'mapa__numero', texto: String(numero) }));
          botao.addEventListener('click', () => {
            marca.focus({ preventScroll: true });
            marca.scrollIntoView({ block: 'center', inline: 'nearest' });
          });
          lista = marcados;
        } else {
          ligarDetalhes(botao, problema);
        }

        botao.append(
          criar('span', { classe: 'mapa__item-titulo', texto: problema.titulo }),
          criar('span', { classe: `selo selo--${problema.gravidade}`, texto: gravidade }),
        );
        if (posicao) {
          botao.append(criar('span', { classe: 'visualmente-oculto', texto: 'Mostrar no print' }));
        }
        item.append(botao);
        lista.append(item);
      }
    }

    listas.replaceChildren();
    for (const [nome, lista] of [
      ['Problemas marcados no print', marcados],
      ['Problemas da página inteira', paginaInteira],
      [print ? 'Problemas fora do print' : 'Problemas sem marca no print', foraDoPrint],
    ]) {
      if (lista.childElementCount) listas.append(criar('h3', { texto: nome }), lista);
    }
    if (!listas.childElementCount) {
      listas.append(criar('p', { texto: 'Nenhum problema encontrado nas regras testadas.' }));
    }
  }

  function mostrarAviso(mensagem) {
    captura.hidden = true;
    aviso.hidden = false;
    aviso.textContent = mensagem;
  }

  const print = analise.screenshot;
  if (print?.url && print.largura > 0 && print.altura > 0) {
    const foto = criar('img', {
      atributos: {
        alt: 'Captura de tela da página analisada',
        width: print.largura,
        height: print.altura,
        loading: 'lazy',
      },
    });
    foto.addEventListener('error', () => {
      const restaurarFoco = mapa.contains(document.activeElement);
      if (origem) fecharDetalhes();
      mostrarAviso('O print não carregou. Você pode consultar os problemas na lista.');
      imagem.replaceChildren();
      montarListas(null);
      if (restaurarFoco) {
        aviso.tabIndex = -1;
        aviso.focus();
      }
    });
    foto.src = print.url;
    imagem.append(foto);
    configurarZoom(mapa, imagem);
    montarListas(print);
    captura.hidden = false;
  } else {
    mostrarAviso('O print da página está indisponível. Consulte os problemas na lista.');
    montarListas(null);
  }

  painel.replaceChildren(mapa);
}
