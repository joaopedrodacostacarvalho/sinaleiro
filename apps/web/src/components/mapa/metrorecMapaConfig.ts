import L from 'leaflet';
import type { TrechoViaSingela } from '@sinaleiro/types';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../../api/mapa';

export const CENTRO_RECIFE: [number, number] = [-8.0631, -34.8711];

export const ESTACOES_TRONCO_CENTRO = new Set([
  'Recife',
  'Joana Bezerra',
  'Afogados',
  'Ipiranga',
  'Mangueira',
  'Santa Luzia',
  'Werneck',
  'Edgar Werneck',
  'Barro',
  'Tejipió',
  'Coqueiral',
]);

export const ESTACOES_INTEGRACAO_SUL = new Set(['Recife', 'Joana Bezerra']);

export function pertenceAoPercursoLinha(
  estacao: Pick<EstacaoMapa, 'nome'>,
  nomeLinha: string,
): boolean {
  const lower = nomeLinha.toLowerCase();

  if (lower.includes('jaboatão') || lower.includes('jaboatao')) {
    return ESTACOES_TRONCO_CENTRO.has(estacao.nome);
  }

  if (
    lower.includes('sul') &&
    !lower.includes('vlt') &&
    !lower.includes('diesel')
  ) {
    return ESTACOES_INTEGRACAO_SUL.has(estacao.nome);
  }

  if (lower.includes('cabo')) {
    return estacao.nome === 'Cajueiro Seco';
  }

  if (lower.includes('curado')) {
    return estacao.nome === 'Cajueiro Seco' || estacao.nome === 'Curado';
  }

  return false;
}

export const SIGLAS_ESTACOES: Record<string, string> = {
  Recife: 'REC',
  Joana: 'JOA',
  'Joana Bezerra': 'JOA',
  Afogados: 'AFG',
  Ipiranga: 'IPG',
  Mangueira: 'MNG',
  'Santa Luzia': 'STL',
  Werneck: 'WRK',
  'Edgar Werneck': 'WRK',
  Barro: 'BAR',
  Tejipió: 'TEJ',
  Coqueiral: 'COQ',
  'Alto do Céu': 'ALC',
  Curado: 'CUR',
  Rodoviária: 'ROD',
  Cosme: 'CSM',
  'Cosme e Damião': 'CSM',
  Camaragibe: 'CAM',
  Cavaleiro: 'CAV',
  Floriano: 'FLR',
  'Engenho Velho': 'ENG',
  Jaboatão: 'JAB',
  Imbiribeira: 'IMB',
  'Largo da Paz': 'LGP',
  'Antônio Falcão': 'ATF',
  Shopping: 'SHP',
  Tancredo: 'TNC',
  'Tancredo Neves': 'TNC',
  Aeroporto: 'AER',
  'Porta Larga': 'PTL',
  'Monte dos Guararapes': 'MTG',
  Prazeres: 'PRZ',
  'Cajueiro Seco': 'CAJ',
  Cabo: 'CAB',
};

export const LABEL_SENTIDO_CURTO: Record<string, string> = {
  RECIFE: 'Recife',
  CAMARAGIBE: 'Camaragibe',
  JABOATAO: 'Jaboatão',
  CAJUEIRO_SECO: 'Cajueiro Seco',
  CABO: 'Cabo',
  CURADO: 'Curado',
};

export const SIGLAS_SENTIDO_TREM: Record<string, string> = {
  RECIFE: 'REC',
  CAMARAGIBE: 'CAM',
  JABOATAO: 'JAB',
  CAJUEIRO_SECO: 'CAJ',
  CABO: 'CAB',
  CURADO: 'CUR',
};

export interface ConfigVisualStatusLinha {
  chave: 'NORMAL' | 'ATENCAO' | 'VIA_SINGELA' | 'PARALISADA';
  label: string;
  textoBadge: string;
  simbolo: string;
  corHalo: string;
  opacidadeHalo: number;
  dashArray?: string;
  badgeBg: string;
  badgeFg: string;
  temAlerta: boolean;
}

