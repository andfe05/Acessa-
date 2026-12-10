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

for (const link of document.querySelectorAll('a[data-simulador]')) {
  const destino = new URL(link.href);
  destino.searchParams.set('id', id);
  link.href = `${destino.pathname}${destino.search}${destino.hash}`;
}

async function abrirSimulador() {
  if (!nome) return;

  const escolhido = SIMULADORES.get(nome);
  const area = document.getElementById('simulador');
  const titulo = document.getElementById('titulo-simulador');
  const aviso = document.getElementById('simulador-aviso');
  const conteudo = document.getElementById('simulador-conteudo');
  const voltar = document.getElementById('simulador-voltar');

  titulo.textContent = escolhido?.titulo ?? 'Simulador indisponível';
  voltar.href = `/analise.html?id=${encodeURIComponent(id)}`;
  area.hidden = false;
  area.focus();

  if (!escolhido) {
    aviso.textContent = 'Escolha um dos simuladores acima.';
    return;
  }

  if (!escolhido.iniciar) {
    aviso.textContent = 'Este simulador está em desenvolvimento.';
    return;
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
