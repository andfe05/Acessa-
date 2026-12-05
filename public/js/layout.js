// Responsável: Alice
// Layout compartilhado (docs/telas.pdf): cabeçalho branco com logo e controles de
// acessibilidade, menu lateral, rodapé cinza-claro e VLibras.
// Cada página só precisa ter o link "Ir para o conteúdo" e o <main id="conteudo">.
import { ligarControles } from './acessibilidade.js';

// Ícones (traço na cor do texto, escondidos do leitor de tela).
const icone = (desenho) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${desenho}</svg>`;

const ICONES = {
  inicio: icone('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
  resultado: icone('<path d="M4 20h16"/><path d="M6 20v-5M10 20V9M14 20v-8M18 20V5"/>'),
  simuladores: icone(
    '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  ),
  guia: icone(
    '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
  ),
  observatorio: icone(
    '<path d="m3 12 11-6 2.5 4.5-11 6z"/><path d="m14 6 4-2 2.5 4.5-4 2"/><path d="m10 15-3 6M11.5 14.5 14 21"/>',
  ),
  conta: icone('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  sobre: icone('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
  acessibilidade: icone(
    '<circle cx="12" cy="4.5" r="2"/><path d="M5 8.5c2.5 1 4.5 1.3 7 1.3s4.5-.3 7-1.3M12 10v4.5M12 14.5 9 21M12 14.5l3 6.5"/>',
  ),
  seta: icone('<path d="m6 9 6 6 6-6"/>'),
  contraste: icone(
    '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
  ),
  menu: icone('<path d="M4 6h16M4 12h16M4 18h16"/>'),
};

const MENU = [
  { href: '/', texto: 'Início', icone: 'inicio', paginas: ['/', '/index'] },
  {
    href: '/analise.html',
    texto: 'Resultado da análise',
    icone: 'resultado',
    paginas: ['/analise', '/relatorio'],
  },
  {
    href: '/simuladores.html',
    texto: 'Simuladores',
    icone: 'simuladores',
    paginas: ['/simuladores'],
  },
  {
    href: '/aprenda.html',
    texto: 'Guia de acessibilidade',
    icone: 'guia',
    paginas: ['/aprenda', '/regra'],
  },
  {
    href: '/observatorio.html',
    texto: 'Observatório',
    icone: 'observatorio',
    paginas: ['/observatorio'],
  },
  {
    href: '/painel.html',
    texto: 'Minha conta',
    icone: 'conta',
    paginas: ['/painel', '/entrar', '/cadastro', '/site', '/comparar'],
  },
  { href: '/sobre.html', texto: 'Sobre', icone: 'sobre', paginas: ['/sobre'] },
];

// "/sobre.html" e "/sobre" são a mesma página.
const paginaAtual = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');

const LOGO = (altura) => `
  <img class="logo__normal" src="/img/logo-acessa.svg" alt="Acessa+" height="${altura}">
  <img class="logo__alto-contraste" src="/img/logo-acessa-alto-contraste.svg" alt="Acessa+" height="${altura}">`;

const CABECALHO = `
  <div class="cabecalho__interno">
    <a class="logo" href="/" aria-label="Acessa+, página inicial">${LOGO(48)}</a>
    <div class="cabecalho__acoes">
      <button type="button" class="controle botao-menu" aria-expanded="false" aria-controls="menu">
        ${ICONES.menu}<span>Menu</span>
      </button>
      <div class="acessibilidade">
        <button type="button" class="controle" aria-expanded="false" aria-controls="painel-acessibilidade">
          ${ICONES.acessibilidade}<span class="controle__rotulo">Acessibilidade</span>${ICONES.seta}
        </button>
        <ul class="acessibilidade__painel" id="painel-acessibilidade" hidden>
          <li><a href="#conteudo">Ir para o conteúdo <span class="acessibilidade__atalho">Alt + 1</span></a></li>
          <li><a href="#menu" accesskey="2">Ir para o menu <span class="acessibilidade__atalho">Alt + 2</span></a></li>
          <li><a href="#rodape" accesskey="4">Ir para o rodapé <span class="acessibilidade__atalho">Alt + 4</span></a></li>
          <li><a href="/sobre.html#acessibilidade">Declaração de acessibilidade</a></li>
        </ul>
      </div>
      <button type="button" class="controle" data-acessibilidade="fonte-menos">A−<span class="visualmente-oculto"> (diminuir a fonte)</span></button>
      <button type="button" class="controle" data-acessibilidade="fonte-mais">A+<span class="visualmente-oculto"> (aumentar a fonte)</span></button>
      <button type="button" class="controle" data-acessibilidade="contraste" aria-pressed="false" aria-label="Alto contraste" title="Alto contraste">
        ${ICONES.contraste}
      </button>
    </div>
  </div>