export const VISUAL_STATUS_LINHA: Record<
  'NORMAL' | 'ATENCAO' | 'VIA_SINGELA' | 'PARALISADA',
  ConfigVisualStatusLinha
> = {
  NORMAL: {
    chave: 'NORMAL',
    label: 'Normal',
    textoBadge: 'NORMAL',
    simbolo: '✓',
    corHalo: 'transparent',
    opacidadeHalo: 0,
    dashArray: undefined,
    badgeBg: '#15803d',
    badgeFg: '#ffffff',
    temAlerta: false,
  },
  ATENCAO: {
    chave: 'ATENCAO',
    label: 'Atenção',
    textoBadge: 'ATENÇÃO',
    simbolo: '!',
    corHalo: '#f59e0b',
    opacidadeHalo: 0.55,
    dashArray: '12, 8',
    badgeBg: '#b45309',
    badgeFg: '#ffffff',
    temAlerta: true,
  },
  VIA_SINGELA: {
    chave: 'VIA_SINGELA',
    label: 'Via singela',
    textoBadge: 'VIA SINGELA',
    simbolo: '⇄',
    corHalo: '#f59e0b',
    opacidadeHalo: 0.65,
    dashArray: '10, 8',
    badgeBg: '#d97706',
    badgeFg: '#ffffff',
    temAlerta: true,
  },
  PARALISADA: {
    chave: 'PARALISADA',
    label: 'Paralisada',
    textoBadge: 'PARALISADA',
    simbolo: '‖',
    corHalo: '#dc2626',
    opacidadeHalo: 0.65,
    dashArray: '6, 10',
    badgeBg: '#b91c1c',
    badgeFg: '#ffffff',
    temAlerta: true,
  },
};

export function resolverVisualStatusLinha(statusBruto: unknown): ConfigVisualStatusLinha {
  const key = String(statusBruto ?? 'NORMAL').toUpperCase();
  if (key === 'PARALISADA') return VISUAL_STATUS_LINHA.PARALISADA;
  if (key === 'VIA_SINGELA') return VISUAL_STATUS_LINHA.VIA_SINGELA;
  if (key === 'ATENCAO' || key === 'OPERACAO_PARCIAL' || key === 'LENTA') {
    return VISUAL_STATUS_LINHA.ATENCAO;
  }
  return VISUAL_STATUS_LINHA.NORMAL;
}

export interface SubtrechoViaSingelaResolvido {
  pontos: [number, number][];
  estacaoDe: EstacaoMapa;
  estacaoPara: EstacaoMapa;
}

export function extrairSubtrechoViaSingela(
  estacoesOrdenadas: EstacaoMapa[],
  trecho: TrechoViaSingela | null | undefined,
): SubtrechoViaSingelaResolvido | null {
  if (!trecho) return null;

  const idxDe = estacoesOrdenadas.findIndex((e) => e.id === trecho.estacao_de_id);
  const idxPara = estacoesOrdenadas.findIndex((e) => e.id === trecho.estacao_para_id);
  if (idxDe === -1 || idxPara === -1 || idxDe === idxPara) return null;

  const inicio = Math.min(idxDe, idxPara);
  const fim = Math.max(idxDe, idxPara);
  const fatia = estacoesOrdenadas.slice(inicio, fim + 1);
  if (fatia.length < 2) return null;

  return {
    pontos: fatia.map((e) => [Number(e.latitude), Number(e.longitude)]),
    estacaoDe: estacoesOrdenadas[idxDe],
    estacaoPara: estacoesOrdenadas[idxPara],
  };
}

export const BADGE_STATUS_ESTACAO: Record<
  string,
  { simbolo: string; textoCurto: string; bg: string; fg: string; mostrarEtiqueta: boolean }
