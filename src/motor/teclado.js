// Responsável: Kayk
// Ordem de navegação por teclado. Chamado por analisar() em src/motor/index.js:
//   const itens = await ordemTeclado(page, emag.problemas);   // ItemTeclado[]
//
// Mesma assinatura do ordemTecladoProvisoria(). Os clicáveis que o Tab não alcança vêm da regra
// "emag-teclado" do Ysmael, para a lista de problemas e o mapa do teclado mostrarem os mesmos
// elementos. Se o segundo argumento não for passado, a própria função procura esses elementos.
//
// Devolve UMA lista com os dois tipos de item:
//   - alcançáveis: { ordem: 1, seletor, caixa, alcancavel: true }, na sequência do Tab
//   - clicáveis que o Tab não alcança: { ordem: null, seletor, caixa, alcancavel: false }
// As caixas estão em pixels do print da página inteira (origem no canto superior esquerdo).

const TAB_MAXIMO = 500; // proteção contra páginas sem fim ou armadilhas de foco
const REPETIDOS_MAXIMO = 10; // Tabs seguidos sem elemento novo (ex.: foco dentro de um iframe)
const INALCANCAVEIS_MAXIMO = 200;

/** Injeta na página as funções auxiliares usadas pelos evaluate abaixo. */
async function prepararPagina(page) {
  await page.evaluate(() => {
    window.__kayk = {
      visitados: new Set(),
      seletorCss(el) {
        if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) {
          return '#' + CSS.escape(el.id);
        }
        const partes = [];
        let atual = el;
        while (atual && atual.nodeType === 1 && atual !== document.body && partes.length < 5) {
          let parte = atual.tagName.toLowerCase();
          if (atual.id) {
            partes.unshift(parte + '#' + CSS.escape(atual.id));
            break;
          }
          const pai = atual.parentElement;
          const irmaos = pai
            ? Array.from(pai.children).filter((c) => c.tagName === atual.tagName)
            : [atual];
          if (irmaos.length > 1) parte += ':nth-of-type(' + (irmaos.indexOf(atual) + 1) + ')';
          partes.unshift(parte);
          atual = pai;
        }
        return partes.join(' > ');
      },
      caixa(el) {
        const r = el.getBoundingClientRect();
        return {
          x: Math.round(r.left + window.scrollX),
          y: Math.round(r.top + window.scrollY),
          largura: Math.round(r.width),
          altura: Math.round(r.height),
        };
      },
    };
    window.scrollTo(0, 0);
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  });
}

/** Aperta Tab até o foco voltar ao início e anota cada elemento. */
async function percorrerComTab(page) {
  const itens = [];
  let repetidosSeguidos = 0;

  for (let i = 0; i < TAB_MAXIMO; i++) {
    await page.keyboard.press('Tab');

    const foco = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return { tipo: 'body' };
      if (window.__kayk.visitados.has(el)) return { tipo: 'repetido' };
      window.__kayk.visitados.add(el);
      return {
        tipo: 'elemento',
        seletor: window.__kayk.seletorCss(el),
        caixa: window.__kayk.caixa(el),
      };
    });

    if (foco.tipo === 'body') break; // o foco voltou ao início da página
    if (foco.tipo === 'repetido') {
      repetidosSeguidos += 1;
      if (repetidosSeguidos >= REPETIDOS_MAXIMO) break;
      continue;
    }
    repetidosSeguidos = 0;
    itens.push({
      ordem: itens.length + 1,
      seletor: foco.seletor,
      caixa: foco.caixa,
      alcancavel: true,
    });
  }
  return itens;
}

/** Clicáveis visíveis que o Tab não visitou. Precisa rodar depois de percorrerComTab(). */
function acharInalcancaveis(page) {
  return page.evaluate((limite) => {
    const SELETOR_INTERATIVO = [
      'a[href]',
      'button',
      'input:not([type=hidden])',
      'select',
      'textarea',
      'summary',
      '[onclick]',
      '[role=button]',
      '[role=link]',
      '[role=checkbox]',
      '[role=menuitem]',
      '[role=tab]',
    ].join(',');

    const visitados = Array.from(window.__kayk.visitados);
    const candidatos = new Set(document.querySelectorAll(SELETOR_INTERATIVO));

    // div/span clicáveis só com CSS: pega a "raiz" da região com cursor de mãozinha.
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).cursor !== 'pointer') continue;
      const pai = el.parentElement;
      if (pai && getComputedStyle(pai).cursor === 'pointer') continue;
      candidatos.add(el);
    }

    const visivel = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };

    const itens = [];
    for (const el of candidatos) {
      if (el.disabled || !visivel(el)) continue;
      if (visitados.some((v) => v === el || v.contains(el))) continue;

      // No rádio, o Tab só para em um item do grupo: os outros não contam como erro.
      if (el.type === 'radio' && el.name) {
        const grupo = document.querySelectorAll(
          'input[type=radio][name="' + CSS.escape(el.name) + '"]',
        );
        if (Array.from(grupo).some((r) => visitados.includes(r))) continue;
      }

      itens.push({
        ordem: null,
        seletor: window.__kayk.seletorCss(el),
        caixa: window.__kayk.caixa(el),
        alcancavel: false,
      });
      if (itens.length >= limite) break;
    }
    return itens;
  }, INALCANCAVEIS_MAXIMO);
}

/** Mede (em pixels do print) os elementos que a regra emag-teclado apontou. */
async function inalcancaveisDoEmag(page, emagProblemas) {
  const ocorrencias = emagProblemas.find((p) => p.regra === 'emag-teclado')?.ocorrencias ?? [];
  if (!ocorrencias.length) return [];

  const caixas = await page.evaluate(
    (seletores) =>
      seletores.map((s) => {
        try {
          const el = document.querySelector(s);
          if (!el || el === document.body || el === document.documentElement) return null;
          const caixa = window.__kayk.caixa(el);
          return caixa.largura <= 1 && caixa.altura <= 1 ? null : caixa;
        } catch {
          return null;
        }
      }),
    ocorrencias.map((o) => o.seletor),
  );

  return ocorrencias.map((o, i) => ({
    ordem: null,
    seletor: o.seletor,
    caixa: caixas[i],
    alcancavel: false,
  }));
}

/**
 * @param {import('puppeteer').Page} page
 * @param {import('./index.js').ProblemaMotor[]} [emagProblemas]
 * @returns {Promise<import('./index.js').ItemTeclado[]>}
 */
export async function ordemTeclado(page, emagProblemas) {
  try {
    await prepararPagina(page);
    const alcancaveis = await percorrerComTab(page);
    const inalcancaveis = Array.isArray(emagProblemas)
      ? await inalcancaveisDoEmag(page, emagProblemas)
      : await acharInalcancaveis(page);
    return [...alcancaveis, ...inalcancaveis];
  } catch (erro) {
    // Um problema no simulador (ex.: a página navegou sozinha) não deve derrubar a análise.
    console.warn('Motor: ordemTeclado() falhou:', erro.message);
    return [];
  } finally {
    // Deixa a página como estava: sem foco (some o contorno no print) e rolada ao topo.
    await page
      .evaluate(() => {
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
        window.scrollTo(0, 0);
        delete window.__kayk;
      })
      .catch(() => {});
  }
}