`;

function montarMenu() {
  const itens = MENU.map((item) => {
    const atual = item.paginas.includes(paginaAtual) ? ' aria-current="page"' : '';
    return `<li><a href="${item.href}"${atual}>${ICONES[item.icone]}<span>${item.texto}</span></a></li>`;
  }).join('');
  return `<ul>${itens}</ul>`;
}

const RODAPE = `
  <div class="rodape__interno">
    <p class="rodape__marca">${LOGO(32)}<span>Análise de acessibilidade de sites públicos</span></p>
    <p>IFPI – Campus Floriano</p>
  </div>
`;

/** Abre e fecha um painel por um botão com aria-expanded. Esc fecha e devolve o foco. */
function ligarAbreFecha(botao, painel, { abrir, fechar }) {
  const estaAberto = () => botao.getAttribute('aria-expanded') === 'true';
  const mudar = (aberto, devolverFoco = false) => {
    botao.setAttribute('aria-expanded', String(aberto));
    (aberto ? abrir : fechar)();
    if (!aberto && devolverFoco) botao.focus();
  };
  botao.addEventListener('click', () => mudar(!estaAberto()));
  for (const elemento of [botao, painel]) {
    elemento.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && estaAberto()) {
        evento.stopPropagation();
        mudar(false, true);
      }
    });
  }
  return { mudar, estaAberto };
}

function ligarMenuAcessibilidade(cabecalho) {
  const caixa = cabecalho.querySelector('.acessibilidade');
  const botao = caixa.querySelector('button');
  const painel = caixa.querySelector('.acessibilidade__painel');
  const { mudar, estaAberto } = ligarAbreFecha(botao, painel, {
    abrir: () => (painel.hidden = false),
    fechar: () => (painel.hidden = true),
  });
  // Fecha ao clicar fora, ao sair com o Tab ou ao escolher um link.
  document.addEventListener('click', (evento) => {
    if (estaAberto() && !caixa.contains(evento.target)) mudar(false);
  });
  caixa.addEventListener('focusout', (evento) => {
    if (estaAberto() && evento.relatedTarget && !caixa.contains(evento.relatedTarget)) mudar(false);
  });
  painel.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) mudar(false);
  });
}

function ligarMenuCelular(cabecalho, menu) {
  const botao = cabecalho.querySelector('.botao-menu');
  const { mudar } = ligarAbreFecha(botao, menu, {
    abrir: () => menu.classList.add('menu-lateral--aberto'),
    fechar: () => menu.classList.remove('menu-lateral--aberto'),
  });
  // O atalho "Ir para o menu" abre o menu no celular.
  document.addEventListener('click', (evento) => {
    if (evento.target.closest('a[href="#menu"]') && getComputedStyle(botao).display !== 'none') {
      mudar(true);
    }
  });
}

function montarLayout() {
  const main = document.querySelector('main');
  if (!main) return;

  const cabecalho = document.createElement('header');
  cabecalho.className = 'cabecalho';
  cabecalho.innerHTML = CABECALHO;

  const menu = document.createElement('nav');
  menu.id = 'menu';
  menu.className = 'menu-lateral';
  menu.setAttribute('aria-label', 'Menu principal');
  menu.tabIndex = -1;
  menu.innerHTML = montarMenu();

  const estrutura = document.createElement('div');
  estrutura.className = 'estrutura';
  main.before(cabecalho, estrutura);
  estrutura.append(menu, main);

  const rodape = document.createElement('footer');
  rodape.id = 'rodape';
  rodape.className = 'rodape';
  rodape.tabIndex = -1;
  rodape.innerHTML = RODAPE;
  estrutura.after(rodape);

  // Região onde os avisos para o leitor de tela são escritos (ver anunciar()).
  const avisos = document.createElement('div');
  avisos.id = 'avisos';
  avisos.className = 'visualmente-oculto';
  avisos.setAttribute('aria-live', 'polite');
  document.body.append(avisos);

  ligarControles();
  ligarMenuAcessibilidade(cabecalho);
  ligarMenuCelular(cabecalho, menu);
}

// O VLibras cria o botão dentro de um shadow DOM. Ajustamos a posição para o canto
// inferior direito, como no protótipo.
function posicionarVLibras() {
  const ajustar = () => {
    const raiz = document.getElementById('vlibras-access-wrapper')?.shadowRoot;
    if (!raiz) return false;
    const estilo = document.createElement('style');
    estilo.textContent =
      '#vlibras-access { top: auto !important; bottom: 24px !important; right: 24px !important; }';
    raiz.append(estilo);
    return true;
  };
  if (ajustar()) return;
  const observador = new MutationObserver(() => ajustar() && observador.disconnect());
  observador.observe(document.body, { childList: true });
}

function carregarVLibras() {
  const script = document.createElement('script');
  script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  script.async = true;
  script.onload = () => {
    new window.VLibras.Widget('https://vlibras.gov.br/app');
    posicionarVLibras();
  };
  document.body.append(script);
}

montarLayout();
carregarVLibras();