> = {
  NORMAL: {
    simbolo: '✓',
    textoCurto: 'NORMAL',
    bg: '#15803d',
    fg: '#ffffff',
    mostrarEtiqueta: false,
  },
  ATENCAO: {
    simbolo: '!',
    textoCurto: 'ATENÇÃO',
    bg: '#b45309',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
  LOTADA: {
    simbolo: '≡',
    textoCurto: 'LOTADA',
    bg: '#c2410c',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
  PARALISADA: {
    simbolo: '‖',
    textoCurto: 'PARADA',
    bg: '#b91c1c',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
  FECHADA: {
    simbolo: '✕',
    textoCurto: 'FECHADA',
    bg: '#334155',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
};

export const BADGE_STATUS_TREM: Record<
  string,
  { simbolo: string; textoCurto: string; bg: string; fg: string }
> = {
  NORMAL: {
    simbolo: '✓',
    textoCurto: 'NORMAL',
    bg: '#15803d',
    fg: '#ffffff',
  },
  SAIU_ESTACAO: {
    simbolo: '↗',
    textoCurto: 'SAIU',
    bg: '#ea580c',
    fg: '#ffffff',
  },
  NO_RECUO: {
    simbolo: '↩',
    textoCurto: 'RECUO',
    bg: '#dc2626',
    fg: '#ffffff',
  },
  ATENCAO: {
    simbolo: '!',
    textoCurto: 'LENTO',
    bg: '#b45309',
    fg: '#ffffff',
  },
  ATRASO: {
    simbolo: '!',
    textoCurto: 'ATRASO',
    bg: '#b45309',
    fg: '#ffffff',
  },
  LOTADO: {
    simbolo: '≡',
    textoCurto: 'LOTADO',
    bg: '#c2410c',
    fg: '#ffffff',
  },
  PARADO: {
    simbolo: '‖',
    textoCurto: 'PARADO',
    bg: '#b91c1c',
    fg: '#ffffff',
  },
  AR_CONDICIONADO_QUEBRADO: {
    simbolo: '❄',
    textoCurto: 'SEM A/C',
    bg: '#0369a1',
    fg: '#ffffff',
  },
  AVARIADO: {
    simbolo: '✕',
    textoCurto: 'AVARIA',
    bg: '#7f1d1d',
    fg: '#ffffff',
  },
  AVARIA: {
    simbolo: '✕',
    textoCurto: 'AVARIA',
    bg: '#7f1d1d',
    fg: '#ffffff',
  },
};

export function formatarTempoRelativoTrem(
  timestampIso?: string | Date | null,
  agoraMs = Date.now(),
): string {
  if (!timestampIso) return 'agora';
  const ts = new Date(timestampIso).getTime();
  if (!Number.isFinite(ts)) return 'agora';
  const diffMin = Math.max(0, Math.floor((agoraMs - ts) / 60_000));
  if (diffMin < 1) return 'agora';
  return `há ${diffMin} min`;
}

/**
 * Quando o trem está em SAIU_ESTACAO, desloca suavemente o marcador
 * ao longo do trilho em direção à próxima estação no sentido informado.
 */
export function calcularPosicaoTremNoTrilho(
  trem: TremMapa,
  estacoesOrdenadas: EstacaoMapa[],
  todasEstacoes: EstacaoMapa[],
  agoraMs = Date.now(),
): [number, number] | null {
  const estacaoBase =
    (trem.estacao_atual_id != null
      ? estacoesOrdenadas.find((e) => e.id === trem.estacao_atual_id) ??
      todasEstacoes.find((e) => e.id === trem.estacao_atual_id)
      : null) ?? null;

  const latBase = isCoordValida(trem.latitude, trem.longitude)
    ? Number(trem.latitude)
    : estacaoBase
      ? Number(estacaoBase.latitude)
      : null;
  const lngBase = isCoordValida(trem.latitude, trem.longitude)
    ? Number(trem.longitude)
    : estacaoBase
      ? Number(estacaoBase.longitude)
      : null;

  if (latBase == null || lngBase == null) return null;

  const statusObj =
    trem.status_efetivo && typeof trem.status_efetivo === 'object'
      ? (trem.status_efetivo as { status?: string; atualizado_em?: string })
      : null;
  const statusKey = String(
    statusObj?.status ?? trem.status_efetivo ?? 'NORMAL',
  ).toUpperCase();

  if (statusKey !== 'SAIU_ESTACAO' || !estacaoBase || estacoesOrdenadas.length < 2) {
    return [latBase, lngBase];
  }

  const idxAtual = estacoesOrdenadas.findIndex((e) => e.id === estacaoBase.id);
  if (idxAtual === -1) return [latBase, lngBase];

  // Ordenação padrão: índice 0 = Recife (Leste/Norte), índice N = Terminal (Oeste/Sul)
  const sentido = String(trem.sentido ?? '').toUpperCase();
  const indoParaRecife = sentido === 'RECIFE' || sentido === 'CURADO';
  const idxProxima = indoParaRecife ? idxAtual - 1 : idxAtual + 1;
  const proximaEstacao = estacoesOrdenadas[idxProxima];

  if (!proximaEstacao || !isCoordValida(proximaEstacao.latitude, proximaEstacao.longitude)) {
    return [latBase, lngBase];
  }

  const refTs = trem.ultimo_avistamento_em ?? statusObj?.atualizado_em;
  const minDecorridos = refTs
    ? Math.max(0.4, (agoraMs - new Date(refTs).getTime()) / 60_000)
    : 0.5;
  // Progresso visual entre 25% (saiu agora) e 75% (próximo da estação seguinte)
  const progresso = Math.min(0.75, Math.max(0.25, minDecorridos / 3.5));

  const latProx = Number(proximaEstacao.latitude);
  const lngProx = Number(proximaEstacao.longitude);

  return [
    latBase + (latProx - latBase) * progresso,
    lngBase + (lngProx - lngBase) * progresso,
  ];
}

export function criarIconeTrem(
  trem: TremMapa,
  selecionado: boolean,
  nomeEstacaoOrigem?: string | null,
  agoraMs = Date.now(),
): L.DivIcon {
  const statusObj =
    trem.status_efetivo && typeof trem.status_efetivo === 'object'
      ? (trem.status_efetivo as { status?: string; atualizado_em?: string })
      : null;
  const statusKey = String(
    statusObj?.status ?? trem.status_efetivo ?? 'NORMAL',
  ).toUpperCase();
  const badge = BADGE_STATUS_TREM[statusKey] ?? BADGE_STATUS_TREM.NORMAL;
  const sentidoKey = String(trem.sentido ?? '').toUpperCase();
  const siglaDestino = SIGLAS_SENTIDO_TREM[sentidoKey] ?? sentidoKey.slice(0, 3);
  const escala = selecionado ? 'scale(1.1)' : 'scale(1)';
  const prefixo = trem.id_vagao?.trim() ? `#${trem.id_vagao.trim()}` : '';
  const tempoRelativo = formatarTempoRelativoTrem(
    trem.ultimo_avistamento_em ?? statusObj?.atualizado_em,
    agoraMs,
  );
  const siglaOrigem = nomeEstacaoOrigem ? obterSiglaEstacao(nomeEstacaoOrigem) : null;
  const subtitulo =
    statusKey === 'SAIU_ESTACAO' && siglaOrigem
      ? `Saiu ${siglaOrigem} · ${tempoRelativo}`
      : tempoRelativo;

  return L.divIcon({
    className: 'sinaleiro-train-marker',
    iconSize: [122, 46],
    iconAnchor: [61, 56],
    html: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        transform: ${escala};
        transition: transform 0.15s ease;
        font-family: system-ui, -apple-system, sans-serif;
      ">
        <div style="
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 2px;
          padding: 4px 7px;
          border-radius: 9px;
          background: #0f172a;
          border: 2px solid ${badge.bg};
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.55);
          white-space: nowrap;
        ">
          <div style="display: inline-flex; align-items: center; gap: 4px;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;">
              <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2l2-2h4l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm5.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-7h-5V6h5v4z"/>
            </svg>
            ${prefixo
        ? `<span style="font-size: 9px; font-weight: 800; color: #cbd5e1;">${prefixo}</span>`
        : ''
      }
            <span style="
              font-size: 9.5px;
              font-weight: 800;
              color: #f8fafc;
              letter-spacing: 0.2px;
            ">→${siglaDestino}</span>
            <span style="
              padding: 1px 4px;
              border-radius: 4px;
              background: ${badge.bg};
              color: ${badge.fg};
              font-size: 8px;
              font-weight: 900;
              letter-spacing: 0.3px;
              line-height: 1.2;
            ">${badge.simbolo} ${badge.textoCurto}</span>
          </div>
          <div style="
            font-size: 8.5px;
            font-weight: 600;
            color: #94a3b8;
            text-align: center;
            line-height: 1.1;
          ">${subtitulo}</div>
        </div>
        <div style="
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid ${badge.bg};
          margin-top: -1px;
        "></div>
      </div>
    `,
  });
}

export function resolverCorLinha(linha: LinhaMapa): string {
  if (linha.cor && linha.cor.startsWith('#')) return linha.cor;
  const lower = linha.nome.toLowerCase();
  if (lower.includes('jaboatão') || lower.includes('jaboatao')) return '#f97316';
  if (lower.includes('camaragibe') || lower.includes('centro')) return '#dc2626';
  if (lower.includes('sul')) return '#2563eb';
  if (lower.includes('cabo')) return '#059669';
  if (lower.includes('curado')) return '#0d9488';
  return '#2563eb';
}

export function resolverNomeCurtoLinha(nome: string): string {
  const lower = nome.toLowerCase();
  if (lower.includes('jaboatão') || lower.includes('jaboatao')) return 'Centro · Jaboatão';
  if (lower.includes('camaragibe')) return 'Centro · Camaragibe';
  if (lower.includes('sul')) return 'Linha Sul';
  if (lower.includes('cabo')) return 'VLT · Cabo';
  if (lower.includes('curado')) return 'VLT · Curado';
  return nome;
}

export function calcularPontoMedioTrilho(pontos: [number, number][]): [number, number] | null {
  if (pontos.length < 2) return null;
  const idx = Math.floor((pontos.length - 1) / 2);
  const p1 = pontos[idx];
  const p2 = pontos[Math.min(idx + 1, pontos.length - 1)];
  return [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
}

export function getInfoBaldeacao(nome: string): { secundaria: string; destino: string } | null {
  const norm = nome.trim().toLowerCase();
  if (norm === 'recife' || norm.includes('joana bezerra')) {
    return { secundaria: '#2563eb', destino: 'Integração Centro / Sul' };
  }
  if (norm.includes('coqueiral')) {
    return { secundaria: '#f97316', destino: 'Bifurcação Camaragibe / Jaboatão' };
  }
  if (norm === 'curado') {
    return { secundaria: '#0d9488', destino: 'Integração Centro / VLT Curado' };
  }
  if (norm.includes('cajueiro seco')) {
    return { secundaria: '#059669', destino: 'Integração Sul / VLT Cabo e Curado' };
  }
  return null;
}

export function obterSiglaEstacao(nome: string): string {
  if (SIGLAS_ESTACOES[nome]) return SIGLAS_ESTACOES[nome];
  const limpa = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z\s]/g, '')
    .trim();
  const palavras = limpa.split(/\s+/);
  if (palavras.length >= 3) {
    return (palavras[0][0] + palavras[1][0] + palavras[2][0]).toUpperCase();
  }
  return limpa.slice(0, 3).toUpperCase() || 'EST';
}

export function isCoordValida(lat: unknown, lng: unknown): boolean {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return Number.isFinite(nLat) && Number.isFinite(nLng) && (nLat !== 0 || nLng !== 0);
}

export function ordenarEstacoesTrilho(estacoes: EstacaoMapa[], nomeLinha: string): EstacaoMapa[] {
  const lower = nomeLinha.toLowerCase();

  // Linha Centro (tronco comum + ramais Camaragibe e Jaboatão) segue de Leste (Recife) para Oeste
  if (lower.includes('centro') || lower.includes('jaboat') || lower.includes('camaragibe')) {
    return [...estacoes].sort((a, b) => Number(b.longitude) - Number(a.longitude));
  }

  // Linha Sul e VLT seguem de Norte (Recife/Curado) para Sul (Cajueiro Seco/Cabo)
  if (lower.includes('sul') || lower.includes('cabo') || lower.includes('curado')) {
    return [...estacoes].sort((a, b) => Number(b.latitude) - Number(a.latitude));
  }

  return [...estacoes].sort(
    (a, b) =>
      (a.ordem ?? Number.MAX_SAFE_INTEGER) - (b.ordem ?? Number.MAX_SAFE_INTEGER) || a.id - b.id,
  );
}

export function criarIconeAlertaLinha(
  nomeLinha: string,
  corLinha: string,
  visualLinha: ConfigVisualStatusLinha,
): L.DivIcon {
  const nomeCurto = resolverNomeCurtoLinha(nomeLinha);
  return L.divIcon({
    className: 'sinaleiro-line-alert-marker',
    iconSize: [184, 24],
    iconAnchor: [92, 12],
    html: `
      <div style="
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 22px;
        padding: 0 8px;
        border-radius: 9999px;
        background: ${visualLinha.badgeBg};
        color: ${visualLinha.badgeFg};
        border: 2px solid #ffffff;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.45);
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.25px;
        white-space: nowrap;
      ">
        <span style="
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: ${corLinha};
          border: 1.5px solid #ffffff;
          flex-shrink: 0;
        "></span>
        <span>${visualLinha.simbolo} ${nomeCurto}: ${visualLinha.textoBadge}</span>
      </div>
    `,
  });
}

export function criarIconeEstacao(
  estacao: EstacaoMapa,
  corLinha: string,
  selecionada: boolean,
): L.DivIcon {
  const statusKey = String(estacao.status_efetivo ?? 'NORMAL').toUpperCase();
  const badge = BADGE_STATUS_ESTACAO[statusKey] ?? BADGE_STATUS_ESTACAO.NORMAL;
  const sigla = obterSiglaEstacao(estacao.nome);
  const baldeacao = getInfoBaldeacao(estacao.nome);
  const escala = selecionada ? 'scale(1.12)' : 'scale(1)';

  const borda = selecionada ? '2.5px solid #0f172a' : '2px solid #ffffff';
  const sombraAnel = baldeacao
    ? `0 0 0 2.5px ${baldeacao.secundaria}, 0 3px 8px rgba(15, 23, 42, 0.45)`
    : '0 2px 6px rgba(15, 23, 42, 0.35)';
  const fundoBadge = baldeacao
    ? `linear-gradient(135deg, ${corLinha} 52%, ${baldeacao.secundaria} 52%)`
    : corLinha;

  const alturaTotal = badge.mostrarEtiqueta ? 42 : 26;

  return L.divIcon({
    className: 'sinaleiro-station-marker',
    iconSize: [58, alturaTotal],
    iconAnchor: [29, 13],
    html: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        transform: ${escala};
        transition: transform 0.15s ease;
        font-family: system-ui, -apple-system, sans-serif;
      ">
        <div style="
          position: relative;
          width: 48px;
          height: 24px;
          border-radius: 9999px;
          background: ${fundoBadge};
          border: ${borda};
          box-shadow: ${sombraAnel};
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-size: 10.5px;
          font-weight: 800;
          letter-spacing: 0.4px;
        ">
          ${sigla}
          <span style="
            position: absolute;
            top: -5px;
            right: -5px;
            width: 15px;
            height: 15px;
            border-radius: 9999px;
            background: ${badge.bg};
            color: ${badge.fg};
            border: 1.5px solid #ffffff;
            box-shadow: 0 1px 3px rgba(0,0,0,0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 9px;
            font-weight: 900;
            line-height: 1;
          ">${badge.simbolo}</span>
        </div>
        ${badge.mostrarEtiqueta
        ? `<span style="
                margin-top: 2px;
                padding: 1px 5px;
                border-radius: 4px;
                background: ${badge.bg};
                color: ${badge.fg};
                border: 1px solid #ffffff;
                font-size: 8.5px;
                font-weight: 800;
                letter-spacing: 0.3px;
                line-height: 1.15;
                white-space: nowrap;
                box-shadow: 0 1px 4px rgba(15, 23, 42, 0.45);
              ">${badge.textoCurto}</span>`
        : ''
      }
      </div>
    `,
  });
}
