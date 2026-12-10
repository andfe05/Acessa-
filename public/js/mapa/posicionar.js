// Responsável: Brenda

function areaSobreposta(a, b) {
  const largura = Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x);
  const altura = Math.min(a.y + a.altura, b.y + b.altura) - Math.max(a.y, b.y);
  return Math.max(0, largura) * Math.max(0, altura);
}

/** Posiciona números absolutos em relação às caixas sem alterar a geometria das caixas. */
export function posicionarNumeros(superficie, marcas) {
  const base = superficie.getBoundingClientRect();
  if (!base.width || !base.height) return;

  const medidas = [];
  for (const { caixa, numero } of marcas) {
    if (caixa.hidden) continue;
    const alvo = caixa.getBoundingClientRect();
    const { width: largura, height: altura } = numero.getBoundingClientRect();
    if (!largura || !altura) continue;
    medidas.push({
      numero,
      largura,
      altura,
      caixa: {
        x: alvo.left - base.left,
        y: alvo.top - base.top,
        largura: alvo.width,
        altura: alvo.height,
      },
    });
  }

  const ocupados = [];
  for (const { caixa, largura, altura } of medidas) {
    const meio = caixa.y + (caixa.altura - altura) / 2;
    const direita = caixa.x + caixa.largura;
    const baseDaCaixa = caixa.y + caixa.altura;
    const candidatos = [
      [caixa.x - largura - 4, meio],
      [caixa.x, caixa.y - altura - 4],
      [caixa.x, baseDaCaixa + 4],
      [direita + 4, meio],
      [direita - largura, caixa.y - altura - 4],
      [direita - largura, baseDaCaixa + 4],
    ];
    const limiteX = Math.max(0, base.width - largura);
    const limiteY = Math.max(0, base.height - altura);
    let melhor;
    let menorSobreposicaoNumeros = Infinity;
    let menorSobreposicaoCaixas = Infinity;

    // Prioriza separar os números antes de evitar a área das caixas.
    for (const [x, y] of candidatos) {
      const posicao = {
        x: Math.min(Math.max(x, 0), limiteX),
        y: Math.min(Math.max(y, 0), limiteY),
        largura,
        altura,
      };
      const areaNumeros = ocupados.reduce(
        (total, atual) => total + areaSobreposta(posicao, atual),
        0,
      );
      if (areaNumeros > menorSobreposicaoNumeros) continue;
      const areaCaixas = medidas.reduce(
        (total, atual) => total + areaSobreposta(posicao, atual.caixa),
        0,
      );
      if (areaNumeros === menorSobreposicaoNumeros && areaCaixas >= menorSobreposicaoCaixas)
        continue;
      melhor = posicao;
      menorSobreposicaoNumeros = areaNumeros;
      menorSobreposicaoCaixas = areaCaixas;
      if (areaNumeros === 0 && areaCaixas === 0) break;
    }

    ocupados.push(melhor);
  }

  // As medidas foram lidas antes de mover qualquer número.
  for (const [indice, { caixa, numero }] of medidas.entries()) {
    const { x, y } = ocupados[indice];
    const esquerda = `${x - caixa.x}px`;
    const topo = `${y - caixa.y}px`;
    if (numero.style.left !== esquerda) numero.style.left = esquerda;
    if (numero.style.top !== topo) numero.style.top = topo;
  }
}
