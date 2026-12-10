// Responsável: Ysmael
// Funções de apoio para as regras do eMAG. Como as regras rodam DENTRO da página
// (page.evaluate), elas não enxergam nada deste arquivo diretamente. Por isso
// instalarUtilitarios() é executada na página antes das regras e deixa as funções em
// window.__acessaMais; removerUtilitarios() apaga depois, para não sujar a página.

/** Roda dentro da página. Cria window.__acessaMais com as funções de apoio. */
export function instalarUtilitarios() {
  /** Seletor CSS que encontra só este elemento (usa o id quando existe). */
  function seletorUnico(el) {
    if (el.id && document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1) {
      return `#${CSS.escape(el.id)}`;
    }
    const partes = [];
    let atual = el;
    while (atual && atual !== document.documentElement) {
      const pai = atual.parentElement;
      const tag = atual.tagName.toLowerCase();
      if (!pai) break;
      const irmaos = [...pai.children].filter((i) => i.tagName === atual.tagName);
      partes.unshift(irmaos.length > 1 ? `${tag}:nth-of-type(${irmaos.indexOf(atual) + 1})` : tag);
      if (pai.id && document.querySelectorAll(`#${CSS.escape(pai.id)}`).length === 1) {
        partes.unshift(`#${CSS.escape(pai.id)}`);
        return partes.join(' > ');
      }
      atual = pai;
    }
    return ['html', ...partes].join(' > ');
  }

  /** Trecho do HTML do elemento, com até 300 caracteres. */
  function trecho(el) {
    const html = el.outerHTML;
    return html.length > 300 ? `${html.slice(0, 297)}...` : html;
  }

  /** Ocorrência que representa a página inteira (a caixa fica null no print). */
  // Só o atributo lang interessa aqui: alguns sites enchem a tag <html> de classes, e o
  // trecho ficava enorme e sem utilidade na tela.
  function paginaInteira() {
    const lang = document.documentElement.getAttribute('lang');
    const html = lang === null ? '<html>' : `<html lang="${lang.replace(/"/g, '&quot;')}">`;
    return { seletor: 'html', html };
  }

  /** Ocorrência de um elemento. */
  function ocorrencia(el) {
    return { seletor: seletorUnico(el), html: trecho(el) };
  }

  /** true se o elemento aparece na tela (não está escondido e tem tamanho). */
  function visivel(el) {
    if (!el.getClientRects().length) return false;
    const estilo = getComputedStyle(el);
    return estilo.visibility !== 'hidden' && estilo.display !== 'none';
  }

  /** Texto que identifica um link ou botão: conteúdo, aria-label, title ou alt das imagens. */
  function textoDoElemento(el) {
    const alts = [...el.querySelectorAll('img[alt]')].map((img) => img.alt).join(' ');
    return [el.textContent, el.getAttribute('aria-label'), el.getAttribute('title'), alts]
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  window.__acessaMais = {
    seletorUnico,
    trecho,
    paginaInteira,
    ocorrencia,
    visivel,
    textoDoElemento,
  };
}

/** Roda dentro da página. Apaga window.__acessaMais. */
export function removerUtilitarios() {
  delete window.__acessaMais;
}
