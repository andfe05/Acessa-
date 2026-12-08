// Responsável: Ysmael
// eMAG (barra de acessibilidade do Governo Federal): o site deve ter um link para a página
// que descreve os recursos de acessibilidade dele.
// Passa quando existe um link com "acessibilidade" no texto que leva para outra página.

export default {
  regra: 'emag-pagina-acessibilidade',
  recomendacao: '1.5',
  principio: 'compreensivel',
  nivel: null, // não há critério da WCAG equivalente
  gravidade: 'leve',
  titulo: 'Falta o link para a página de acessibilidade',

  /** Roda dentro da página. [] = passou; lista de ocorrências = falhou. */
  verificar() {
    const { paginaInteira, textoDoElemento } = window.__acessaMais;

    const temLink = [...document.querySelectorAll('a[href]')].some((a) => {
      const href = a.getAttribute('href').trim().toLowerCase();
      if (href === '' || href.startsWith('#') || href.startsWith('javascript:')) return false;
      return /acessibilidade/i.test(textoDoElemento(a));
    });

    return temLink ? [] : [paginaInteira()];
  },
};
