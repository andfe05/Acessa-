import { buscarObservatorio } from '../js/api.js';

const NIVEIS = [
  ['critico', 'Crítico', 'Críticos'],
  ['serio', 'Sério', 'Sérios'],
  ['moderado', 'Moderado', 'Moderados'],
  ['leve', 'Leve', 'Leves'],
];

const formatoData = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Fortaleza',
});

const formatoDataLonga = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Fortaleza',
});

const filtro = document.getElementById('filtro-tipo');
const corpo = document.getElementById('ranking-corpo');
const situacao = document.getElementById('situacao');
const aviso = document.getElementById('aviso-dados');
const atualizadoEm = document.getElementById('atualizado-em');
const areaTabela = document.getElementById('area-tabela');
const erro = document.getElementById('erro');
const tentarDeNovo = document.getElementById('tentar-de-novo');

let dados = null;

function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function plural(numero, singular, pluralForma) {
  return `${numero} ${numero === 1 ? singular : pluralForma}`;
}

function textoOculto(texto) {
  return criar('span', 'visualmente-oculto', texto);
}

function celulaPosicao(site) {
  const celula = criar('td');
  if (site.posicao == null) {
    celula.textContent = '—';
    return celula;
  }
  const marca = criar('span', 'obs-pos', `${site.posicao}º`);
  if (site.posicao <= 3) marca.classList.add('obs-pos--topo');
  celula.append(marca);
  return celula;
}

function celulaNome(site) {
  const celula = criar('th');
  celula.scope = 'row';
  celula.append(criar('span', '', site.nome));

  try {
    const link = criar('a', 'obs-url', new URL(site.url).hostname);
    link.href = site.url;
    celula.append(link);
  } catch {
    return celula;
  }

  return celula;
}

function celulaNota(site) {
  const celula = criar('td');
  if (site.nota == null) {
    celula.textContent = 'Sem análise';
    return celula;
  }
  const bloco = criar('div', 'obs-nota');
  const valor = criar('span', 'obs-nota__valor', String(site.nota));
  valor.append(textoOculto(' de 100'));
  const barra = criar('span', 'obs-barra');
  barra.setAttribute('aria-hidden', 'true');
  const preenchimento = criar('span', 'obs-barra__preenchimento');
  preenchimento.style.width = `${site.nota}%`;
  barra.append(preenchimento);
  bloco.append(valor, barra);
  celula.append(bloco);
  return celula;
}

function celulaVariacao(site) {
  const celula = criar('td');
  const marca = criar('span', 'obs-variacao');

  if (site.nota == null) {
    marca.classList.add('obs-variacao--igual');
    marca.textContent = '—';
    celula.append(marca);
    return celula;
  }

  if (site.notaAnterior == null) {
    marca.classList.add('obs-variacao--novo');
    marca.textContent = 'Primeira análise';
    celula.append(marca);
    return celula;
  }

  const diferenca = site.nota - site.notaAnterior;
  const pontos = Math.abs(diferenca);

  if (diferenca > 0) {
    marca.classList.add('obs-variacao--subiu');
    marca.append(criar('span', '', `▲ +${pontos}`));
    marca.append(textoOculto(` subiu ${plural(pontos, 'ponto', 'pontos')}`));
  } else if (diferenca < 0) {
    marca.classList.add('obs-variacao--caiu');
    marca.append(criar('span', '', `▼ −${pontos}`));
    marca.append(textoOculto(` caiu ${plural(pontos, 'ponto', 'pontos')}`));
  } else {
    marca.classList.add('obs-variacao--igual');
    marca.textContent = 'Sem mudança';
  }

  celula.append(marca);
  return celula;
}

function celulaProblemas(site) {
  const celula = criar('td');
  if (!site.resumo) {
    celula.textContent = '—';
    return celula;
  }
  const selos = criar('div', 'obs-selos');

  for (const [chave, singular, pluralForma] of NIVEIS) {
    const quantidade = site.resumo[chave];
    if (!quantidade) continue;
    const selo = criar('span', `selo selo--${chave}`);
    selo.append(
      criar('span', 'selo__numero', String(quantidade)),
      ` ${quantidade === 1 ? singular : pluralForma}`,
    );
    selos.append(selo);
  }

  if (!selos.children.length) {
    celula.textContent = 'Nenhum problema';
    return celula;
  }

  celula.append(selos);
  return celula;
}

function celulaData(site) {
  const celula = criar('td', 'obs-data');
  if (!site.ultimaAnalise) {
    celula.textContent = '—';
    return celula;
  }
  const data = criar('time', '', formatoData.format(new Date(site.ultimaAnalise)));
  data.dateTime = site.ultimaAnalise;
  celula.append(data);
  return celula;
}

function criarLinha(site) {
  const linha = criar('tr');
  linha.append(
    celulaPosicao(site),
    celulaNome(site),
    criar('td', '', dados.tipos[site.tipo] ?? site.tipo),
    celulaNota(site),
    celulaVariacao(site),
    celulaProblemas(site),
    celulaData(site),
  );
  return linha;
}

function montarFiltro() {
  const opcoes = [new Option('Todos os tipos', 'todos')];
  for (const [valor, nome] of Object.entries(dados.tipos)) {
    opcoes.push(new Option(nome, valor));
  }
  filtro.replaceChildren(...opcoes);
  filtro.disabled = false;
}

function mostrar() {
  const tipo = filtro.value;
  const lista = dados.sites
    .filter((site) => tipo === 'todos' || site.tipo === tipo)
    // Sites sem nota (posicao null) vão para o fim do ranking.
    .sort((a, b) => (a.posicao ?? Infinity) - (b.posicao ?? Infinity));

  corpo.replaceChildren(...lista.map(criarLinha));
  areaTabela.hidden = lista.length === 0;

  if (lista.length === 0) {
    situacao.textContent = 'Nenhum órgão desse tipo no ranking.';
    return;
  }

  const notas = lista.map((site) => site.nota).filter((nota) => nota != null);
  const media = notas.length
    ? Math.round(notas.reduce((total, nota) => total + nota, 0) / notas.length)
    : null;
  const quantidade =
    lista.length === dados.sites.length
      ? plural(lista.length, 'órgão', 'órgãos')
      : `${lista.length} de ${dados.sites.length} órgãos`;

  const textoMedia = media === null ? '' : ` Nota média: ${media} de 100.`;
  situacao.textContent = `Mostrando ${quantidade}.${textoMedia}`;
}

async function carregar() {
  erro.hidden = true;
  situacao.textContent = 'Carregando o ranking...';

  try {
    dados = await buscarObservatorio();
  } catch {
    situacao.textContent = '';
    areaTabela.hidden = true;
    erro.hidden = false;
    return;
  }

  if (dados.aviso) {
    aviso.textContent = dados.aviso;
    aviso.hidden = false;
  }

  if (dados.atualizadoEm) {
    atualizadoEm.textContent = `Dados atualizados em ${formatoDataLonga.format(new Date(dados.atualizadoEm))}.`;
    atualizadoEm.hidden = false;
  }

  montarFiltro();
  mostrar();
}

filtro.addEventListener('change', mostrar);
tentarDeNovo.addEventListener('click', carregar);

carregar();
