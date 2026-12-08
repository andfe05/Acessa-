// Responsável: Ysmael
// eMAG 1.5 (atalhos): os blocos principais devem ter atalhos de teclado com accesskey,
// no padrão do Governo Federal: 1 = conteúdo, 2 = menu, 3 = busca.
// Falha (página inteira) quando falta o atalho 1 ou o 2, ou o 3 numa página com campo de
// busca. Também falha em cada elemento que repete um atalho já usado por outro.

export default {
  regra: 'emag-atalhos-teclado',
  recomendacao: '1.5',
  principio: 'operavel',
  nivel: null, // não há critério da WCAG equivalente
  gravidade: 'moderado',
  titulo: 'Faltam atalhos de teclado para os blocos da página',

  /** Roda dentro da página. [] = passou; lista de ocorrências = falhou. */
  verificar() {
    const { paginaInteira, ocorrencia } = window.__acessaMais;

    const porTecla = new Map();
    for (const el of document.querySelectorAll('[accesskey]')) {
      const tecla = el.getAttribute('accesskey').trim().toLowerCase();
      if (!tecla) continue;
      if (!porTecla.has(tecla)) porTecla.set(tecla, []);
      porTecla.get(tecla).push(el);
    }

    const temBusca = Boolean(
      document.querySelector(
        'input[type="search"], [role="search"], input[name="q"], input[name*="busca" i], input[id*="busca" i], input[name*="search" i]',
      ),
    );
    const obrigatorias = temBusca ? ['1', '2', '3'] : ['1', '2'];

    const ocorrencias = [];
    if (obrigatorias.some((tecla) => !porTecla.has(tecla))) {
      ocorrencias.push(paginaInteira());
    }
    for (const elementos of porTecla.values()) {
      for (const repetido of elementos.slice(1)) ocorrencias.push(ocorrencia(repetido));
    }
    return ocorrencias;
  },
};
