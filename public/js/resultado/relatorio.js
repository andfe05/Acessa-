// Responsável: Clara (feito pelo André, combinado com ela)
// Aba "Relatório" da tela de resultado: baixar o PDF e abrir a versão para imprimir.
// O PDF é gerado pelo servidor a partir de /relatorio.html (GET /api/analises/:id/pdf).
import { enderecoDoPdf } from '/js/api.js';
import { anunciar } from '/js/acessibilidade.js';
import { criar } from './comum.js';

/** Nome do arquivo que o servidor mandou (Content-Disposition), ou um nome padrão. */
function nomeDoArquivo(resposta) {
  const cabecalho = resposta.headers.get('Content-Disposition') ?? '';
  return cabecalho.match(/filename="([^"]+)"/)?.[1] ?? 'relatorio-acessibilidade.pdf';
}

/** Baixa o PDF mostrando o andamento (ele leva alguns segundos para ficar pronto). */
async function baixarPdf(idAnalise, botao, aviso) {
  const textoOriginal = botao.textContent;
  botao.disabled = true;
  botao.textContent = 'Gerando o PDF...';
  aviso.textContent = 'Gerando o PDF. Isso leva alguns segundos.';
  try {
    const resposta = await fetch(enderecoDoPdf(idAnalise));
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.erro ?? 'Não foi possível gerar o PDF. Tente de novo.');
    }
    const arquivo = await resposta.blob();
    const link = criar('a', {
      atributos: { href: URL.createObjectURL(arquivo), download: nomeDoArquivo(resposta) },
    });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    aviso.textContent = 'PDF baixado. Confira a pasta de downloads.';
    anunciar('PDF baixado.');
  } catch (erro) {
    aviso.textContent = erro.message;
  } finally {
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}

/**
 * Monta a aba Relatório.
 * @param {HTMLElement} painel  #painel-relatorio
 * @param {object} analise  Análise "concluida"
 */
export function mostrarAbaRelatorio(painel, analise) {
  const cartao = criar('section', {
    classe: 'cartao relatorio-aba',
    atributos: { 'aria-labelledby': 'relatorio-aba-titulo' },
  });
  cartao.append(
    criar('h2', {
      classe: 'cartao__titulo',
      texto: 'Relatório para compartilhar',
      atributos: { id: 'relatorio-aba-titulo' },
    }),
    criar('p', {
      texto:
        'Um documento com a nota, o resumo por gravidade, o print da página e todos os ' +
        'problemas com a explicação e como corrigir. Bom para mandar para a equipe que cuida ' +
        'do site.',
    }),
  );

  const conteudo = criar('ul', { classe: 'relatorio-aba__itens' });
  for (const texto of [
    'Capa com o site, a data e a nota geral',
    'Notas dos 4 princípios e problemas por gravidade',
    'Print da página analisada',
    `Os ${analise.problemas.length} problemas, do mais grave para o mais leve, com trechos do código`,
  ]) {
    conteudo.append(criar('li', { texto }));
  }

  const acoes = criar('div', { classe: 'acoes' });
  const botaoPdf = criar('button', {
    classe: 'botao',
    texto: 'Baixar relatório em PDF',
    atributos: { type: 'button' },
  });
  const imprimir = criar('a', {
    classe: 'botao botao--secundario',
    texto: 'Abrir versão para imprimir',
    atributos: { href: `/relatorio.html?id=${encodeURIComponent(analise.id)}` },
  });
  acoes.append(botaoPdf, imprimir);

  const aviso = criar('p', { classe: 'relatorio-aba__aviso', atributos: { role: 'status' } });
  botaoPdf.addEventListener('click', () => baixarPdf(analise.id, botaoPdf, aviso));

  cartao.append(conteudo, acoes, aviso);
  painel.replaceChildren(cartao);
}
