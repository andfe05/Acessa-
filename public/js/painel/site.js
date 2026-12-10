/* global Chart -- biblioteca de gráficos carregada pelo site.html */
import { buscarHistorico, exigirUsuario } from './conta.js';
import { criar, formatarData, nomeDoSite, textoOculto } from './util.js';

const parametros = new URLSearchParams(location.search);
const nomeSite = document.getElementById('nome-site');
const aviso = document.getElementById('aviso-site');
const situacao = document.getElementById('situacao-site');
const vazioGrafico = document.getElementById('vazio-grafico');
const areaGrafico = document.getElementById('area-grafico');
const canvas = document.getElementById('grafico');
const detalhes = document.getElementById('detalhes-tabela');
const tabela = document.getElementById('tabela-notas');
const vazioHistorico = document.getElementById('vazio-historico');
const lista = document.getElementById('lista-historico');
const botaoComparar = document.getElementById('comparar');

const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

let analises = [];
let grafico = null;

function cores() {
  const estilo = getComputedStyle(document.documentElement);
  const pegar = (nome) => estilo.getPropertyValue(nome).trim();
  return {
    linha: pegar('--cor-principal'),
    texto: pegar('--cor-texto'),
    grade: pegar('--cor-borda'),
  };
}

function desenhar() {
  if (typeof Chart === 'undefined') {
    detalhes.open = true;
    return;
  }

  const cor = cores();
  grafico?.destroy();
  grafico = new Chart(canvas, {
    type: 'line',
    data: {
      labels: analises.map((analise) => formatarData(analise.criadaEm)),
      datasets: [
        {
          label: 'Nota geral',
          data: analises.map((analise) => analise.notaGeral),
          borderColor: cor.linha,
          backgroundColor: cor.linha,
          pointRadius: 5,
          tension: 0.25,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      ...(reduzirMovimento && { animation: false }),
      plugins: { legend: { display: false } },
      scales: {
        y: {
          min: 0,
          max: 100,
          title: { display: true, text: 'Nota (0 a 100)', color: cor.texto },
          ticks: { color: cor.texto },
          grid: { color: cor.grade },
        },
        x: {
          ticks: { color: cor.texto },
          grid: { color: cor.grade },
        },
      },
    },
  });
}

function descreverGrafico() {
  const ultima = analises.at(-1);
  const quantidade = analises.length === 1 ? '1 análise' : `${analises.length} análises`;
  canvas.setAttribute(
    'aria-label',
    `Gráfico de linha com a nota geral de ${quantidade}. A mais recente, em ${formatarData(ultima.criadaEm)}, teve nota ${ultima.notaGeral} de 100. Todos os valores estão na tabela abaixo do gráfico.`,
  );
}

function preencherTabela() {
  tabela.replaceChildren(
    ...analises.map((analise) => {
      const linha = criar('tr');
      linha.append(
        criar('td', '', formatarData(analise.criadaEm)),
        criar('td', '', String(analise.notaGeral)),
      );
      return linha;
    }),
  );
}

function itemHistorico(analise) {
  const data = formatarData(analise.criadaEm);
  const item = criar('li', 'item');

  const caixa = criar('input');
  caixa.type = 'checkbox';
  caixa.id = `sel-${analise.id}`;
  caixa.value = analise.id;

  const rotulo = criar('label', 'item__texto');
  rotulo.htmlFor = caixa.id;
  rotulo.append(
    criar('strong', '', data),
    criar('span', 'texto-secundario', `Nota ${analise.notaGeral}`),
  );

  const ver = criar('a', 'botao botao--secundario botao--pequeno', 'Ver resultado');
  ver.href = `/analise.html?id=${encodeURIComponent(analise.id)}`;
  ver.append(textoOculto(` de ${data}`));

  item.append(caixa, rotulo, ver);
  return item;
}

function atualizarSelecao() {
  const caixas = [...lista.querySelectorAll('input[type="checkbox"]')];
  const marcadas = caixas.filter((caixa) => caixa.checked);
  for (const caixa of caixas) caixa.disabled = marcadas.length >= 2 && !caixa.checked;
  botaoComparar.disabled = marcadas.length !== 2;
}

async function iniciar() {
  const usuario = await exigirUsuario();
  if (!usuario) return;

  const id = parametros.get('id');
  if (!id) {
    nomeSite.textContent = 'Nenhum site escolhido';
    aviso.textContent = 'Escolha um site em Minha conta para ver a evolução.';
    return;
  }

  const historico = await buscarHistorico(id);
  nomeSite.textContent = nomeDoSite(historico.site);
  analises = historico.analises;

  if (analises.length === 0) {
    vazioGrafico.hidden = false;
    vazioHistorico.hidden = false;
    situacao.textContent = 'Este site ainda não tem análises concluídas.';
    return;
  }

  areaGrafico.hidden = false;
  lista.hidden = false;
  preencherTabela();
  descreverGrafico();
  desenhar();
  lista.replaceChildren(...[...analises].reverse().map(itemHistorico));
  situacao.textContent = 'Gráfico e lista de análises carregados.';
}

lista.addEventListener('change', atualizarSelecao);

botaoComparar.addEventListener('click', () => {
  const [a, b] = [...lista.querySelectorAll('input:checked')].map((caixa) => caixa.value);
  location.assign(`/comparar.html?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`);
});

new MutationObserver(() => analises.length && desenhar()).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['class'],
});

iniciar().catch((erro) => {
  nomeSite.textContent = '—';
  aviso.textContent = erro.message;
});
