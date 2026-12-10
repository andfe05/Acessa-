// Responsável: Brenda
import { aguardarAnalise } from '../api.js';
import { iniciarBaixaVisao } from './baixa-visao.js';
import { iniciarDaltonismo } from './daltonismo.js';
import { iniciarTeclado } from './teclado.js';

const SIMULADORES = new Map([
  ['daltonismo', { titulo: 'Daltonismo', iniciar: iniciarDaltonismo }],
  ['baixa-visao', { titulo: 'Baixa visão', iniciar: iniciarBaixaVisao }],
  ['teclado', { titulo: 'Navegação por teclado', iniciar: iniciarTeclado }],
  [
    'leitor',
    {
      titulo: 'Leitor de tela',
      iniciar: async (container, analise) => {
        const { iniciarLeitor } = await import('./leitor.js');
        iniciarLeitor(container, analise);
      },
    },
  ],
]);

const parametros = new URLSearchParams(location.search);
const id = parametros.get('id') || 'mock';
const nome = parametros.get('simulador');
const abaDeOrigem = parametros.get('aba');
const contexto = new URLSearchParams({ id });
if (abaDeOrigem) contexto.set('aba', abaDeOrigem);
const catalogo = document.getElementById('catalogo-simuladores');
const cartoes = [...catalogo.querySelectorAll('a[data-simulador]')];
document.getElementById('simulador-voltar').href = `/analise.html?${contexto}`;

function enderecoDoSimulador(tipo) {
  const consulta = new URLSearchParams(contexto);
  if (tipo) consulta.set('simulador', tipo);
  return `/simuladores.html?${consulta}${tipo ? '#simulador' : ''}`;
}

for (const link of cartoes) {
  link.href = enderecoDoSimulador(link.dataset.simulador);
}

function montarOpcoesDeTroca() {
  const opcoes = document.getElementById('simulador-opcoes');
  const menu = document.getElementById('simulador-troca');
  const gatilho = menu.querySelector('summary');

  for (const [chave, simulador] of SIMULADORES) {
    const item = document.createElement('li');
    if (chave === nome) {
      const atual = document.createElement('span');
      atual.textContent = `${simulador.titulo} (atual)`;
      atual.setAttribute('aria-current', 'page');
      item.append(atual);
    } else {
      const link = document.createElement('a');
      link.href = enderecoDoSimulador(chave);
      link.textContent = simulador.titulo;
      item.append(link);
    }
    opcoes.append(item);
  }

  menu.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape' || !menu.open) return;
    evento.stopPropagation();
    menu.open = false;
    gatilho.focus();
  });
  menu.addEventListener('focusout', (evento) => {
    if (evento.relatedTarget && !menu.contains(evento.relatedTarget)) menu.open = false;
  });
  document.addEventListener('click', (evento) => {
    if (menu.open && !menu.contains(evento.target)) menu.open = false;
  });
}

async function abrirSimulador() {
  const escolhido = SIMULADORES.get(nome);
  if (!escolhido) {
    if (nome) {
      document.getElementById('catalogo-simuladores-aviso').textContent =
        'Escolha um dos simuladores disponíveis abaixo.';
    }
    cartoes.find((link) => `#${link.id}` === location.hash)?.focus();
    return;
  }

  const area = document.getElementById('simulador');
  const titulo = document.getElementById('titulo-simulador');
  const aviso = document.getElementById('simulador-aviso');
  const conteudo = document.getElementById('simulador-conteudo');
  const fechar = document.getElementById('simulador-fechar');

  document.getElementById('simulador-nome').textContent = escolhido.titulo;
  const icone = document
    .getElementById(`opcao-${nome}`)
    ?.closest('.cartao-icone')
    ?.querySelector('.cartao-icone__icone svg');
  if (icone) {
    const destino = document.getElementById('simulador-icone');
    destino.append(icone.cloneNode(true));
    destino.hidden = false;
  }
  document.title = `${escolhido.titulo} · Simuladores · Acessa+`;
  fechar.href = `${enderecoDoSimulador()}#opcao-${nome}`;
  montarOpcoesDeTroca();
  catalogo.hidden = true;
  area.hidden = false;
  titulo.focus();
  if (document.readyState !== 'complete') {
    window.addEventListener(
      'load',
      () => {
        if (document.activeElement === area || document.activeElement === document.body) {
          titulo.focus();
        }
      },
      { once: true },
    );
  }

  aviso.textContent = 'Carregando a análise...';
  const aguardando = 'A análise ainda está em andamento. Aguarde para abrir o simulador.';
  try {
    const analise = await aguardarAnalise(id, {
      aoAtualizar: ({ status }) => {
        if (status === 'processando' && aviso.textContent !== aguardando) {
          aviso.textContent = aguardando;
        }
      },
    });
    aviso.textContent = '';
    await escolhido.iniciar(conteudo, analise);
  } catch (erro) {
    aviso.textContent = `Não foi possível abrir o simulador. ${erro.message}`;
  }
}

abrirSimulador();
