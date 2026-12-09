// Responsável: Clara (feito pelo André, combinado com ela)
// Botão "Gerar correção com IA" de uma ocorrência: pede a correção à API e mostra o código
// antes e depois, lado a lado, com o botão de copiar.
// Rota: POST /api/analises/:id/correcao (docs/contrato-analise.md)
import { gerarCorrecao } from '/js/api.js';
import { anunciar } from '/js/acessibilidade.js';
import { criar, criarCodigo } from './comum.js';

/** Copia o texto. Usa a API da área de transferência e, se não der, o jeito antigo. */
async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const campo = criar('textarea', { atributos: { readonly: '', 'aria-hidden': 'true' } });
    campo.value = texto;
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.append(campo);
    campo.select();
    const ok = document.execCommand('copy');
    campo.remove();
    return ok;
  }
}

/** Monta o resultado: antes × depois, a frase e o botão de copiar. */
function mostrarResultado(area, { codigoAntes, codigoDepois, explicacao }) {
  const comparacao = criar('div', { classe: 'correcao__comparacao' });
  for (const [titulo, codigo, classe] of [
    ['Antes', codigoAntes, 'correcao__lado--antes'],
    ['Depois', codigoDepois, 'correcao__lado--depois'],
  ]) {
    const lado = criar('div', { classe: `correcao__lado ${classe}` });
    lado.append(
      criar('p', { classe: 'correcao__rotulo', texto: titulo }),
      criarCodigo(codigo, `Código ${titulo.toLowerCase()} da correção`),
    );
    comparacao.append(lado);
  }

  const frase = criar('p', { classe: 'correcao__explicacao' });
  frase.append(criar('strong', { texto: 'O que mudou: ' }), explicacao);

  const acoes = criar('p', { classe: 'correcao__acoes' });
  const botaoCopiar = criar('button', {
    classe: 'botao botao--secundario botao--pequeno',
    texto: 'Copiar código corrigido',
    atributos: { type: 'button' },
  });
  botaoCopiar.addEventListener('click', async () => {
    const ok = await copiar(codigoDepois);
    anunciar(ok ? 'Código corrigido copiado.' : 'Não foi possível copiar. Selecione o código.');
    if (ok) {
      botaoCopiar.textContent = 'Copiado!';
      setTimeout(() => (botaoCopiar.textContent = 'Copiar código corrigido'), 2000);
    }
  });
  acoes.append(botaoCopiar);

  const aviso = criar('p', {
    classe: 'correcao__aviso',
    texto: 'Sugestão gerada por inteligência artificial: confira antes de usar no site.',
  });

  area.replaceChildren(comparacao, frase, acoes, aviso);
  return botaoCopiar;
}

/**
 * Cria o botão "Gerar correção com IA" e a área onde a correção aparece.
 * @param {string} idAnalise
 * @param {{ id: string }} problema
 * @param {{ id: string }} ocorrencia
 * @returns {{ botao: HTMLButtonElement, area: HTMLElement }}  O botão (vai junto das outras
 *   ações) e a área onde a correção aparece (vai embaixo, na largura toda)
 */
export function criarCorrecao(idAnalise, problema, ocorrencia) {
  const botao = criar('button', {
    classe: 'botao botao--pequeno',
    texto: 'Gerar correção com IA',
    atributos: { type: 'button' },
  });
  // A resposta aparece aqui; aria-live avisa o leitor de tela quando chegar.
  const area = criar('div', { classe: 'correcao__area', atributos: { 'aria-live': 'polite' } });

  botao.addEventListener('click', async () => {
    botao.disabled = true;
    botao.textContent = 'Gerando correção...';
    area.setAttribute('aria-busy', 'true');
    area.replaceChildren(
      criar('p', {
        classe: 'correcao__carregando',
        texto: 'A IA está escrevendo a correção. Leva poucos segundos.',
      }),
    );
    try {
      const correcao = await gerarCorrecao(idAnalise, {
        problemaId: problema.id,
        ocorrenciaId: ocorrencia.id,
      });
      const botaoCopiar = mostrarResultado(area, correcao);
      // O botão some (a correção já está na tela); o foco vai para "Copiar", sem se perder.
      botao.remove();
      botaoCopiar.focus();
    } catch (erro) {
      area.replaceChildren(
        criar('p', { classe: 'correcao__erro', texto: erro.message, atributos: { role: 'alert' } }),
      );
      botao.disabled = false;
      botao.textContent = 'Tentar de novo';
    } finally {
      area.removeAttribute('aria-busy');
    }
  });

  return { botao, area };
}
