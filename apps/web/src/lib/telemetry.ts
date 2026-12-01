import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';
import { auth } from '../auth/firebase';

const RAW_API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const API_URL = RAW_API_URL.endsWith('/v1') ? RAW_API_URL : `${RAW_API_URL}/v1`;
const SESSION_STORAGE_KEY = 'sinaleiro_sessao_id';

export type EventoCatalogo =
  | {
    categoria: 'uso';
    nome: 'session_started';
    propriedades?: Record<string, never>;
  }
  | {
    categoria: 'uso';
    nome: 'map_viewed';
    propriedades?: { geolocalizacao_ativa?: boolean };
  }
  | {
    categoria: 'uso';
    nome: 'line_filtered';
    propriedades: { linha_id: number | null; linha_nome: string };
  }
  | {
    categoria: 'uso';
    nome: 'station_selected';
    propriedades: {
      estacao_id: number;
      estacao_nome: string;
      linha_id: number;
      status_atual: string;
      origem: 'mapa' | 'drawer';
    };
  }
  | {
    categoria: 'uso';
    nome: 'train_selected';
    propriedades: {
      trem_id: string;
      linha_id: number;
      sentido: string;
      status_atual: string;
    };
  }
  | {
    categoria: 'uso';
    nome: 'report_drawer_opened';
    propriedades: {
      origem: 'fab' | 'estacao' | 'trem';
      aba: 'ESTACAO' | 'TREM' | 'LINHA';
      estacao_id?: number | null;
    };
  }
  | {
    categoria: 'uso';
    nome: 'report_submitted';
    propriedades: {
      tipo: 'ESTACAO' | 'TREM' | 'LINHA';
      status: string;
      estacao_id?: number;
      linha_id?: number;
      confianca: number;
    };
  }
  | {
    categoria: 'uso';
    nome: 'report_voted';
    propriedades: {
      reporte_id: string;
      tipo_voto: 'CONFIRMAR' | 'DISCORDAR';
    };
  }
  | {
    categoria: 'uso';
    nome: 'auth_completed';
    propriedades: { metodo: 'google' | 'email_login' | 'email_signup' | 'custom_token' };
  }
  | {
    categoria: 'viabilidade';
    nome: 'nps_respondido';
    propriedades: { nota: number; comentario?: string };
  }
  | {
    categoria: 'web_vital';
    nome: 'LCP' | 'INP' | 'CLS';
    propriedades: { value: number; rating: Metric['rating'] };
  };

type EventoPayload = EventoCatalogo & { sessao_id: string };

const eventosUnicosSessao = new Set<string>();
const filaEventos: EventoPayload[] = [];
let flushTimeoutId: number | undefined;
let telemetriaIniciada = false;

function obterSessaoId(): string {
  let sessaoId = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!sessaoId) {
    sessaoId = crypto.randomUUID();
    sessionStorage.setItem(SESSION_STORAGE_KEY, sessaoId);
  }
  return sessaoId;
}

export async function flushEventos(): Promise<void> {
  if (filaEventos.length === 0) return;

  const lote = filaEventos.splice(0, filaEventos.length);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Segue como telemetria anônima caso não haja sessão autenticada
  }

  await fetch(`${API_URL}/eventos`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ eventos: lote }),
    keepalive: true,
  }).catch(() => {
    // Falhas silenciosas para não degradar a UX
  });
}

export function registrarEvento(
  evento: EventoCatalogo,
  opcoes?: { unicoNaSessao?: boolean },
): void {
  if (opcoes?.unicoNaSessao) {
    const chaveUnica = `${evento.categoria}:${evento.nome}`;
    if (eventosUnicosSessao.has(chaveUnica)) return;
    eventosUnicosSessao.add(chaveUnica);
  }

  filaEventos.push({
    ...evento,
    sessao_id: obterSessaoId(),
  });

  window.clearTimeout(flushTimeoutId);
  flushTimeoutId = window.setTimeout(() => {
    void flushEventos();
  }, 1500);
}

export function registrarNps(nota: number, comentario?: string): Promise<void> {
  registrarEvento({
    categoria: 'viabilidade',
    nome: 'nps_respondido',
    propriedades: {
      nota,
      ...(comentario?.trim() ? { comentario: comentario.trim() } : {}),
    },
  });
  return flushEventos();
}

export function iniciarTelemetria(): void {
  if (telemetriaIniciada) return;
  telemetriaIniciada = true;

  registrarEvento({ categoria: 'uso', nome: 'session_started' }, { unicoNaSessao: true });

  const capturarWebVital = (metric: Metric) => {
    if (metric.name !== 'LCP' && metric.name !== 'INP' && metric.name !== 'CLS') {
      return;
    }
    registrarEvento({
      categoria: 'web_vital',
      nome: metric.name,
      propriedades: {
        value: Number(metric.value.toFixed(metric.name === 'CLS' ? 4 : 2)),
        rating: metric.rating,
      },
    });
  };

  onLCP(capturarWebVital);
  onINP(capturarWebVital);
  onCLS(capturarWebVital);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void flushEventos();
    }
  });
}
