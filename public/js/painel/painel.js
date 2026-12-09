import { buscarHistorico, exigirUsuario, iniciarAnalise, listarSites, sair } from './conta.js';
import { criar, formatarData, nomeDoSite, textoOculto } from './util.js';

const aviso = document.getElementById('aviso-painel');
const listaAnalises = document.getElementById('lista-analises');
const listaSites = document.getElementById('lista-sites');
const botaoSair = document.getElementById('botao-sair');

function mostrarLista(nome, lista, itens) {
  document.getElementById(`estado-${nome}`).hidden = true;
  document.getElementById(`vazio-${nome}`).hidden = itens.length > 0;
  const elemento = document.getElementById(`lista-${nome}`);
  elemento.hidden = itens.length === 0;
  elemento.replaceChildren(...lista);
}

async function reanalisar(botao, site) {
  aviso.textContent = '';
  const original = [...botao.childNodes];
  botao.disabled = true;
  botao.textContent = 'Iniciando...';

  try {
    const { id } = await iniciarAnalise({ url: site.url });
    location.assign(`/analise.html?id=${encodeURIComponent(id)}`);
  } catch (erro) {
    aviso.textContent = erro.message;
    botao.disabled = false;
    botao.replaceChildren(...original);
  }
}

function itemAnalise(analise) {
  const nome = nomeDoSite(analise.site);
  const data = formatarData(analise.criadaEm);
  const item = criar('li', 'item');

  const texto = criar('div', 'item__texto');
  texto.append(criar('strong', '', nome), criar('span', 'texto-secundario', data));

  const ver = criar('a', 'botao botao--secundario botao--pequeno', 'Ver resultado');
  ver.href = `/analise.html?id=${encodeURIComponent(analise.id)}`;
  ver.append(textoOculto(` de ${nome}, ${data}`));

  const novo = criar('button', 'botao botao--pequeno', 'Reanalisar');
  novo.type = 'button';
  novo.append(textoOculto(` ${nome}`));
  novo.addEventListener('click', () => reanalisar(novo, analise.site));

  const acoes = criar('div', 'item__acoes');
  acoes.append(ver, novo);

  item.append(texto, criar('span', 'item__nota', `Nota ${analise.notaGeral}`), acoes);
  return item;
}

function itemSite(site) {
  const nome = nomeDoSite(site);
  const item = criar('li', 'item');

  const ultima = site.ultimaAnalise
    ? `Última nota: ${site.ultimaAnalise.notaGeral}, em ${formatarData(site.ultimaAnalise.criadaEm)}`
    : 'Ainda sem análise concluída';
  const texto = criar('div', 'item__texto');
  texto.append(criar('strong', '', nome), criar('span', 'texto-secundario', ultima));

  const evolucao = criar('a', 'botao botao--secundario botao--pequeno', 'Ver evolução');
  evolucao.href = `/site.html?id=${encodeURIComponent(site.id)}`;
  evolucao.append(textoOculto(` de ${nome}`));

  item.append(texto, evolucao);
  return item;
}

function mostrarConta(usuario) {
  document.getElementById('conta-nome').textContent = usuario.nome;
  document.getElementById('conta-email').textContent = usuario.email;
}

async function iniciar() {
  const usuario = await exigirUsuario();
  if (!usuario) return;
  mostrarConta(usuario);

  const sites = await listarSites();
  const historicos = await Promise.all(sites.map((site) => buscarHistorico(site.id)));

  const analises = historicos
    .flatMap(({ site, analises: lista }) => lista.map((analise) => ({ ...analise, site })))
    .sort((a, b) => new Date(b.criadaEm) - new Date(a.criadaEm))
    .slice(0, 10);

  mostrarLista('sites', sites.map(itemSite), sites);
  mostrarLista('analises', analises.map(itemAnalise), analises);
  document.getElementById('situacao-painel').textContent = 'Análises e sites carregados.';
}

botaoSair.addEventListener('click', async () => {
  botaoSair.disabled = true;
  try {
    await sair();
    location.assign('/entrar.html');
  } catch (erro) {
    aviso.textContent = erro.message;
    botaoSair.disabled = false;
  }
});

iniciar().catch((erro) => {
  aviso.textContent = erro.message;
  document.getElementById('estado-analises').hidden = true;
  document.getElementById('estado-sites').hidden = true;
});
