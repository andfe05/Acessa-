// Responsável: Alice
// Abas acessíveis (padrão ARIA "tabs"): clique, setas esquerda/direita, Home e End.
// Estilo em css/componentes.css. Exemplo de HTML em /componentes.html.
//
// <div class="abas" data-abas>
//   <div class="abas__lista" role="tablist" aria-label="Seções do resultado">
//     <button class="abas__aba" role="tab" id="aba-resumo" aria-controls="painel-resumo"
//             aria-selected="true">Resumo</button>
//     ...
//   </div>
//   <div class="abas__painel" role="tabpanel" id="painel-resumo" aria-labelledby="aba-resumo"
//        tabindex="0">...</div>
// </div>

/** Liga as abas de todos os elementos com data-abas dentro da raiz. */
export function iniciarAbas(raiz = document) {
  for (const grupo of raiz.querySelectorAll('[data-abas]:not([data-abas-pronto])')) {
    grupo.dataset.abasPronto = '';
    const abas = [...grupo.querySelectorAll('[role="tab"]')];
    if (!abas.length) continue;

    const selecionar = (abaEscolhida, focar) => {
      for (const aba of abas) {
        const ativa = aba === abaEscolhida;
        aba.setAttribute('aria-selected', String(ativa));
        aba.tabIndex = ativa ? 0 : -1;
        const painel = document.getElementById(aba.getAttribute('aria-controls'));
        if (painel) painel.hidden = !ativa;
      }
      if (focar) abaEscolhida.focus();
    };

    for (const aba of abas) {
      aba.type = 'button';
      aba.addEventListener('click', () => selecionar(aba, false));
      aba.addEventListener('keydown', (evento) => {
        const i = abas.indexOf(aba);
        const alvo = {
          ArrowRight: abas[(i + 1) % abas.length],
          ArrowLeft: abas[(i - 1 + abas.length) % abas.length],
          Home: abas[0],
          End: abas[abas.length - 1],
        }[evento.key];
        if (alvo) {
          evento.preventDefault();
          selecionar(alvo, true);
        }
      });
    }

    selecionar(abas.find((a) => a.getAttribute('aria-selected') === 'true') ?? abas[0], false);
  }
}

iniciarAbas();
