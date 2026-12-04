import type { TrechoViaSingela } from '@sinaleiro/types';
import { apiFetch } from './client';
import type {
  StatusEstacao,
  StatusLinha,
  StatusTrem,
} from './types';

export interface EstacaoMapa {
  id: number;
  nome: string;
  latitude: number;
  longitude: number;
  linha_id: number;
  ordem?: number;
  sentidos_disponiveis?: string[];
  status_efetivo: StatusEstacao | string;
  confianca_efetiva?: number;
}

export interface TremMapa {
  id: string;
  linha_id: number;
  sentido: string;
  id_vagao: string | null;
  status_efetivo: StatusTrem | string;
  latitude?: number | null;
  longitude?: number | null;
  estacao_atual_id?: number | null;
  ultimo_avistamento_em?: string | null;
  confianca_efetiva?: number;
}

export interface LinhaMapa {
  id: number;
  nome: string;
  cor: string;
  status_efetivo: StatusLinha | string;
  confianca_efetiva?: number;
  trecho_via_singela?: TrechoViaSingela | null;
  sentidos: string[];
  estacoes: EstacaoMapa[];
  trens: TremMapa[];
}

export interface MapaResponse {
  atualizado_em: string;
  linhas: LinhaMapa[];
}

export interface PerfilPassageiro {
  usuario: {
    id: string;
    firebase_uid?: string;
    nome: string;
    email: string;
    reputacao: number;
    criado_em?: string;
  };
  peso: number;
  pode_criar_trem_inedito: boolean;
}

interface StatusEfetivoObjeto {
  status: string;
  confianca?: number;
  trecho_via_singela?: TrechoViaSingela | null;
}

const ESTACOES_TRONCO_CENTRO = new Set([
  'Recife',
  'Joana Bezerra',
  'Afogados',
  'Ipiranga',
  'Mangueira',
  'Santa Luzia',
  'Edgar Werneck',
  'Barro',
  'Tejipió',
  'Coqueiral',
]);

const ESTACOES_INTEGRACAO_SUL = new Set(['Recife', 'Joana Bezerra']);

function isCoordValida(lat: unknown, lng: unknown): boolean {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return Number.isFinite(nLat) && Number.isFinite(nLng) && (nLat !== 0 || nLng !== 0);
}

function extrairStatus(
  raw: unknown,
  fallback: string,
): {
  status: string;
  confianca?: number;
  trecho_via_singela?: TrechoViaSingela | null;
} {
  if (typeof raw === 'string') {
    return { status: raw };
  }
  if (raw && typeof raw === 'object' && 'status' in raw) {
    const obj = raw as StatusEfetivoObjeto;
    return {
      status: String(obj.status ?? fallback),
      confianca: typeof obj.confianca === 'number' ? obj.confianca : undefined,
      trecho_via_singela: obj.trecho_via_singela ?? null,
    };
  }
  return { status: fallback };
}

function normalizarSentidosApi(rawSentidos: unknown): string[] {
  if (!Array.isArray(rawSentidos)) return [];
  const resultado: string[] = [];
  for (const item of rawSentidos) {
    if (typeof item === 'string' && item.trim()) {
      resultado.push(item.trim().toUpperCase());
    } else if (item && typeof item === 'object' && 'sentido' in item) {
      const val = String((item as { sentido: unknown }).sentido ?? '').trim();
      if (val) resultado.push(val.toUpperCase());
    }
  }
  return Array.from(new Set(resultado));
}

function resolverSentidosLinha(
  linha: Pick<LinhaMapa, 'nome' | 'sentidos'>,
  trensDaLinha: TremMapa[],
): string[] {
  const daApi = normalizarSentidosApi(linha.sentidos);
  if (daApi.length >= 2) {
    return daApi;
  }

  const lower = linha.nome.toLowerCase();

  if (lower.includes('jaboatão') || lower.includes('jaboatao') || lower.includes('centro-2')) {
    return ['RECIFE', 'JABOATAO'];
  }
  if (lower.includes('camaragibe') || lower.includes('centro-1')) {
    return ['RECIFE', 'CAMARAGIBE'];
  }
  if (lower.includes('sul')) {
    return ['RECIFE', 'CAJUEIRO_SECO'];
  }
  if (lower.includes('cabo')) {
    return ['RECIFE', 'CABO'];
  }
  if (lower.includes('curado')) {
    return ['CURADO', 'CAJUEIRO_SECO'];
  }

  const sentidosSet = new Set<string>(daApi);
  for (const trem of trensDaLinha) {
    if (typeof trem.sentido === 'string' && trem.sentido.trim()) {
      sentidosSet.add(trem.sentido.trim().toUpperCase());
    }
  }

  return Array.from(sentidosSet);
}

