import { Sentido } from '@sinaleiro/types/enums';

export interface EstacaoSeed {
  nome: string;
  latitude: number;
  longitude: number;
}

export interface EstacaoMetrorecCatalogo extends EstacaoSeed {
  sigla: string;
  pictograma: string;
  integracaoSei: boolean;
  linhas: string[];
}

export interface LinhaSeed {
  nome: string;
  cor: string;
  sentidos: Sentido[];
  estacoes: EstacaoSeed[];
  percursoCompleto: string[];
}

const LINHA_CENTRO_1 = 'Linha Centro - Ramal Camaragibe';
const LINHA_CENTRO_2 = 'Linha Centro - Ramal Jaboatão';
const LINHA_SUL = 'Linha Sul';
const LINHA_VLT_CABO = 'Linha Diesel (VLT) - Ramal Cabo';
const LINHA_VLT_CURADO = 'Linha Diesel (VLT) - Ramal Curado';

export const ESTACOES_METROREC_COMPLETO: EstacaoMetrorecCatalogo[] = [
  // Tronco Comum Linha Centro (Recife -> Coqueiral)
  {
    nome: 'Recife',
    sigla: 'REC',
    pictograma: 'estacao-recife',
    latitude: -8.069174,
    longitude: -34.885366,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2, LINHA_SUL],
  },
  {
    nome: 'Joana Bezerra',
    sigla: 'JBE',
    pictograma: 'estacao-joana-bezerra',
    latitude: -8.07321,
    longitude: -34.895395,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2, LINHA_SUL],
  },
  {
    nome: 'Afogados',
    sigla: 'AFO',
    pictograma: 'estacao-afogados',
    latitude: -8.077284,
    longitude: -34.906295,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Ipiranga',
    sigla: 'IPI',
    pictograma: 'estacao-ipiranga',
    latitude: -8.07774,
    longitude: -34.913338,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Mangueira',
    sigla: 'MAN',
    pictograma: 'estacao-mangueira',
    latitude: -8.079342,
    longitude: -34.921178,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Santa Luzia',
    sigla: 'SLU',
    pictograma: 'estacao-santa-luzia',
    latitude: -8.084165,
    longitude: -34.930133,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Werneck',
    sigla: 'WER',
    pictograma: 'estacao-werneck',
    latitude: -8.085989,
    longitude: -34.936245,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Barro',
    sigla: 'BAR',
    pictograma: 'estacao-barro',
    latitude: -8.088879,
    longitude: -34.9458,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Tejipió',
    sigla: 'TEJ',
    pictograma: 'estacao-tejipio',
    latitude: -8.090355,
    longitude: -34.956641,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },
  {
    nome: 'Coqueiral',
    sigla: 'COQ',
    pictograma: 'estacao-coqueiral',
    latitude: -8.091437,
    longitude: -34.964716,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_CENTRO_2],
  },

  // Ramal Camaragibe (Centro - 1)
  {
    nome: 'Alto do Céu',
    sigla: 'ACE',
    pictograma: 'estacao-alto-do-ceu',
    latitude: -8.084802,
    longitude: -34.975005,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1],
  },
  {
    nome: 'Curado',
    sigla: 'CUR',
    pictograma: 'estacao-curado',
    latitude: -8.075964,
    longitude: -34.978799,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_1, LINHA_VLT_CURADO],
  },
  {
    nome: 'Rodoviária',
    sigla: 'ROD',
    pictograma: 'estacao-rodoviaria',
    latitude: -8.064156,
    longitude: -34.980971,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1],
  },
  {
    nome: 'Cosme e Damião',
    sigla: 'CDA',
    pictograma: 'estacao-cosme-e-damiao',
    latitude: -8.036424,
    longitude: -34.988552,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1],
  },
  {
    nome: 'Camaragibe',
    sigla: 'CAM',
    pictograma: 'estacao-camaragibe',
    latitude: -8.024629,
    longitude: -34.995325,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_1],
  },

  // Ramal Jaboatão (Centro - 2)
  {
    nome: 'Cavaleiro',
    sigla: 'CAV',
    pictograma: 'estacao-cavaleiro',
    latitude: -8.093976,
    longitude: -34.972777,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_2],
  },
  {
    nome: 'Floriano',
    sigla: 'FLO',
    pictograma: 'estacao-floriano',
    latitude: -8.106947,
    longitude: -34.99306,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_2],
  },
  {
    nome: 'Engenho Velho',
    sigla: 'EVE',
    pictograma: 'estacao-engenho-velho',
    latitude: -8.108018,
    longitude: -35.005161,
    integracaoSei: false,
    linhas: [LINHA_CENTRO_2],
  },
  {
    nome: 'Jaboatão',
    sigla: 'JAB',
    pictograma: 'estacao-jaboatao',
    latitude: -8.111132,
    longitude: -35.015257,
    integracaoSei: true,
    linhas: [LINHA_CENTRO_2],
  },

  // Linha Sul (trecho exclusivo Largo da Paz -> Cajueiro Seco)
  {
    nome: 'Largo da Paz',
    sigla: 'LPA',
    pictograma: 'estacao-largo-da-paz',
    latitude: -8.081525,
    longitude: -34.904899,
    integracaoSei: true,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Imbiribeira',
    sigla: 'IMB',
    pictograma: 'estacao-imbiribeira',
    latitude: -8.090205,
    longitude: -34.907513,
    integracaoSei: false,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Antônio Falcão',
    sigla: 'AFA',
    pictograma: 'estacao-antonio-falcao',
    latitude: -8.109892,
    longitude: -34.909084,
    integracaoSei: false,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Shopping',
    sigla: 'SHO',
    pictograma: 'estacao-shopping',
    latitude: -8.116201,
    longitude: -34.910554,
    integracaoSei: false,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Tancredo Neves',
    sigla: 'TNE',
    pictograma: 'estacao-tancredo-neves',
    latitude: -8.122267,
    longitude: -34.911822,
    integracaoSei: true,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Aeroporto',
    sigla: 'AER',
    pictograma: 'estacao-aeroporto',
    latitude: -8.134174,
    longitude: -34.914666,
    integracaoSei: true,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Porta Larga',
    sigla: 'PLA',
    pictograma: 'estacao-porta-larga',
    latitude: -8.147063,
    longitude: -34.917615,
    integracaoSei: false,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Monte dos Guararapes',
    sigla: 'MGU',
    pictograma: 'estacao-monte-dos-guararapes',
    latitude: -8.154462,
    longitude: -34.92019,
    integracaoSei: false,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Prazeres',
    sigla: 'PRA',
    pictograma: 'estacao-prazeres',
    latitude: -8.161103,
    longitude: -34.92677,
    integracaoSei: true,
    linhas: [LINHA_SUL],
  },
  {
    nome: 'Cajueiro Seco',
    sigla: 'CSE',
    pictograma: 'estacao-cajueiro-seco',
    latitude: -8.168399,
    longitude: -34.934078,
    integracaoSei: true,
    linhas: [LINHA_SUL, LINHA_VLT_CABO, LINHA_VLT_CURADO],
  },

  // Linha Sul VLT - Ramal Cabo
  {
    nome: 'Ângelo de Souza',
    sigla: 'ASO',
    pictograma: 'estacao-angelo-de-souza',
    latitude: -8.194702,
    longitude: -34.956586,
    integracaoSei: false,
    linhas: [LINHA_VLT_CABO],
  },
  {
    nome: 'Pontezinha',
    sigla: 'PON',
    pictograma: 'estacao-pontezinha',
    latitude: -8.221773,
    longitude: -34.965369,
    integracaoSei: false,
    linhas: [LINHA_VLT_CABO],
  },
  {
    nome: 'Ponte dos Carvalhos',
    sigla: 'PCA',
    pictograma: 'estacao-ponte-dos-carvalhos',
    latitude: -8.245448,
    longitude: -34.977249,
    integracaoSei: false,
    linhas: [LINHA_VLT_CABO],
  },
  {
    nome: 'Santo Inácio',
    sigla: 'SIN',
    pictograma: 'estacao-santo-inacio',
    latitude: -8.279834,
    longitude: -35.023922,
    integracaoSei: false,
    linhas: [LINHA_VLT_CABO],
  },
  {
    nome: 'Cabo',
    sigla: 'CAB',
    pictograma: 'estacao-cabo',
    latitude: -8.286381,
    longitude: -35.036463,
    integracaoSei: true,
    linhas: [LINHA_VLT_CABO],
  },

  // Linha Oeste VLT - Ramal Curado
  {
    nome: 'Marcos Freire',
    sigla: 'MFR',
    pictograma: 'estacao-marcos-freire',
    latitude: -8.138368,
    longitude: -34.968058,
    integracaoSei: false,
    linhas: [LINHA_VLT_CURADO],
  },
  {
    nome: 'Jorge Lins',
    sigla: 'JLI',
    pictograma: 'estacao-jorge-lins',
    latitude: -8.106143,
    longitude: -34.98341,
    integracaoSei: false,
    linhas: [LINHA_VLT_CURADO],
  },
];

