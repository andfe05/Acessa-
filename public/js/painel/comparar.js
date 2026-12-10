import { buscarAnalise, exigirUsuario } from './conta.js';
import { criar, criarSelo, formatarData } from './util.js';

const parametros = new URLSearchParams(location.search);
const aviso = document.getElementById('aviso-comparar');
const resumo = document.getElementById('resumo-comparacao');
const resultado = document.getElementById('resultado');

const ORDEM = { critico: 0, serio: 1, moderado: 2, leve: 3 };

function mapear(analise) {
  const ocorrencias = new Map();
  for (const problema of analise.problemas ?? []) {
    for (const ocorrencia of problema.ocorrencias) {
      ocorrencias.set(`${problema.regra}|${ocorrencia.seletor}`, {
        titulo: problema.titulo,
        gravidade: problema.gravidade,
        seletor: ocorrencia.seletor,
      });
    }
  }
  return ocorrencias;
}

function diferenca(origem, outro, manter) {
  return [...origem]
    .filter(([chave]) => outro.has(chave) === manter)
    .map(([, item]) => item)
    .sort((a, b) => ORDEM[a.gravidade] - ORDEM[b.gravidade]);
}

function preencher(nome, itens) {
  const lista = document.getElementById(`lista-${nome}`);
  document.getElementById(`qtd-${nome}`).textContent = `(${itens.length})`;
  document.getElementById(`vazio-${nome}`).hidden = itens.length > 0;
  lista.hidden = itens.length === 0;
  lista.replaceChildren(
    ...itens.map((item) => {
      const linha = criar('li');
      linha.append(
        criarSelo(item.gravidade),
        criar('span', '', item.titulo),
        criar('code', '', item.seletor),
      );
      return linha;
    }),
  );
}

function textoVariacao(pontos) {
  if (pontos === 0) return 'a nota ficou igual';
  const unidade = Math.abs(pontos) === 1 ? 'ponto' : 'pontos';
  return pontos > 0
    ? `a nota subiu ${pontos} ${unidade}`
    : `a nota caiu ${Math.abs(pontos)} ${unidade}`;
}

function textoResumo(antiga, recente) {
  const pontos = recente.nota.geral - antiga.nota.geral;
  return `Análise de ${formatarData(antiga.criadaEm)} (nota ${antiga.nota.geral}) comparada com a de ${formatarData(recente.criadaEm)} (nota ${recente.nota.geral}): ${textoVariacao(pontos)}.`;
}

async function iniciar() {
  const usuario = await exigirUsuario();
  if (!usuario) return;

  const a = parametros.get('a');
  const b = parametros.get('b');
  if (!a || !b || a === b) {
    aviso.textContent = 'Escolha duas análises diferentes na página de evolução do site.';
    return;
  }

  const analises = await Promise.all([buscarAnalise(a), buscarAnalise(b)]);
  if (analises.some((analise) => analise.status !== 'concluida')) {
    aviso.textContent = 'Uma das análises ainda não terminou. Tente de novo em instantes.';
    return;
  }

  const [antiga, recente] = analises.sort((x, y) => new Date(x.criadaEm) - new Date(y.criadaEm));
  const antes = mapear(antiga);
  const depois = mapear(recente);

  resumo.textContent = textoResumo(antiga, recente);
  preencher('resolvidos', diferenca(antes, depois, false));
  preencher('novos', diferenca(depois, antes, false));
  preencher('continuam', diferenca(depois, antes, true));
  resultado.hidden = false;
}

iniciar().catch((erro) => {
  aviso.textContent = erro.message;
});
