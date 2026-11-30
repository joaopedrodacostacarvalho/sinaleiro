import { useCallback, useEffect, useState } from 'react';

interface GeolocationState {
  coords: { lat: number; lng: number } | null;
  accuracy: number | null;
  error: string | null;
  loading: boolean;
  isMocked: boolean;
  refresh: () => void;
}

function lerCoordsSimuladas(): { lat: number; lng: number } | null {
  if (!import.meta.env.DEV) return null;

  // 1. Prioriza override rápido via localStorage (sem precisar reiniciar Vite)
  try {
    const rawStorage = window.localStorage.getItem('sinaleiro:mock_coords');
    if (rawStorage) {
      const parsed = JSON.parse(rawStorage) as { lat?: unknown; lng?: unknown };
      const lat = Number(parsed.lat);
      const lng = Number(parsed.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        return { lat, lng };
      }
    }
  } catch {
    // Ignora JSON inválido no localStorage
  }

  // 2. Fallback para .env.local
  const rawLat = import.meta.env.VITE_MOCK_LAT;
  const rawLng = import.meta.env.VITE_MOCK_LNG;
  if (rawLat == null || rawLng == null || rawLat === '' || rawLng === '') {
    return null;
  }
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    return { lat, lng };
  }
  return null;
}

export function useGeolocation(): GeolocationState {
  const [state, setState] = useState<Omit<GeolocationState, 'refresh'>>(() => {
    const mock = lerCoordsSimuladas();
    if (mock) {
      return {
        coords: mock,
        accuracy: 10,
        error: null,
        loading: false,
        isMocked: true,
      };
    }

    if (!('geolocation' in navigator)) {
      return {
        coords: null,
        accuracy: null,
        error: 'Geolocalização indisponível neste navegador',
        loading: false,
        isMocked: false,
      };
    }

    return {
      coords: null,
      accuracy: null,
      error: null,
      loading: true,
      isMocked: false,
    };
  });

  const refresh = useCallback(() => {
    const mockAtual = lerCoordsSimuladas();
    if (mockAtual) {
      setState({
        coords: mockAtual,
        accuracy: 10,
        error: null,
        loading: false,
        isMocked: true,
      });
      return;
    }

    if (!('geolocation' in navigator)) {
      setState({
        coords: null,
        accuracy: null,
        error: 'Geolocalização indisponível neste navegador',
        loading: false,
        isMocked: false,
      });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null, isMocked: false }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
          error: null,
          loading: false,
          isMocked: false,
        });
      },
      (err) => {
        setState({
          coords: null,
          accuracy: null,
          error: err.message,
          loading: false,
          isMocked: false,
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  }, []);

  useEffect(() => {
    if (lerCoordsSimuladas() || !('geolocation' in navigator)) {
      return;
    }

    let ativo = true;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!ativo) return;
        setState({
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
          error: null,
          loading: false,
          isMocked: false,
        });
      },
      (err) => {
        if (!ativo) return;
        setState({
          coords: null,
          accuracy: null,
          error: err.message,
          loading: false,
          isMocked: false,
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );

    return () => {
      ativo = false;
    };
  }, []);

  return { ...state, refresh };
}
