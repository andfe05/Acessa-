// Responsável: Ysmael
// eMAG 1.3: Utilizar corretamente os níveis de cabeçalho.
// Falha quando a página não tem nenhum <h1> (ocorrência da página inteira) e em cada título
// que pula nível em relação ao anterior (ex.: de h1 direto para h4).

export default {
  regra: 'emag-niveis-cabecalho',
  recomendacao: '1.3',
  principio: 'perceptivel',
  nivel: 'A', // WCAG 1.3.1 Informações e Relações
  gravidade: 'moderado',
  titulo: 'Títulos fora de ordem',

  /** Roda dentro da página. [] = passou; lista de ocorrências = falhou. */
  verificar() {
    const { paginaInteira, ocorrencia, visivel } = window.__acessaMais;

    const nivelDoTitulo = (el) =>
      /^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : Number(el.getAttribute('aria-level'));

    const titulos = [
      ...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"][aria-level]'),
    ].filter((el) => visivel(el) && nivelDoTitulo(el) >= 1 && nivelDoTitulo(el) <= 6);

    const ocorrencias = [];
    if (!titulos.some((el) => nivelDoTitulo(el) === 1)) {
      ocorrencias.push(paginaInteira());
    }

    let nivelAnterior = 0;
    for (const el of titulos) {
      const nivel = nivelDoTitulo(el);
      if (nivelAnterior && nivel > nivelAnterior + 1) {
        ocorrencias.push(ocorrencia(el));
      }
      nivelAnterior = nivel;
    }
    return ocorrencias;
  },
};
