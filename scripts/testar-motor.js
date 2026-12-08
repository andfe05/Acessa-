// Roda a parte 1 do motor (Ysmael) no terminal, sem servidor e sem banco:
// abre a página → axe-core → regras do eMAG → posições → print.
//
// Uso:
//   npm run testar-motor                         (página de exemplo, public/mocks/pagina-exemplo.html)
//   npm run testar-motor -- https://www.pi.gov.br (qualquer endereço)
//
// Salva o resultado em prints/teste-motor.json e o print em prints/teste-motor.png
// (a pasta prints/ não vai para o GitHub).
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { abrirNavegador, abrirPagina } from '../src/motor/index.js';
import { rodarAxe } from '../src/motor/axe.js';
import { rodarEmag } from '../src/motor/emag/index.js';
import { medirPosicoes, tirarPrint } from '../src/motor/print.js';

const caminho = (relativo) => fileURLToPath(new URL(relativo, import.meta.url));
const PAGINA_EXEMPLO = pathToFileURL(caminho('../public/mocks/pagina-exemplo.html')).href;
const PASTA_SAIDA = caminho('../prints/');

const url = process.argv[2] ?? PAGINA_EXEMPLO;
const ORDEM = ['critico', 'serio', 'moderado', 'leve'];

let navegador;
try {
  navegador = await abrirNavegador();
} catch (erro) {
  console.error('Não foi possível abrir o Chromium do Puppeteer:', erro.message);
  console.error('Tente instalar o navegador com: npx puppeteer browsers install chrome');
  process.exit(1);
}

try {
  const inicio = Date.now();
  const etapa = (nome) => console.log(`${((Date.now() - inicio) / 1000).toFixed(1)}s  ${nome}`);

  etapa(`Abrindo ${url}`);
  const page = await abrirPagina(navegador, { url });

  etapa('axe-core...');
  const axe = await rodarAxe(page);

  etapa('eMAG...');
  const emag = await rodarEmag(page);

  etapa('Posições...');
  const problemas = await medirPosicoes(page, [...axe.problemas, ...emag.problemas]);

  etapa('Print...');
  const print = await tirarPrint(page);
  etapa('Pronto.');

  problemas.sort((a, b) => ORDEM.indexOf(a.gravidade) - ORDEM.indexOf(b.gravidade));
  const aprovadas = [...axe.aprovadas, ...emag.aprovadas];

  console.log(
    `\n${problemas.length} regras com problema, ${aprovadas.length} aprovadas. ` +
      `Print: ${print.largura} x ${print.altura} px.\n`,
  );
  for (const p of problemas) {
    const comCaixa = p.ocorrencias.filter((o) => o.caixa).length;
    console.log(
      `  [${p.gravidade.padEnd(8)}] ${p.regra.padEnd(28)} ${String(p.ocorrencias.length).padStart(3)} ocorrência(s), ` +
        `${comCaixa} com caixa · ${p.tituloOriginal}`,
    );
  }
  const emagAprovadas = emag.aprovadas.map((a) => a.regra);
  console.log(`\n  eMAG aprovadas: ${emagAprovadas.length ? emagAprovadas.join(', ') : 'nenhuma'}`);

  await mkdir(PASTA_SAIDA, { recursive: true });
  await writeFile(`${PASTA_SAIDA}teste-motor.png`, print.imagem);
  await writeFile(
    `${PASTA_SAIDA}teste-motor.json`,
    JSON.stringify(
      { url, print: { largura: print.largura, altura: print.altura }, problemas, aprovadas },
      null,
      2,
    ) + '\n',
  );
  console.log('\nSalvo em prints/teste-motor.json e prints/teste-motor.png');
} catch (erro) {
  console.error('\nO teste do motor falhou:', erro.message);
  process.exitCode = 1;
} finally {
  await navegador.close();
}
