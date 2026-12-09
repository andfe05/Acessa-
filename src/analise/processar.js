// Responsável: André
// Ciclo de vida de uma análise:
//   criarAnalise()      → grava no banco com status "processando" e põe na fila
//   processarAnalise()  → roda o motor, guarda o print, junta os textos e grava o resultado
//   paraContrato()      → monta a resposta de GET /api/analises/:id (docs/contrato-analise.md)
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { prisma } from '../db.js';
import { analisar } from '../motor/index.js';
import { mensagemDeErro } from './erros.js';
import { enfileirar } from './fila.js';
import { bloquearRedeInterna } from './seguranca.js';
import { carregarRegras, juntarTextos } from './textos.js';

const PASTA_PRINTS_LOCAIS = fileURLToPath(new URL('../../public/prints/', import.meta.url));

/**
 * Cria a análise no banco e coloca o processamento na fila.
 *
 * Se o usuário estiver logado e enviou uma URL, a análise fica ligada ao site dele
 * (tabela Site), para aparecer no histórico (rotas do Igor). O observatório passa o siteId
 * direto (sites sem dono).
 *
 * @param {{
 *   url?: string, html?: string, usuarioId?: string | null, siteId?: string | null,
 *   esperar?: boolean
 * }} entrada  esperar: true espera o motor terminar (usado pelo observatório); por padrão
 *   devolve na hora e o motor roda em segundo plano
 * @returns {Promise<string>} O id da análise
 */
export async function criarAnalise({
  url,
  html,
  usuarioId = null,
  siteId = null,
  esperar = false,
}) {
  if (!siteId && usuarioId && url) {
    const site = await prisma.site.upsert({
      where: { usuarioId_url: { usuarioId, url } },
      update: {},
      create: { usuarioId, url },
    });
    siteId = site.id;
  }

  const analise = await prisma.analise.create({
    data: { origem: url ? 'url' : 'html', url: url ?? null, usuarioId, siteId },
  });

  const tarefa = enfileirar(() => processarAnalise(analise.id, url ? { url } : { html }));
  if (esperar) {
    await tarefa;
  } else {
    // Roda em segundo plano: a rota responde na hora e a tela consulta o status.
    tarefa.catch((erro) => console.error(`Falha ao processar a análise ${analise.id}:`, erro));
  }

  return analise.id;
}

/**
 * Roda o motor e grava o resultado (ou o erro) no banco. Nunca lança erro: qualquer falha
 * vira status "erro" com a mensagem em português.
 *
 * @param {string} id
 * @param {{ url?: string, html?: string }} entrada
 */
export async function processarAnalise(id, entrada) {
  const inicio = Date.now();
  try {
    const motor = await analisar(entrada, { bloquearRedeInterna: bloquearRedeInterna() });

    const screenshot = {
      url: await guardarPrint(id, motor.print.imagem),
      largura: motor.print.largura,
      altura: motor.print.altura,
    };
    const problemas = juntarTextos(motor.problemas, await carregarRegras());

    await comNovasTentativas(() =>
      prisma.analise.update({
        where: { id },
        data: {
          status: 'concluida',
          mensagem: null,
          duracaoMs: motor.duracaoMs,
          notaGeral: motor.nota.geral,
          resultado: {
            nota: motor.nota,
            resumo: motor.resumo,
            screenshot,
            problemas,
            leitorDeTela: motor.leitorDeTela,
            ordemTeclado: motor.ordemTeclado,
          },
        },
      }),
    );
  } catch (erro) {
    await comNovasTentativas(() =>
      prisma.analise.update({
        where: { id },
        data: { status: 'erro', mensagem: mensagemDeErro(erro), duracaoMs: Date.now() - inicio },
      }),
    ).catch((erroBanco) =>
      console.error(`Não foi possível gravar o erro da análise ${id}:`, erroBanco),
    );
  }
}

/**
 * Tenta de novo (até 3 vezes, esperando 1, 2 e 4 s) quando o banco falha por um momento,
 * por exemplo sem vaga de conexão. Assim uma análise que já terminou não se perde na hora
 * de salvar.
 * @template T
 * @param {() => Promise<T>} acao
 * @returns {Promise<T>}
 */
async function comNovasTentativas(acao) {
  for (let tentativa = 0; ; tentativa++) {
    try {
      return await acao();
    } catch (erro) {
      if (tentativa >= 3) throw erro;
      await new Promise((resolver) => setTimeout(resolver, 1000 * 2 ** tentativa));
    }
  }
}

/**
 * Guarda o print e devolve o endereço da imagem.
 *
 * Com STORAGE_URL e STORAGE_KEY no .env, envia ao Supabase Storage (src/storage.js, do Igor).
 * Sem elas, ou se o Storage falhar, salva em public/prints/ (pasta fora do Git) e devolve
 * "/prints/<id>.png". Assim dá para desenvolver sem Storage.
 *
 * @param {string} id
 * @param {Uint8Array} imagem  PNG
 * @returns {Promise<string>}
 */
