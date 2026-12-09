const PROBLEMAS = {
  imagem: ['image-alt', 'Imagem sem descrição', 'critico', 'img'],
  campo: ['label', 'Campo de formulário sem rótulo', 'critico', '#cpf'],
  teclado: ['emag-teclado', 'Elemento clicável que o teclado não alcança', 'critico', '.botao'],
  contraste: ['color-contrast', 'Texto com pouco contraste', 'serio', '.aviso'],
  idioma: ['html-has-lang', 'Idioma da página não informado', 'serio', 'html'],
  pular: ['emag-ir-para-conteudo', 'Falta o link "Ir para o conteúdo"', 'serio', 'html'],
  titulos: ['emag-niveis-cabecalho', 'Títulos pulando de nível', 'moderado', 'h4'],
  contrasteAlto: ['emag-alto-contraste', 'Sem opção de alto contraste', 'moderado', 'html'],
};

const SITES = [
  {
    id: 'site-vila',
    url: 'https://prefeitura-vila-exemplo.example/',
    nome: 'Prefeitura de Vila Exemplo',
    analises: [
      [
        'vila-1',
        '2026-11-10T14:00:00.000Z',
        30,
        ['imagem', 'campo', 'teclado', 'contraste', 'idioma', 'pular', 'titulos', 'contrasteAlto'],
      ],
      [
        'vila-2',
        '2026-11-18T14:00:00.000Z',
        42,
        ['imagem', 'campo', 'teclado', 'contraste', 'pular', 'titulos', 'contrasteAlto'],
      ],
      [
        'vila-3',
        '2026-11-27T14:00:00.000Z',
        55,
        ['campo', 'teclado', 'contraste', 'pular', 'contrasteAlto'],
      ],
      ['vila-4', '2026-12-05T17:36:00.000Z', 61, ['campo', 'contraste', 'pular', 'titulos']],
    ],
  },
  {
    id: 'site-instituto',
    url: 'https://instituto-exemplo.example/',
    nome: 'Instituto Exemplo',
    analises: [
      ['inst-1', '2026-11-12T12:00:00.000Z', 70, ['imagem', 'contraste', 'titulos']],
      ['inst-2', '2026-11-24T12:00:00.000Z', 78, ['contraste', 'titulos']],
      ['inst-3', '2026-12-02T12:00:00.000Z', 88, ['titulos']],
    ],
  },
];

function naoEncontrado(mensagem) {
  const erro = new Error(mensagem);
  erro.status = 404;
  return erro;
}

export const usuarioExemplo = {
  id: 'exemplo',
  nome: 'Usuário de exemplo',
  email: 'exemplo@acessa.example',
};

export function sitesExemplo() {
  return SITES.map(({ id, url, nome, analises }) => {
    const [analiseId, criadaEm, notaGeral] = analises.at(-1);
    return { id, url, nome, ultimaAnalise: { id: analiseId, notaGeral, criadaEm } };
  });
}

export function historicoExemplo(siteId) {
  const site = SITES.find((item) => item.id === siteId);
  if (!site) throw naoEncontrado('Site não encontrado.');
  return {
    site: { id: site.id, url: site.url, nome: site.nome },
    analises: site.analises.map(([id, criadaEm, notaGeral]) => ({ id, notaGeral, criadaEm })),
  };
}

export function analiseExemplo(id) {
  for (const site of SITES) {
    const achada = site.analises.find(([analiseId]) => analiseId === id);
    if (!achada) continue;
    const [, criadaEm, geral, chaves] = achada;
    return {
      id,
      origem: 'url',
      url: site.url,
      status: 'concluida',
      mensagem: null,
      criadaEm,
      nota: { geral },
      problemas: chaves.map((chave, indice) => {
        const [regra, titulo, gravidade, seletor] = PROBLEMAS[chave];
        return {
          id: `p${indice + 1}`,
          regra,
          titulo,
          gravidade,
          ocorrencias: [{ id: `p${indice + 1}-o1`, seletor }],
        };
      }),
    };
  }
  throw naoEncontrado('Análise não encontrada. Confira o endereço da página.');
}
