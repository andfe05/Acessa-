// Responsável: Ysmael
// eMAG 1.5: Fornecer âncoras para ir direto a um bloco de conteúdo.
// Passa quando, entre os primeiros links da página, há um link interno (href="#...") cujo
// texto fala de "conteúdo" ou "principal" e que leva a um elemento que existe.
// Falha de dois jeitos:
//   - não existe esse link → ocorrência da página inteira;
//   - o link existe, mas o destino não existe (link quebrado) → ocorrência no próprio link.

export default {
  regra: 'emag-ir-para-conteudo',
  recomendacao: '1.5',
  principio: 'operavel',
  nivel: 'A', // WCAG 2.4.1 Ignorar Blocos
  gravidade: 'serio',
  titulo: 'Falta o link "Ir para o conteúdo"',

  /** Roda dentro da página. [] = passou; lista de ocorrências = falhou. */
  verificar() {
    const { paginaInteira, ocorrencia, textoDoElemento } = window.__acessaMais;

    const destinoExiste = (a) => {
      let id = a.getAttribute('href').trim().slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // href com % inválido: usa como está
      }
      return Boolean(document.getElementById(id) ?? document.getElementsByName(id)[0]);
    };

    const candidatos = [...document.querySelectorAll('a[href]')].slice(0, 5).filter((a) => {
      const href = a.getAttribute('href').trim();
      return (
        href.startsWith('#') &&
        href.length > 1 &&
        /conte[uú]do|principal|content|main/i.test(textoDoElemento(a))
      );
    });

    if (candidatos.some(destinoExiste)) return [];
    if (candidatos.length) return candidatos.map(ocorrencia); // link quebrado
    return [paginaInteira()];
  },
};
