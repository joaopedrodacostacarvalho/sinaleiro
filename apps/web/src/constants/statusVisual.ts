import { StatusEstacao, StatusLinha, StatusTrem } from '../api/types';

export type StatusIconKey =
  | 'normal'
  | 'atencao'
  | 'paralisada'
  | 'via_singela'
  | 'lotada'
  | 'fechada'
  | 'saiu_estacao'
  | 'no_recuo'
  | 'atraso'
  | 'parado'
  | 'ar_condicionado'
  | 'avariado';

export interface StatusVisualConfig {
  label: string;
  shortLabel: string;
  iconKey: StatusIconKey;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const VISUAL_STATUS_ESTACAO: Record<StatusEstacao, StatusVisualConfig> = {
  [StatusEstacao.NORMAL]: {
    label: 'Normal',
    shortLabel: 'Normal',
    iconKey: 'normal',
    color: '#15803d',
    bgColor: '#f0fdf4',
    borderColor: '#86efac',
  },
  [StatusEstacao.ATENCAO]: {
    label: 'Atenção',
    shortLabel: 'Atenção',
    iconKey: 'atencao',
    color: '#a16207',
    bgColor: '#fefce8',
    borderColor: '#fde047',
  },
  [StatusEstacao.PARALISADA]: {
    label: 'Paralisada',
    shortLabel: 'Paralisada',
    iconKey: 'paralisada',
    color: '#b91c1c',
    bgColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  [StatusEstacao.LOTADA]: {
    label: 'Lotada',
    shortLabel: 'Lotada',
    iconKey: 'lotada',
    color: '#c2410c',
    bgColor: '#fff7ed',
    borderColor: '#fdba74',
  },
  [StatusEstacao.FECHADA]: {
    label: 'Fechada',
    shortLabel: 'Fechada',
    iconKey: 'fechada',
    color: '#374151',
    bgColor: '#f3f4f6',
    borderColor: '#d1d5db',
  },
};

export const VISUAL_STATUS_LINHA: Record<StatusLinha, StatusVisualConfig> = {
  [StatusLinha.NORMAL]: {
    label: 'Operação normal',
    shortLabel: 'Normal',
    iconKey: 'normal',
    color: '#15803d',
    bgColor: '#f0fdf4',
    borderColor: '#86efac',
  },
  [StatusLinha.ATENCAO]: {
    label: 'Velocidade reduzida / Atenção',
    shortLabel: 'Atenção',
    iconKey: 'atencao',
    color: '#a16207',
    bgColor: '#fefce8',
    borderColor: '#fde047',
  },
  [StatusLinha.PARALISADA]: {
    label: 'Linha paralisada',
    shortLabel: 'Paralisada',
    iconKey: 'paralisada',
    color: '#b91c1c',
    bgColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  [StatusLinha.VIA_SINGELA]: {
    label: 'Via singela',
    shortLabel: 'Via singela',
    iconKey: 'via_singela',
    color: '#d97706',
    bgColor: '#fffbeb',
    borderColor: '#fcd34d',
  },
};

export const VISUAL_STATUS_TREM: Record<StatusTrem, StatusVisualConfig> = {
  [StatusTrem.SAIU_ESTACAO]: {
    label: 'Acabou de sair da estação',
    shortLabel: 'Saiu agora',
    iconKey: 'saiu_estacao',
    color: '#ea580c',
    bgColor: '#fff7ed',
    borderColor: '#fdba74',
  },
  [StatusTrem.NO_RECUO]: {
    label: 'No recuo / desembarque',
    shortLabel: 'No recuo',
    iconKey: 'no_recuo',
    color: '#dc2626',
    bgColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  [StatusTrem.NORMAL]: {
    label: 'Normal',
    shortLabel: 'Normal',
    iconKey: 'normal',
    color: '#15803d',
    bgColor: '#f0fdf4',
    borderColor: '#86efac',
  },
  [StatusTrem.LOTADO]: {
    label: 'Lotado',
    shortLabel: 'Lotado',
    iconKey: 'lotada',
    color: '#c2410c',
    bgColor: '#fff7ed',
    borderColor: '#fdba74',
  },
  [StatusTrem.ATRASO]: {
    label: 'Atraso',
    shortLabel: 'Atraso',
    iconKey: 'atraso',
    color: '#a16207',
    bgColor: '#fefce8',
    borderColor: '#fde047',
  },
  [StatusTrem.PARADO]: {
    label: 'Parado na via',
    shortLabel: 'Parado',
    iconKey: 'parado',
    color: '#b91c1c',
    bgColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  [StatusTrem.AR_CONDICIONADO_QUEBRADO]: {
    label: 'Ar-condicionado quebrado',
    shortLabel: 'Sem A/C',
    iconKey: 'ar_condicionado',
    color: '#0369a1',
    bgColor: '#f0f9ff',
    borderColor: '#7dd3fc',
  },
  [StatusTrem.AVARIADO]: {
    label: 'Avariado / Recolhido',
    shortLabel: 'Avariado',
    iconKey: 'avariado',
    color: '#7e22ce',
    bgColor: '#faf5ff',
    borderColor: '#d8b4fe',
  },
};

export const CORES_LINHA_METROREC: Record<string, string> = {
  'Centro-1': '#dc2626',
  'Centro-2': '#f97316',
  Sul: '#2563eb',
};

function buscarNoMapa<T extends string>(
  mapa: Record<T, StatusVisualConfig>,
  raw: unknown,
  fallback: T,
): StatusVisualConfig {
  const extrairTexto = (val: unknown): string | null => {
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      const candidato =
        obj.status ??
        obj.status_estacao ??
        obj.status_linha ??
        obj.status_trem ??
        obj.valor ??
        obj.nome;
      if (typeof candidato === 'string' && candidato.trim()) {
        return candidato.trim();
      }
    }
    return null;
  };

  const texto = extrairTexto(raw);
  if (!texto) return mapa[fallback];

  const candidatos = [texto, texto.toUpperCase(), texto.toLowerCase()] as T[];
  for (const chave of candidatos) {
    if (Object.prototype.hasOwnProperty.call(mapa, chave)) {
      return mapa[chave];
    }
  }

  return mapa[fallback];
}

export function getVisualEstacao(status?: unknown): StatusVisualConfig {
  return buscarNoMapa(VISUAL_STATUS_ESTACAO, status, StatusEstacao.NORMAL);
}

export function getVisualLinha(status?: unknown): StatusVisualConfig {
  return buscarNoMapa(VISUAL_STATUS_LINHA, status, StatusLinha.NORMAL);
}

export function getVisualTrem(status?: unknown): StatusVisualConfig {
  return buscarNoMapa(VISUAL_STATUS_TREM, status, StatusTrem.NORMAL);
}
