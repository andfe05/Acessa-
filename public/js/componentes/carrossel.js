// Responsável: Alice
// Carrossel acessível (padrão "carousel" da WAI-ARIA). Estilo em css/componentes.css.
//
// - Cartões do mesmo tamanho lado a lado; o do meio é o atual e ganha destaque.
// - Setas nas laterais dos cartões, bolinhas para escolher o cartão, setas do teclado
//   (e Home/End) e arrastar com o dedo no celular.
// - Não troca sozinho. O movimento some com prefers-reduced-motion (no CSS).
// - A cada troca, o leitor de tela anuncia o cartão atual por uma região aria-live.
// - Sem JavaScript, os cartões aparecem todos em grade e as setas ficam escondidas.
//
// <section class="carrossel" data-carrossel data-rotulo-ponto="Ir para a pessoa"
//          role="region" aria-roledescription="carrossel" aria-label="Equipe">
//   <div class="carrossel__corpo">
//     <button type="button" class="carrossel__seta" data-carrossel-anterior
//             aria-label="Pessoa anterior" hidden>‹</button>
//     <div class="carrossel__palco">
//       <div class="carrossel__trilho">
//         <div class="carrossel__slide" role="group" aria-roledescription="slide"
//              aria-label="1 de 9" data-anuncio="Alice, Front-end">...</div>
//         ...
//       </div>
//     </div>
//     <button type="button" class="carrossel__seta" data-carrossel-proximo
//             aria-label="Próxima pessoa" hidden>›</button>
//   </div>
// </section>

/** Liga todos os carrosséis (elementos com data-carrossel) dentro da raiz. */
export function iniciarCarrosseis(raiz = document) {
  for (const carrossel of raiz.querySelectorAll('[data-carrossel]:not([data-carrossel-pronto])')) {
    iniciarCarrossel(carrossel);
  }
}

function iniciarCarrossel(carrossel) {
  carrossel.dataset.carrosselPronto = '';
  const palco = carrossel.querySelector('.carrossel__palco');
  const slides = [...carrossel.querySelectorAll('.carrossel__slide')];
  const total = slides.length;
  const anterior = carrossel.querySelector('[data-carrossel-anterior]');
  const proximo = carrossel.querySelector('[data-carrossel-proximo]');
  if (!palco || !anterior || !proximo || total < 2) return;

  // As setas começam escondidas (hidden) para não aparecerem sem JavaScript.
  anterior.hidden = false;
  proximo.hidden = false;

  // Bolinhas, logo abaixo do palco
  const rotuloPonto = carrossel.dataset.rotuloPonto ?? 'Ir para o item';
  const pontos = document.createElement('div');
  pontos.className = 'carrossel__pontos';
  pontos.setAttribute('role', 'group');
  pontos.setAttribute('aria-label', 'Escolher');
  const botoesPonto = slides.map((_slide, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'carrossel__ponto';
    botao.setAttribute('aria-label', `${rotuloPonto} ${i + 1}`);
    botao.addEventListener('click', () => mostrar(i, true));
    pontos.append(botao);
    return botao;
  });
  (palco.closest('.carrossel__corpo') ?? palco).after(pontos);

  // Região que o leitor de tela lê a cada troca
  const aviso = document.createElement('p');
  aviso.className = 'visualmente-oculto';
  aviso.setAttribute('aria-live', 'polite');
  aviso.setAttribute('aria-atomic', 'true');
  pontos.after(aviso);

  carrossel.classList.add('carrossel--ativo');

  let atual = 0;

  function mostrar(indice, anunciar) {
    atual = (indice + total) % total;
    slides.forEach((slide, i) => {
      // Posição circular: depois do último vem o primeiro.
      let pos = i - atual;
      if (pos > total / 2) pos -= total;
      if (pos < -total / 2) pos += total;
      slide.style.setProperty('--pos', String(pos));
      slide.dataset.distancia = String(Math.min(Math.abs(pos), 3));
      slide.setAttribute('aria-hidden', String(pos !== 0));
    });
    botoesPonto.forEach((botao, i) => {
      if (i === atual) botao.setAttribute('aria-current', 'true');
      else botao.removeAttribute('aria-current');
    });
    if (anunciar) {
      const nome = slides[atual].dataset.anuncio ?? '';
      aviso.textContent = `${nome}${nome ? '. ' : ''}${atual + 1} de ${total}.`;
    }
  }

  anterior.addEventListener('click', () => mostrar(atual - 1, true));
  proximo.addEventListener('click', () => mostrar(atual + 1, true));

  // Teclado: setas esquerda/direita, Home e End com o foco nos botões do carrossel.
  carrossel.addEventListener('keydown', (evento) => {
    const novo = {
      ArrowLeft: atual - 1,
      ArrowRight: atual + 1,
      Home: 0,
      End: total - 1,
    }[evento.key];
    if (novo === undefined || !evento.target.closest('button')) return;
    evento.preventDefault();
    mostrar(novo, true);
    // Se o foco estava numa bolinha, ele acompanha o cartão escolhido.
    if (evento.target.classList.contains('carrossel__ponto')) botoesPonto[atual].focus();
  });

  // Arrastar com o dedo (ou o mouse) no palco.
  let inicioX = null;
  palco.addEventListener('pointerdown', (evento) => {
    inicioX = evento.clientX;
  });
  palco.addEventListener('pointerup', (evento) => {
    if (inicioX === null) return;
    const distancia = evento.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 40) mostrar(atual + (distancia < 0 ? 1 : -1), true);
  });
  palco.addEventListener('pointercancel', () => (inicioX = null));

  mostrar(0, false);
}

iniciarCarrosseis();
