// Responsável: Ysmael
// eMAG 3.1: Identificar o idioma principal da página.
// A falta do atributo lang já é apontada pela axe-core (regra html-has-lang). Para não contar
// o mesmo erro duas vezes, esta regra só olha páginas que TÊM lang e confere se ele está
// certo: falha quando o texto da página é em português e o lang diz outro idioma
// (ex.: lang="en" num site de prefeitura, comum em modelos prontos).

export default {
  regra: 'emag-idioma',
  recomendacao: '3.1',
  principio: 'compreensivel',
  nivel: 'A', // WCAG 3.1.1 Idioma da Página
  gravidade: 'serio',
  titulo: 'Idioma da página informado errado',

  /** Roda dentro da página. null = não se aplica; [] = passou; ocorrências = falhou. */
  verificar() {
    const { paginaInteira } = window.__acessaMais;

    const lang = (document.documentElement.getAttribute('lang') ?? '').trim().toLowerCase();
    if (!lang) return null; // a axe-core já aponta (html-has-lang)

    // Palavras e terminações que quase só aparecem em português.
    const texto = (document.body?.innerText ?? '').slice(0, 20000);
    const marcas = texto.match(/ção|ções|ões\b|\bnão\b|\bvocê\b|\btambém\b|\bserviços?\b/gi);
    const emPortugues = (marcas?.length ?? 0) >= 3;

    if (emPortugues && !/^pt(-|$)/.test(lang)) return [paginaInteira()];
    return [];
  },
};