function selecionarEstacoesSeed(nomes: string[]): EstacaoSeed[] {
  const porNome = new Map(ESTACOES_METROREC_COMPLETO.map((e) => [e.nome, e]));
  return nomes.map((nome) => {
    const estacao = porNome.get(nome);
    if (!estacao) {
      throw new Error(`Estação não encontrada no catálogo Metrorec: ${nome}`);
    }
    return {
      nome: estacao.nome,
      latitude: estacao.latitude,
      longitude: estacao.longitude,
    };
  });
}

const TRONCO_CENTRO = [
  'Recife',
  'Joana Bezerra',
  'Afogados',
  'Ipiranga',
  'Mangueira',
  'Santa Luzia',
  'Werneck',
  'Barro',
  'Tejipió',
  'Coqueiral',
];

const RAMAL_CAMARAGIBE = [
  'Alto do Céu',
  'Curado',
  'Rodoviária',
  'Cosme e Damião',
  'Camaragibe',
];

const RAMAL_JABOATAO = [
  'Cavaleiro',
  'Floriano',
  'Engenho Velho',
  'Jaboatão',
];

const TRECHO_EXCLUSIVO_SUL = [
  'Largo da Paz',
  'Imbiribeira',
  'Antônio Falcão',
  'Shopping',
  'Tancredo Neves',
  'Aeroporto',
  'Porta Larga',
  'Monte dos Guararapes',
  'Prazeres',
  'Cajueiro Seco',
];

