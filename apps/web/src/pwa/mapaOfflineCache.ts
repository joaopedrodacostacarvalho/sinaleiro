import type { MapaResponse } from '../api/mapa';

export const CACHE_MAPA_STORAGE_KEY = 'sinaleiro_mapa_offline_v1';

export interface SnapshotMapaOffline {
  mapa: MapaResponse;
  salvoEm: string;
}

function isMapaValido(valor: unknown): valor is MapaResponse {
  if (!valor || typeof valor !== 'object') return false;
  const candidato = valor as Partial<MapaResponse>;
  return (
    typeof candidato.atualizado_em === 'string' &&
    Array.isArray(candidato.linhas)
  );
}

export function salvarSnapshotMapaOffline(
  mapa: MapaResponse,
  agora: Date = new Date(),
): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  if (!isMapaValido(mapa)) return false;

  const payload: SnapshotMapaOffline = {
    mapa,
    salvoEm: agora.toISOString(),
  };

  try {
    window.localStorage.setItem(CACHE_MAPA_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function lerSnapshotMapaOffline(): SnapshotMapaOffline | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;

  try {
    const bruto = window.localStorage.getItem(CACHE_MAPA_STORAGE_KEY);
    if (!bruto) return null;

    const parsed = JSON.parse(bruto) as Partial<SnapshotMapaOffline>;
    if (typeof parsed.salvoEm !== 'string' || !isMapaValido(parsed.mapa)) {
      return null;
    }

    return {
      mapa: parsed.mapa,
      salvoEm: parsed.salvoEm,
    };
  } catch {
    return null;
  }
}

export function limparSnapshotMapaOffline(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(CACHE_MAPA_STORAGE_KEY);
  } catch {
    // Ignora falhas de acesso ao storage
  }
}

export function formatarHorarioSincronizacao(
  isoString: string | null | undefined,
): string | null {
  if (!isoString) return null;
  const data = new Date(isoString);
  if (Number.isNaN(data.getTime())) return null;

  const horas = String(data.getHours()).padStart(2, '0');
  const minutos = String(data.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}
