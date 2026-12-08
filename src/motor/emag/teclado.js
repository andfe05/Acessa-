// Responsável: Ysmael
// eMAG 2.1: Disponibilizar todas as funções da página via teclado.
// Procura elementos que parecem clicáveis mas que a tecla Tab não alcança:
//   - com onclick, ou com papel de botão, link, aba etc. (role), ou com cursor de "mãozinha";
//   - que não são focáveis (tabIndex menor que 0) e não estão desativados;
//   - que não estão dentro de um link/botão nem têm um link/botão dentro (aí o teclado
//     chega na função pelo outro elemento).
// Limitação: cliques ligados por addEventListener sem cursor de mãozinha não são detectados.

export default {
  regra: 'emag-teclado',
  recomendacao: '2.1',
  principio: 'operavel',
  nivel: 'A', // WCAG 2.1.1 Teclado
  gravidade: 'critico',
  titulo: 'Elemento clicável que o teclado não alcança',

  /** Roda dentro da página. [] = passou; lista de ocorrências = falhou. */
  verificar() {
    const { ocorrencia, visivel } = window.__acessaMais;

    const FOCAVEIS =
      'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';
    const PAPEIS =
      '[role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="radio"], [role="switch"], [role="option"]';
    const IGNORAR = new Set(['HTML', 'BODY', 'LABEL', 'OPTION', 'svg', 'path']);

    const temMaozinha = (el) => getComputedStyle(el).cursor === 'pointer';

    // Candidatos: onclick, papéis interativos e o elemento "de cima" com cursor de mãozinha
    // (os filhos herdam o cursor; só o primeiro da cadeia interessa).
    const candidatos = new Set(document.querySelectorAll(`[onclick], ${PAPEIS}`));
    for (const el of document.body?.querySelectorAll('*') ?? []) {
      if (temMaozinha(el) && !(el.parentElement && temMaozinha(el.parentElement))) {
        candidatos.add(el);
      }
    }

    const problemas = [...candidatos].filter((el) => {
      if (IGNORAR.has(el.tagName) || !visivel(el)) return false;
      if (el.disabled || el.closest('[aria-disabled="true"], [inert]')) return false;
      if (el.tabIndex >= 0) return false; // o Tab alcança
      if (el.parentElement?.closest(FOCAVEIS)) return false; // dentro de algo focável
      if ([...el.querySelectorAll(FOCAVEIS)].some((f) => f.tabIndex >= 0)) return false;
      return true;
    });

    // Se um elemento com problema está dentro de outro com problema, fica só o de fora.
    return problemas
      .filter((el) => !problemas.some((outro) => outro !== el && outro.contains(el)))
      .slice(0, 50)
      .map(ocorrencia);
  },
};
