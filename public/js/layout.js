// Responsável: Alice
// Coloca a barra de acessibilidade, o cabeçalho, o rodapé e o VLibras em todas as páginas.
// Cada página só precisa ter o link "Ir para o conteúdo" e o <main id="conteudo">.
import { ligarControles } from './acessibilidade.js';

const MENU = [
  { href: '/', texto: 'Analisar', paginas: ['/', '/index', '/analise', '/relatorio'] },
  { href: '/observatorio.html', texto: 'Observatório', paginas: ['/observatorio', '/site'] },
  { href: '/aprenda.html', texto: 'Aprenda', paginas: ['/aprenda', '/regra'] },
  { href: '/sobre.html', texto: 'Sobre', paginas: ['/sobre'] },
  { href: '/entrar.html', texto: 'Entrar', paginas: ['/entrar', '/cadastro', '/painel'] },
];

// "/sobre.html" e "/sobre" são a mesma página.
const paginaAtual = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');

function montarMenu() {
  return MENU.map((item) => {
    const atual = item.paginas.includes(paginaAtual) ? ' aria-current="page"' : '';
    return `<li><a href="${item.href}"${atual}>${item.texto}</a></li>`;
  }).join('');
}

const CABECALHO = `
  <div class="barra-acessibilidade">
    <div class="container">
      <ul aria-label="Atalhos">
        <li><a href="#conteudo">Ir para o conteúdo [1]</a></li>
        <li><a href="#menu" accesskey="2">Ir para o menu [2]</a></li>
        <li><a href="#rodape" accesskey="4">Ir para o rodapé [4]</a></li>
      </ul>
      <ul aria-label="Recursos de acessibilidade">
        <li><a href="/sobre.html#acessibilidade">Acessibilidade</a></li>
        <li>
          <button type="button" data-acessibilidade="contraste" aria-pressed="false">Alto contraste</button>
        </li>
        <li>
          <button type="button" data-acessibilidade="fonte-menos">A−<span class="visualmente-oculto"> (diminuir a fonte)</span></button>
        </li>
        <li>
          <button type="button" data-acessibilidade="fonte-mais">A+<span class="visualmente-oculto"> (aumentar a fonte)</span></button>
        </li>
      </ul>
    </div>
  </div>
  <div class="container cabecalho__principal">
    <a class="logo" href="/" aria-label="Acessa+, página inicial">Acessa<span class="logo__mais">+</span></a>
    <nav id="menu" class="menu" aria-label="Menu principal" tabindex="-1">
      <ul>${montarMenu()}</ul>
    </nav>
  </div>
`;

const RODAPE = `
  <div class="container">
    <p>
      Acessa+ · IFPI Campus Floriano · Análise e Desenvolvimento de Sistemas ·
      <a href="/sobre.html#acessibilidade">Declaração de acessibilidade</a>
    </p>
  </div>
`;

function montarLayout() {
  const main = document.querySelector('main');
  if (!main) return;

  const cabecalho = document.createElement('header');
  cabecalho.className = 'cabecalho';
  cabecalho.innerHTML = CABECALHO;
  main.before(cabecalho);

  const rodape = document.createElement('footer');
  rodape.id = 'rodape';
  rodape.className = 'rodape';
  rodape.tabIndex = -1;
  rodape.innerHTML = RODAPE;
  main.after(rodape);

  // Região onde os avisos para o leitor de tela são escritos (ver anunciar()).
  const avisos = document.createElement('div');
  avisos.id = 'avisos';
  avisos.className = 'visualmente-oculto';
  avisos.setAttribute('aria-live', 'polite');
  document.body.append(avisos);

  ligarControles();
}

function carregarVLibras() {
  const script = document.createElement('script');
  script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  script.async = true;
  script.onload = () => new window.VLibras.Widget('https://vlibras.gov.br/app');
  document.body.append(script);
}

montarLayout();
carregarVLibras();
