// Responsável: André
// Reanalisa os sites do observatório (conteudo/observatorio.json) e grava no banco.
// Precisa do DATABASE_URL no .env.
//
// Uso:
//   npm run atualizar-observatorio                          (todos os sites)
//   npm run atualizar-observatorio -- prefeitura-teresina ufpi   (só estes)
import 'dotenv/config';

import { prisma } from '../src/db.js';
import { atualizarObservatorio, carregarLista, montarRanking } from '../src/observatorio.js';

const ids = process.argv.slice(2);
const inicio = Date.now();
const segundos = () => `${Math.round((Date.now() - inicio) / 1000)}s`.padStart(5);

try {
  const { sites } = await carregarLista();
  const desconhecidos = ids.filter((id) => !sites.some((s) => s.id === id));
  if (desconhecidos.length) {
    console.error(`Ids que não estão na lista: ${desconhecidos.join(', ')}`);
    process.exit(1);
  }

  const total = ids.length || sites.length;
  console.log(`Analisando ${total} site(s). Isso leva alguns minutos...\n`);

  let feitos = 0;
  const resultados = await atualizarObservatorio({
    ids,
    aoTerminarSite: (r) => {
      feitos++;
      const situacao = r.status === 'concluida' ? `nota ${r.nota}` : `ERRO: ${r.mensagem}`;
      console.log(`${segundos()}  [${feitos}/${total}] ${r.nome}: ${situacao}`);
    },
  });

  const ok = resultados.filter((r) => r.status === 'concluida').length;
  console.log(
    `\nPronto: ${ok} de ${resultados.length} site(s) analisado(s) em ${segundos().trim()}.`,
  );

  const ranking = await montarRanking();
  console.log('\nRanking:');
  for (const s of ranking.sites) {
    const posicao = s.posicao ? `${s.posicao}º`.padStart(4) : '   -';
    const nota = s.nota === null ? 'sem nota' : String(s.nota).padStart(3);
    console.log(`${posicao}  ${nota}  ${s.nome}`);
  }
} catch (erro) {
  console.error('\nNão foi possível atualizar o observatório:', erro.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