function resolverSentidosEstacaoLocal(
  estacao: Pick<EstacaoMapa, 'nome' | 'sentidos_disponiveis'>,
  sentidosLinhaPrincipal: string[],
): string[] {
  const daApi = normalizarSentidosApi(estacao.sentidos_disponiveis);
  const sentidos = new Set<string>(
    daApi.length > 0 ? daApi : sentidosLinhaPrincipal,
  );

  if (ESTACOES_TRONCO_CENTRO.has(estacao.nome)) {
    sentidos.add('RECIFE');
    sentidos.add('CAMARAGIBE');
    sentidos.add('JABOATAO');
  }

  if (ESTACOES_INTEGRACAO_SUL.has(estacao.nome)) {
    sentidos.add('CAJUEIRO_SECO');
  }

  if (estacao.nome === 'Cajueiro Seco') {
    sentidos.add('RECIFE');
    sentidos.add('CAJUEIRO_SECO');
    sentidos.add('CABO');
    sentidos.add('CURADO');
  }

  if (estacao.nome === 'Curado') {
    sentidos.add('RECIFE');
    sentidos.add('CAMARAGIBE');
    sentidos.add('CURADO');
    sentidos.add('CAJUEIRO_SECO');
  }

  return Array.from(sentidos);
}

export async function fetchMapa(): Promise<MapaResponse> {
  const raw = await apiFetch<{
    atualizado_em: string;
    linhas?: LinhaMapa[];
    estacoes?: EstacaoMapa[];
    trens?: TremMapa[];
  }>('/mapa');

  const linhasBrutas = raw.linhas ?? [];
  const estacoesSoltas = raw.estacoes ?? [];
  const trensSoltos = raw.trens ?? [];

  // Mapa global de estações por ID para resolver coordenadas de trens avistados
  const mapaEstacoesPorId = new Map<number, EstacaoMapa>();
  for (const est of estacoesSoltas) {
    mapaEstacoesPorId.set(est.id, est);
  }
  for (const linha of linhasBrutas) {
    for (const est of linha.estacoes ?? []) {
      mapaEstacoesPorId.set(est.id, est);
    }
  }

  const linhas = linhasBrutas.map((linha) => {
    const statusLinha = extrairStatus(linha.status_efetivo, 'NORMAL');

    const estacoesRaw =
      Array.isArray(linha.estacoes) && linha.estacoes.length > 0
        ? linha.estacoes
        : estacoesSoltas.filter((e) => e.linha_id === linha.id);

    const trensRaw =
      Array.isArray(linha.trens) && linha.trens.length > 0
        ? linha.trens
        : trensSoltos.filter((t) => Number(t.linha_id) === Number(linha.id));

    const trensDaLinha = trensRaw.map((t) => {
      const statusTrem = extrairStatus(t.status_efetivo, 'NORMAL');
      let latitude = t.latitude;
      let longitude = t.longitude;

      if (!isCoordValida(latitude, longitude) && t.estacao_atual_id != null) {
        const estRef = mapaEstacoesPorId.get(Number(t.estacao_atual_id));
        if (estRef && isCoordValida(estRef.latitude, estRef.longitude)) {
          latitude = estRef.latitude;
          longitude = estRef.longitude;
        }
      }

      return {
        ...t,
        latitude,
        longitude,
        status_efetivo: statusTrem.status,
        confianca_efetiva: statusTrem.confianca ?? t.confianca_efetiva,
      };
    });

    const sentidosLinha = resolverSentidosLinha(linha, trensDaLinha);

    const estacoesDaLinha = estacoesRaw.map((e, idx) => {
      const statusEst = extrairStatus(e.status_efetivo, 'NORMAL');
      return {
        ...e,
        ordem: e.ordem ?? idx + 1,
        sentidos_disponiveis: resolverSentidosEstacaoLocal(e, sentidosLinha),
        status_efetivo: statusEst.status,
        confianca_efetiva: statusEst.confianca ?? e.confianca_efetiva,
      };
    });

    return {
      ...linha,
      status_efetivo: statusLinha.status,
      confianca_efetiva: statusLinha.confianca ?? linha.confianca_efetiva,
      trecho_via_singela:
        statusLinha.trecho_via_singela ?? linha.trecho_via_singela ?? null,
      sentidos: sentidosLinha,
      estacoes: estacoesDaLinha,
      trens: trensDaLinha,
    };
  });

  return {
    atualizado_em: raw.atualizado_em,
    linhas,
  };
}

export function syncPerfilPassageiro(nome?: string): Promise<PerfilPassageiro> {
  return apiFetch<PerfilPassageiro>('/auth/sync', {
    method: 'POST',
    body: JSON.stringify(nome ? { nome } : {}),
  });
}
