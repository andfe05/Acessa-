// Responsável: Brenda
import { criarComparacao, montarPrint } from './print.js';

/** Níveis do seletor (o grupo pode ajustar os valores). */
export const NIVEIS_BAIXA_VISAO = [
  {
    id: 'leve',
    nome: 'Leve',
    desfoquePx: 1.5,
    contraste: 0.8,
    explicacao: 'Desfoque leve e pequena redução de contraste.',
  },
  {
    id: 'moderada',
    nome: 'Moderada',
    desfoquePx: 3,
    contraste: 0.6,
    explicacao: 'Desfoque moderado e contraste reduzido.',
  },
  {
    id: 'severa',
    nome: 'Severa',
    desfoquePx: 6,
    contraste: 0.4,
    explicacao: 'Desfoque intenso e forte redução de contraste.',
  },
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
    <p id="baixa-visao-ajuda" class="campo__dica">Observe se textos e botões continuam legíveis com desfoque e contraste reduzido.</p>
    <p class="simulador__explicacao" role="status"></p>
  `;

  const print = montarPrint(container, analise.screenshot, controles);
  if (!print) return;

  const opcoes = controles.querySelector('.baixa-visao__opcoes');
  const explicacao = controles.querySelector('.simulador__explicacao');
  const normal = {
    id: 'normal',
    nome: 'Visão padrão',
    explicacao: 'Escolha um nível de simulação.',
  };
  let escolhido = normal;
  const comparacao = criarComparacao((original) => {
    print.style.filter =
      original || escolhido === normal
        ? ''
        : `blur(${escolhido.desfoquePx}px) contrast(${escolhido.contraste})`;
  });
  controles.append(comparacao.elemento);

  function atualizar(nivel) {
    escolhido = nivel;
    explicacao.textContent = nivel.explicacao;
    comparacao.atualizar(nivel !== normal);
  }

  for (const nivel of [normal, ...NIVEIS_BAIXA_VISAO]) {
    const rotulo = document.createElement('label');
    const opcao = document.createElement('input');
    opcao.type = 'radio';
    opcao.name = 'baixa-visao-nivel';
    opcao.value = nivel.id;
    opcao.checked = nivel.id === 'normal';
    opcao.addEventListener('change', () => atualizar(nivel));
    rotulo.append(opcao, nivel.nome);
    opcoes.append(rotulo);
  }
  atualizar(normal);
}
