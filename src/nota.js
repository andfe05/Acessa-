// Responsável: Kayk
// Cálculo da nota de acessibilidade. Chamado por analisar() em src/motor/index.js:
//   const { nota, resumo } = await calcularNota({ problemas, aprovadas });
//
// Nota = (soma dos pesos das regras APROVADAS) / (soma dos pesos de TODAS as regras que se
// aplicam) * 100. Cada regra conta uma vez, não importa quantas ocorrências tenha.

/** Peso de cada gravidade na nota. */
export const PESOS = { critico: 10, serio: 7, moderado: 3, leve: 1 };

const PRINCIPIOS = ['perceptivel', 'operavel', 'compreensivel', 'robusto'];

/** Nota de um princípio que não tem nenhuma regra aplicável. */
const NOTA_SEM_REGRAS = 100;

// A axe-core não informa a gravidade das regras em que a página passou (vem null).
// Aqui fica a gravidade que cada regra teria se falhasse. Regra fora da lista = "moderado".
const GRAVIDADE_PADRAO = {
  'image-alt': 'critico',
  'button-name': 'critico',
  'input-button-name': 'critico',
  'input-image-alt': 'critico',
  'label': 'critico',
  'select-name': 'critico',
  'area-alt': 'critico',
  'aria-roles': 'critico',
  'aria-valid-attr': 'critico',
  'aria-valid-attr-value': 'critico',
  'meta-viewport': 'critico',
  'meta-refresh': 'critico',
  'video-caption': 'critico',
  'audio-caption': 'critico',
  'link-name': 'serio',
  'color-contrast': 'serio',
  'document-title': 'serio',
  'html-has-lang': 'serio',
  'html-lang-valid': 'serio',
  'frame-title': 'serio',
  'bypass': 'serio',
  'list': 'serio',
  'listitem': 'serio',
  'tabindex': 'serio',
  'aria-hidden-focus': 'serio',
  'object-alt': 'serio',
  'td-headers-attr': 'serio',
  'th-has-data-cells': 'serio',
  'autocomplete-valid': 'serio',
  'link-in-text-block': 'serio',
  'label-title-only': 'serio',
  'heading-order': 'moderado',
  'landmark-one-main': 'moderado',
  'page-has-heading-one': 'moderado',
  'region': 'moderado',
  'valid-lang': 'moderado',
  'scrollable-region-focusable': 'moderado',
  'skip-link': 'moderado',
  'duplicate-id': 'leve',
  'empty-heading': 'leve',
};

const chave = (r) => `${r.fonte}:${r.regra}`;
const gravidadeValida = (g) => (g in PESOS ? g : null);

/** Junta problemas (reprovadas) e aprovadas numa lista só: { aprovada, gravidade, principio }. */
function juntarRegras(problemas, aprovadas) {
  const reprovadas = new Set(problemas.map(chave));
  const regras = [];

  for (const p of problemas) {
    regras.push({
      aprovada: false,
      gravidade: gravidadeValida(p.gravidade) || GRAVIDADE_PADRAO[p.regra] || 'moderado',
      principio: p.principio ?? null,
    });
  }
  for (const a of aprovadas) {
    if (reprovadas.has(chave(a))) continue; // reprovada em algum elemento: conta só como reprovada
    regras.push({
      aprovada: true,
      gravidade: gravidadeValida(a.gravidade) || GRAVIDADE_PADRAO[a.regra] || 'moderado',
      principio: a.principio ?? null,
    });
  }
  return regras;
}

function pontuar(regras) {
  let total = 0;
  let aprovado = 0;
  for (const r of regras) {
    const peso = PESOS[r.gravidade];
    total += peso;
    if (r.aprovada) aprovado += peso;
  }
  if (total === 0) return NOTA_SEM_REGRAS;
  return Math.round((aprovado / total) * 100);
}

/**
 * Ocorrências de cada problema contam como erros no resumo (igual ao provisório do André).
 * Problema sem ocorrências listadas (ex.: da página inteira) conta como 1 erro.
 *
 * @param {{ problemas: import('./motor/index.js').ProblemaMotor[],
 *           aprovadas: import('./motor/index.js').RegraAprovada[] }} entrada
 * @returns {{ nota: import('./motor/index.js').Nota, resumo: import('./motor/index.js').Resumo }}
 */
export function calcularNota({ problemas = [], aprovadas = [] } = {}) {
  const regras = juntarRegras(problemas, aprovadas);

  const nota = { geral: pontuar(regras) };
  for (const principio of PRINCIPIOS) {
    nota[principio] = pontuar(regras.filter((r) => r.principio === principio));
  }

  const resumo = { critico: 0, serio: 0, moderado: 0, leve: 0, regrasAprovadas: 0 };
  for (const p of problemas) {
    const gravidade = gravidadeValida(p.gravidade) || GRAVIDADE_PADRAO[p.regra] || 'moderado';
    resumo[gravidade] += Math.max(1, p.ocorrencias?.length ?? 1);
  }
  resumo.regrasAprovadas = regras.filter((r) => r.aprovada).length;

  return { nota, resumo };
}