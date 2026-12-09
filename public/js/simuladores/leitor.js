// Responsável: Maria Vitória
// Simulador de leitor de tela: lista os elementos na ordem em que o leitor anuncia
// ("Botão, Enviar", "Imagem, sem descrição") e lê em voz alta com a Web Speech API (pt-BR).

/** Velocidades da voz oferecidas ao usuário. */
const VELOCIDADES = [
  { valor: 0.75, texto: 'Devagar' },
  { valor: 1, texto: 'Normal' },
  { valor: 1.25, texto: 'Rápida' },
  { valor: 1.5, texto: 'Muito rápida' },
];

/**
 * O que o leitor diz quando o elemento não tem nome. Papéis que não estão aqui (cabeçalho,
 * navegação, rodapé...) são anunciados só pelo papel, sem complemento.
 */
const SEM_NOME = {
  imagem: 'sem descrição',
  link: 'sem nome',
  botão: 'sem nome',
  'campo de texto': 'sem rótulo',
  'campo de busca': 'sem rótulo',
  'caixa de seleção': 'sem rótulo',
  'botão de opção': 'sem rótulo',
  'lista de opções': 'sem rótulo',
};

const ICONES = {
  ouvir: '<path d="M8 5v14l11-7z" />',
  pausar: '<path d="M7 5h3v14H7zM14 5h3v14h-3z" />',
  anterior: '<path d="M18 6v12M16 6l-9 6 9 6z" />',
  avancar: '<path d="M6 6v12M8 6l9 6-9 6z" />',
  problema: '<path d="M12 3 2 20h20zM12 10v5M12 17.5v.5" />',
};

let contador = 0;

/** Cria um elemento. Os textos entram por textContent: o nome vem do site analisado. */
function criar(tag, atributos = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === false || valor == null) continue;
    elemento.setAttribute(nome, valor === true ? '' : valor);
  }
  elemento.append(...filhos.filter((filho) => filho != null));
  return elemento;
}

/** Ícone SVG decorativo (o texto do botão é quem diz o que ele faz). */
function icone(nome) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = ICONES[nome]; // texto fixo deste arquivo, nunca dados da análise
  return svg;
}

function maiuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Complemento dito quando o elemento não tem nome, ou '' se o papel é anunciado sozinho. */
function complementoSemNome(papel) {
  if (SEM_NOME[papel]) return SEM_NOME[papel];
  if (papel.startsWith('título')) return 'sem texto';
  return '';
}

/** A frase que a voz fala: "Botão, Enviar" ou "Imagem, sem descrição". */
export function fraseFalada(item) {
  const papel = maiuscula(item.papel);
  const nome = (item.nome ?? '').trim();
  if (nome) return `${papel}, ${nome}`;
  const complemento = complementoSemNome(item.papel);
  return complemento ? `${papel}, ${complemento}` : papel;
}

/** Garante que o CSS do simulador esteja na página (o arquivo é nosso, o resto é da Alice). */
function carregarEstilos() {
  const endereco = new URL('../../css/leitor.css', import.meta.url).href;
  const jaTem = [...document.querySelectorAll('link[rel="stylesheet"]')].some(
    (link) => link.href === endereco,
  );
  if (!jaTem) {
    document.head.append(criar('link', { rel: 'stylesheet', href: endereco }));
  }
}

/**
 * Monta o simulador dentro do container: a lista de analise.leitorDeTela, destacando os itens
 * com problema, e os botões tocar, pausar e avançar.
 *
 * Devolve uma função que para a voz e limpa o container (útil ao trocar de simulador).
 *
 * @param {HTMLElement} container
 * @param {{
 *   leitorDeTela: Array<{ ordem: number, papel: string, nome: string, problema: string | null }>
 * }} analise  Resultado da análise (docs/contrato-analise.md)
 * @returns {() => void}
 */
