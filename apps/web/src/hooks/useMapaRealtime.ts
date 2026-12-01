import { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL, ApiError } from '../api/client';
import { fetchMapa, type MapaResponse } from '../api/mapa';

export function useMapaRealtime(onErro: (mensagem: string) => void) {
  const [mapa, setMapa] = useState<MapaResponse | null>(null);
  const [loadingMapa, setLoadingMapa] = useState(true);
  const [sseConectado, setSseConectado] = useState(false);

  const recarregarMapa = useCallback(async () => {
    try {
      const dados = await fetchMapa();
      setMapa(dados);
    } catch (err) {
      onErro(
        err instanceof ApiError
          ? err.message
          : 'Falha ao carregar o mapa do Metrorec',
      );
    } finally {
      setLoadingMapa(false);
    }
  }, [onErro]);

  useEffect(() => {
    let ativo = true;
    let pollTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const iniciarPollingFallback = () => {
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        if (ativo) void recarregarMapa();
      }, 20_000);
    };

    const pararPollingFallback = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const sincronizarInicial = async () => {
      await Promise.resolve();
      if (ativo) {
        await recarregarMapa();
      }
    };

    void sincronizarInicial();

    if (typeof window !== 'undefined' && 'EventSource' in window) {
      eventSource = new EventSource(`${API_BASE_URL}/mapa/stream`);

      eventSource.onopen = () => {
        if (!ativo) return;
        setSseConectado(true);
        pararPollingFallback();
      };

      const aoReceberEventoMapa = (event: MessageEvent) => {
        if (!ativo) return;
        try {
          const payload = JSON.parse(String(event.data)) as { tipo?: string };
          if (payload.tipo === 'ping') return;
        } catch {
          // Segue para sincronização
        }
        void recarregarMapa();
      };

      eventSource.onmessage = aoReceberEventoMapa;
      eventSource.addEventListener('mapa_atualizado', aoReceberEventoMapa);
      eventSource.addEventListener('reporte_criado', aoReceberEventoMapa);
      eventSource.addEventListener('reporte_confirmado', aoReceberEventoMapa);
      eventSource.addEventListener('reporte_expirado', aoReceberEventoMapa);

      eventSource.onerror = () => {
        if (!ativo) return;
        setSseConectado(false);
        iniciarPollingFallback();
      };
    } else {
      iniciarPollingFallback();
    }

    return () => {
      ativo = false;
      setSseConectado(false);
      pararPollingFallback();
      eventSource?.close();
    };
  }, [recarregarMapa]);

  return { mapa, loadingMapa, sseConectado, recarregarMapa };
}