const TRECHO_EXCLUSIVO_VLT_CABO = [
  'Ângelo de Souza',
  'Pontezinha',
  'Ponte dos Carvalhos',
  'Santo Inácio',
  'Cabo',
];

const TRECHO_EXCLUSIVO_VLT_CURADO = [
  'Marcos Freire',
  'Jorge Lins',
];

export const METROREC_DATA: LinhaSeed[] = [
  {
    nome: LINHA_CENTRO_1,
    cor: '#F37021',
    sentidos: [Sentido.RECIFE, Sentido.CAMARAGIBE],
    estacoes: selecionarEstacoesSeed([...TRONCO_CENTRO, ...RAMAL_CAMARAGIBE]),
    percursoCompleto: [...TRONCO_CENTRO, ...RAMAL_CAMARAGIBE],
  },
  {
    nome: LINHA_CENTRO_2,
    cor: '#E31C23',
    sentidos: [Sentido.RECIFE, Sentido.JABOATAO],
    estacoes: selecionarEstacoesSeed(RAMAL_JABOATAO),
    percursoCompleto: [...TRONCO_CENTRO, ...RAMAL_JABOATAO],
  },
  {
    nome: LINHA_SUL,
    cor: '#0054A6',
    sentidos: [Sentido.RECIFE, Sentido.CAJUEIRO_SECO],
    estacoes: selecionarEstacoesSeed(TRECHO_EXCLUSIVO_SUL),
    percursoCompleto: ['Recife', 'Joana Bezerra', ...TRECHO_EXCLUSIVO_SUL],
  },
  {
    nome: LINHA_VLT_CABO,
    cor: '#00A651',
    sentidos: [Sentido.RECIFE, Sentido.CABO],
    estacoes: selecionarEstacoesSeed(TRECHO_EXCLUSIVO_VLT_CABO),
    percursoCompleto: ['Cajueiro Seco', ...TRECHO_EXCLUSIVO_VLT_CABO],
  },
  {
    nome: LINHA_VLT_CURADO,
    cor: '#6B7280',
    sentidos: [Sentido.CURADO, Sentido.CAJUEIRO_SECO],
    estacoes: selecionarEstacoesSeed(TRECHO_EXCLUSIVO_VLT_CURADO),
    percursoCompleto: ['Cajueiro Seco', ...TRECHO_EXCLUSIVO_VLT_CURADO, 'Curado'],
  },
];