async function guardarPrint(id, imagem) {
  if (process.env.STORAGE_URL && process.env.STORAGE_KEY) {
    try {
      // Importado só aqui: o storage.js quebra ao carregar se as variáveis não existirem.
      const { salvarPrint } = await import('../storage.js');
      return await salvarPrint(id, imagem);
    } catch (erro) {
      console.error(`Storage falhou para a análise ${id}; salvando o print no disco.`, erro);
    }
  }
  await mkdir(PASTA_PRINTS_LOCAIS, { recursive: true });
  await writeFile(`${PASTA_PRINTS_LOCAIS}${id}.png`, imagem);
  return `/prints/${id}.png`;
}

/**
 * Monta a resposta de GET /api/analises/:id a partir da linha do banco.
 * Enquanto não estiver "concluida", os campos do resultado vêm null (contrato).
 *
 * @param {import('@prisma/client').Analise} analise
 */
export function paraContrato(analise) {
  const r = analise.status === 'concluida' ? analise.resultado : null;
  return {
    id: analise.id,
    origem: analise.origem,
    url: analise.url,
    status: analise.status,
    mensagem: analise.status === 'erro' ? analise.mensagem : null,
    criadaEm: analise.criadaEm.toISOString(),
    duracaoMs: analise.status === 'processando' ? null : analise.duracaoMs,
    nota: r?.nota ?? null,
    resumo: r?.resumo ?? null,
    screenshot: r?.screenshot ?? null,
    problemas: r?.problemas ?? null,
    leitorDeTela: r?.leitorDeTela ?? null,
    ordemTeclado: r?.ordemTeclado ?? null,
  };
}

/** Uma análise "processando" há mais tempo que isso com certeza foi interrompida. */
const IDADE_INTERROMPIDA_MS = 30 * 60 * 1000;

/** Até quanto tempo depois de criada uma análise de URL ainda é retomada ao reiniciar. */
const IDADE_MAXIMA_RETOMAR_MS = 20 * 60 * 1000;

/**
 * A fila fica na memória: se o servidor reiniciar no meio de uma análise, ela ficaria
 * "processando" para sempre. Esta função marca como "erro" as que estão "processando" há
 * mais de 30 minutos (uma análise leva no máximo 2). Roda a cada 5 minutos, para o caso raro
 * de uma análise travar sem o servidor reiniciar; o reinício é tratado por
 * retomarInterrompidas().
 *
 * Só as antigas, e não todas: no deploy, o servidor novo sobe enquanto o antigo ainda
 * termina as análises dele, e elas não podem ser marcadas como erro.
 *
 * @returns {Promise<number>} Quantas foram marcadas
 */
export async function marcarInterrompidas() {
  const { count } = await prisma.analise.updateMany({
    where: {
      status: 'processando',
      criadaEm: { lt: new Date(Date.now() - IDADE_INTERROMPIDA_MS) },
    },
    data: {
      status: 'erro',
      mensagem: 'A análise foi interrompida porque o servidor reiniciou. Tente de novo.',
    },
  });
  return count;
}

/**
 * Ao subir o servidor: cuida das análises que ficaram "processando" porque o servidor
 * reiniciou no meio delas (a fila fica na memória e se perde; acontece a cada deploy e, no
 * computador, a cada arquivo salvo com o npm run dev).
 *
 * - Análise de URL recente: volta para a fila e roda de novo. A pessoa só espera mais um
 *   pouco; a tela continua consultando e o resultado aparece normalmente.
 * - Análise de HTML colado: vira erro, porque o HTML não fica guardado no banco.
 * - Análise muito antiga: vira erro.
 *
 * No deploy, o servidor novo pode subir enquanto o antigo ainda termina uma análise; aí ela
 * roda duas vezes, sem problema (as duas gravam um resultado completo).
 *
 * @returns {Promise<{ retomadas: number, comErro: number }>}
 */
export async function retomarInterrompidas() {
  const presas = await prisma.analise.findMany({
    where: { status: 'processando' },
    select: { id: true, origem: true, url: true, criadaEm: true },
    orderBy: { criadaEm: 'asc' },
  });

  let retomadas = 0;
  let comErro = 0;
  for (const analise of presas) {
    const recente = Date.now() - analise.criadaEm.getTime() < IDADE_MAXIMA_RETOMAR_MS;
    if (analise.origem === 'url' && analise.url && recente) {
      enfileirar(() => processarAnalise(analise.id, { url: analise.url })).catch((erro) =>
        console.error(`Falha ao retomar a análise ${analise.id}:`, erro),
      );
      retomadas++;
    } else {
      await prisma.analise.update({
        where: { id: analise.id },
        data: {
          status: 'erro',
          mensagem:
            analise.origem === 'html'
              ? 'A análise foi interrompida porque o servidor reiniciou. Cole o código HTML de novo.'
              : 'A análise foi interrompida porque o servidor reiniciou. Tente de novo.',
        },
      });
      comErro++;
    }
  }
  return { retomadas, comErro };
}
