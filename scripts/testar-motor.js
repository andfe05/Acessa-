// Confere se o ambiente do motor funciona: abre a página de exemplo com o Puppeteer,
// roda a axe-core (WCAG 2.1 A e AA) e mostra quantas violações encontrou.
// Uso: npm run testar-motor
import { AxePuppeteer } from '@axe-core/puppeteer';
import { pathToFileURL, fileURLToPath } from 'node:url';

import { abrirNavegador, abrirPagina } from '../src/motor/index.js';
import { TAGS_WCAG } from '../src/motor/axe.js';

const PAGINA = fileURLToPath(new URL('../public/mocks/pagina-exemplo.html', import.meta.url));

let navegador;
try {
  navegador = await abrirNavegador();
} catch (erro) {
  console.error('Não foi possível abrir o Chromium do Puppeteer:', erro.message);
  console.error('Tente instalar o navegador com: npx puppeteer browsers install chrome');
  process.exit(1);
}

try {
  console.log('Abrindo public/mocks/pagina-exemplo.html no Chromium...');
  const page = await abrirPagina(navegador, { url: pathToFileURL(PAGINA).href });

  console.log('Rodando a axe-core...');
  const resultado = await new AxePuppeteer(page).withTags(TAGS_WCAG).analyze();

  const total = resultado.violations.reduce((soma, v) => soma + v.nodes.length, 0);
  console.log(
    `\n${resultado.violations.length} regras violadas (${total} ocorrências), ` +
      `${resultado.passes.length} regras aprovadas.\n`,
  );
  for (const v of resultado.violations) {
    console.log(`  - ${v.id} [${v.impact}] ${v.nodes.length} ocorrência(s): ${v.help}`);
  }
  console.log('\nTudo certo: o Puppeteer e a axe-core estão funcionando.');
} catch (erro) {
  console.error('\nO teste do motor falhou:', erro.message);
  process.exitCode = 1;
} finally {
  await navegador.close();
}
