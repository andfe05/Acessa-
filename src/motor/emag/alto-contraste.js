// Responsável: Ysmael
// eMAG (barra de acessibilidade do Governo Federal): o site deve oferecer uma opção de
// alto contraste. Passa quando há um link, botão ou caixa de seleção que fala em "contraste".

export default {
  regra: 'emag-alto-contraste',
  recomendacao: '1.5',
  principio: 'perceptivel',
  nivel: null, // não há critério da WCAG equivalente
  gravidade: 'moderado',
  titulo: 'Falta a opção de alto contraste',

  /** Roda dentro da página. [] = passou; lista de ocorrências = falhou. */
  verificar() {
    const { paginaInteira, textoDoElemento } = window.__acessaMais;

    const controles = document.querySelectorAll(
      'a, button, [role="button"], [role="switch"], input[type="button"], input[type="checkbox"]',
    );
    const temOpcao = [...controles].some((el) => {
      const rotulo = el.labels ? [...el.labels].map((l) => l.textContent).join(' ') : '';
      return /contraste/i.test(`${textoDoElemento(el)} ${el.value ?? ''} ${rotulo}`);
    });

    return temOpcao ? [] : [paginaInteira()];
  },
};
