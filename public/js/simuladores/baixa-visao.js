// Responsável: Brenda
import { montarPrint } from './print.js';

/** Níveis do seletor (o grupo pode ajustar os valores). */
export const NIVEIS_BAIXA_VISAO = [
  { id: 'leve', nome: 'Leve', desfoquePx: 1.5, contraste: 0.8 },
  { id: 'moderada', nome: 'Moderada', desfoquePx: 3, contraste: 0.6 },
  { id: 'severa', nome: 'Severa', desfoquePx: 6, contraste: 0.4 },
];

/**
 * Monta o simulador dentro do container: o print e um seletor de nível que aplica
 * filter: blur() contrast() na imagem.
 *
 * @param {HTMLElement} container
 * @param {{ screenshot: { url: string, largura: number, altura: number } | null }} analise
 *   Resultado da análise (docs/contrato-analise.md). Use analise.screenshot.
 */
export function iniciarBaixaVisao(container, analise) {
  const controles = document.createElement('div');
  controles.innerHTML = `
    <fieldset class="baixa-visao__niveis" aria-describedby="baixa-visao-ajuda">
      <legend>Nível de simulação</legend>
      <div class="baixa-visao__opcoes"></div>
    </fieldset>
    <p id="baixa-visao-ajuda" class="campo__dica">Os níveis simulam desfoque e redução de contraste na captura.</p>
  `;

  const print = montarPrint(container, analise.screenshot, controles);
  if (!print) return;

  const opcoes = controles.querySelector('.baixa-visao__opcoes');
  const niveis = [{ id: 'normal', nome: 'Visão padrão' }, ...NIVEIS_BAIXA_VISAO];
  for (const nivel of niveis) {
    const rotulo = document.createElement('label');
    const opcao = document.createElement('input');
    opcao.type = 'radio';
    opcao.name = 'baixa-visao-nivel';
    opcao.value = nivel.id;
    opcao.checked = nivel.id === 'normal';
    opcao.addEventListener('change', () => {
      print.style.filter =
        nivel.id === 'normal' ? '' : `blur(${nivel.desfoquePx}px) contrast(${nivel.contraste})`;
    });
    rotulo.append(opcao, nivel.nome);
    opcoes.append(rotulo);
  }
}