export function iniciarLeitor(container, analise) {
  carregarEstilos();
  contador += 1;
  const prefixo = `leitor-${contador}`;

  const itens = Array.isArray(analise?.leitorDeTela)
    ? [...analise.leitorDeTela].sort((a, b) => a.ordem - b.ordem)
    : [];
  const comProblema = itens.filter((item) => item.problema).length;
  const sintese = 'speechSynthesis' in window ? window.speechSynthesis : null;

  container.replaceChildren();
  container.classList.add('leitor');

  if (itens.length === 0) {
    container.append(
      criar(
        'p',
        { class: 'faixa' },
        'Esta análise não trouxe elementos para o leitor de tela. Analise a página de novo.',
      ),
    );
    return () => container.replaceChildren();
  }

  // ---------- Estado ----------
  let indice = -1; // item marcado agora (-1 = nenhum)
  let estado = 'parado'; // 'parado' | 'tocando' | 'pausado'
  let terminou = false; // a leitura chegou ao fim; "Ouvir" recomeça do início
  let velocidade = 1;
  let voz = null;
  let ficha = 0; // muda a cada fala: ignora o fim de falas que já foram trocadas
  const falasVivas = new Set(); // guarda a fala: sem isso o Chrome pode perder o evento "end"

  // ---------- Montagem da tela ----------
  const resumo = criar(
    'p',
    { class: 'leitor__resumo' },
    `${itens.length} ${itens.length === 1 ? 'elemento' : 'elementos'} na ordem de leitura · `,
    criar(
      'strong',
      {},
      comProblema === 0
        ? 'nenhum com problema'
        : `${comProblema} com ${comProblema === 1 ? 'problema' : 'problemas'}`,
    ),
  );

  const avisoVoz = criar('p', { class: 'faixa leitor__aviso', hidden: true });

  const botaoOuvir = criar('button', { type: 'button', class: 'botao' });
  const botaoAnterior = criar(
    'button',
    { type: 'button', class: 'botao botao--secundario' },
    icone('anterior'),
    'Anterior',
  );
  const botaoAvancar = criar(
    'button',
    { type: 'button', class: 'botao botao--secundario' },
    'Avançar',
    icone('avancar'),
  );

  const idVelocidade = `${prefixo}-velocidade`;
  const seletorVelocidade = criar(
    'select',
    { id: idVelocidade },
    ...VELOCIDADES.map(({ valor, texto }) =>
      criar('option', { value: valor, selected: valor === velocidade }, texto),
    ),
  );

  const posicao = criar('p', { class: 'leitor__posicao' });
  const estadoVisivel = criar('p', { class: 'leitor__estado', role: 'status' });

  const controles = criar(
    'div',
    { class: 'leitor__controles' },
    botaoOuvir,
    botaoAnterior,
    botaoAvancar,
    criar(
      'div',
      { class: 'leitor__velocidade' },
      criar('label', { for: idVelocidade }, 'Velocidade da voz'),
      seletorVelocidade,
    ),
  );

  const idLista = `${prefixo}-lista`;
  const botoes = itens.map((item, i) => criarItem(item, i));
  const lista = criar(
    'ol',
    { id: idLista, class: 'leitor__lista', role: 'list', 'aria-label': 'Ordem de leitura' },
    ...botoes.map(({ li }) => li),
  );

  container.append(
    criar(
      'p',
      {},
      'Veja como um leitor de tela percorre a página: ele anuncia o tipo de cada elemento e o nome dele. ' +
        'Selecione um item para ouvir a leitura a partir dele.',
    ),
    resumo,
    avisoVoz,
    controles,
    posicao,
    estadoVisivel,
    lista,
  );

  /** Uma linha da lista: o que o leitor diz, e o problema logo abaixo quando existe. */
  function criarItem(item, i) {
    const papel = criar('span', { class: 'leitor__papel' }, maiuscula(item.papel));
    const nome = (item.nome ?? '').trim();
    const complemento = complementoSemNome(item.papel);
    const dito = criar('span', { class: 'leitor__dito' }, papel);
    if (nome) {
      dito.append(', ', criar('span', { class: 'leitor__nome' }, nome));
    } else if (complemento) {
      dito.append(', ', criar('em', { class: 'leitor__nome leitor__nome--vazio' }, complemento));
    }

    const botao = criar(
      'button',
      { type: 'button', class: 'leitor__item' },
      criar('span', { class: 'leitor__numero', 'aria-hidden': 'true' }, String(i + 1)),
      criar(
        'span',
        { class: 'leitor__texto' },
        dito,
        item.problema
          ? criar(
              'span',
              { class: 'leitor__problema' },
              icone('problema'),
              criar('strong', {}, 'Problema: '),
              item.problema,
            )
          : null,
      ),
      criar('span', { class: 'leitor__agora', 'aria-hidden': 'true', hidden: true }, 'Agora'),
    );
    if (item.problema) botao.classList.add('leitor__item--problema');
    botao.addEventListener('click', () => tocarDe(i));

    return { li: criar('li', {}, botao), botao };
  }

  // ---------- Atualização da tela ----------
  function avisar(mensagem) {
    estadoVisivel.textContent = mensagem;
  }

  function marcar(i) {
    indice = i;
    botoes.forEach(({ botao }, posicaoDoBotao) => {
      const atual = posicaoDoBotao === i;
      if (atual) botao.setAttribute('aria-current', 'true');
      else botao.removeAttribute('aria-current');
      botao.querySelector('.leitor__agora').hidden = !atual;
    });
    if (i >= 0) botoes[i].botao.scrollIntoView({ block: 'nearest' });
    atualizarControles();
  }

  function atualizarControles() {
    const rotulo = { parado: 'Ouvir', tocando: 'Pausar', pausado: 'Continuar' }[estado];
    botaoOuvir.replaceChildren(icone(estado === 'tocando' ? 'pausar' : 'ouvir'), rotulo);
    if (!sintese) botaoOuvir.setAttribute('aria-disabled', 'true');
    botaoAnterior.setAttribute('aria-disabled', String(indice <= 0));
    botaoAvancar.setAttribute('aria-disabled', String(indice >= itens.length - 1));
    posicao.textContent = indice >= 0 ? `Item ${indice + 1} de ${itens.length}` : '';
  }

  // ---------- Voz ----------
  function escolherVoz() {
    if (!sintese) return;
    const vozes = sintese.getVoices();
    const idioma = (v) => v.lang.replace('_', '-').toLowerCase();
    voz =
      vozes.find((v) => idioma(v) === 'pt-br') ??
      vozes.find((v) => idioma(v).startsWith('pt')) ??
      null;
    // Lista vazia = o navegador ainda não carregou as vozes; não dá para afirmar nada.
    avisoVoz.hidden = voz !== null || vozes.length === 0;
    if (!avisoVoz.hidden) {
      avisoVoz.textContent =
        'Seu aparelho não tem uma voz em português instalada. A leitura funciona, mas a pronúncia pode ficar estranha.';
    }
  }

  /** Fala o item i. Se `seguir`, passa sozinho para o próximo quando terminar. */
  function falar(i, seguir) {
    marcar(i);
    terminou = false;
    if (!sintese) return;

    sintese.cancel();
    const minhaFicha = ++ficha;
    const fala = new SpeechSynthesisUtterance(fraseFalada(itens[i]));
    fala.lang = 'pt-BR';
    fala.rate = velocidade;
    if (voz) fala.voice = voz;

    fala.onend = () => {
      if (minhaFicha !== ficha) return;
      if (!seguir) return;
      if (i + 1 < itens.length) falar(i + 1, true);
      else concluir();
    };
    fala.onerror = (evento) => {
      if (minhaFicha !== ficha) return;
      if (evento.error === 'interrupted' || evento.error === 'canceled') return;
      estado = 'parado';
      atualizarControles();
      avisar(
        'Não foi possível ler em voz alta neste navegador. Use Anterior e Avançar para percorrer a lista.',
      );
    };

    falasVivas.clear();
    falasVivas.add(fala);
    sintese.speak(fala);
  }

  function silenciar() {
    ficha += 1; // invalida o "fim" da fala que está sendo cortada
    falasVivas.clear();
    sintese?.cancel();
  }

  function concluir() {
    estado = 'parado';
    terminou = true;
    falasVivas.clear();
    atualizarControles();
    avisar('Leitura concluída. Aperte Ouvir para ler de novo.');
  }

  // ---------- Ações dos botões ----------
  /** Lê a partir do item i, até o fim da lista. */
  function tocarDe(i) {
    estado = 'tocando';
    avisar(`Lendo a partir do item ${i + 1}.`);
    falar(i, true);
  }

  function alternarLeitura() {
    if (!sintese) {
      avisar(
        'Este navegador não tem leitura em voz alta. Use Anterior e Avançar para percorrer a lista.',
      );
      return;
    }
    if (estado === 'tocando') {
      silenciar();
      estado = 'pausado';
      atualizarControles();
      avisar(`Leitura pausada no item ${indice + 1} de ${itens.length}.`);
      return;
    }
    // Parado ou pausado: lê do item marcado, ou do começo se não há nenhum ou se já terminou.
    tocarDe(indice < 0 || terminou ? 0 : indice);
  }

  function mover(passo) {
    const destino = indice + passo;
    if (destino < 0 || destino >= itens.length) return;
    terminou = false;
    if (estado === 'tocando') {
      falar(destino, true);
    } else {
      // Fora da leitura contínua, só lê o item escolhido (como as setas de um leitor de tela).
      falar(destino, false);
    }
  }

  function parar() {
    if (estado === 'parado') return;
    silenciar();
    estado = 'parado';
    atualizarControles();
    avisar('Leitura parada.');
  }

  botaoOuvir.addEventListener('click', alternarLeitura);
  botaoAnterior.addEventListener('click', () => {
    if (botaoAnterior.getAttribute('aria-disabled') !== 'true') mover(-1);
  });
  botaoAvancar.addEventListener('click', () => {
    if (botaoAvancar.getAttribute('aria-disabled') !== 'true') mover(1);
  });
  seletorVelocidade.addEventListener('change', () => {
    velocidade = Number(seletorVelocidade.value);
    // A velocidade nova vale já: recomeça o item atual se a leitura está rolando.
    if (estado === 'tocando' && indice >= 0) falar(indice, true);
  });
  container.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') parar();
  });

  function aoSairDaPagina() {
    silenciar();
  }
  window.addEventListener('pagehide', aoSairDaPagina);

  if (sintese) {
    escolherVoz();
    sintese.addEventListener?.('voiceschanged', escolherVoz);
  } else {
    avisoVoz.hidden = false;
    avisoVoz.textContent =
      'Este navegador não tem leitura em voz alta. Você ainda pode percorrer a ordem de leitura com Anterior e Avançar.';
  }

  atualizarControles();
  avisar('Pronto. Aperte Ouvir para começar. Esc para parar.');

  return function encerrar() {
    window.removeEventListener('pagehide', aoSairDaPagina);
    sintese?.removeEventListener?.('voiceschanged', escolherVoz);
    silenciar();
    container.classList.remove('leitor');
    container.replaceChildren();
  };
}
