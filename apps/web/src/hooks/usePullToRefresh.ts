import { useEffect, useRef, useState } from 'react';

interface UsePullToRefreshParams {
  habilitado: boolean;
  onRefresh: () => Promise<void> | void;
  limiarPx?: number;
}

export function usePullToRefresh({
  habilitado,
  onRefresh,
  limiarPx = 72,
}: UsePullToRefreshParams) {
  const [distanciaPuxada, setDistanciaPuxada] = useState(0);
  const [recarregando, setRecarregando] = useState(false);

  const inicioYRef = useRef<number | null>(null);
  const distanciaAtualRef = useRef(0);
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!habilitado) return;

    function handleTouchStart(e: TouchEvent) {
      if (recarregando || e.touches.length !== 1) return;
      const touchY = e.touches[0].clientY;
      // Inicia gesto quando o toque parte da zona superior (AppBar + faixa de filtros)
      if (touchY <= 124) {
        inicioYRef.current = touchY;
      } else {
        inicioYRef.current = null;
      }
    }

    function handleTouchMove(e: TouchEvent) {
      if (inicioYRef.current === null || recarregando) return;
      const deltaY = e.touches[0].clientY - inicioYRef.current;
      if (deltaY > 0) {
        const amortecido = Math.min(limiarPx * 1.4, deltaY * 0.55);
        distanciaAtualRef.current = amortecido;
        setDistanciaPuxada(amortecido);
      } else {
        distanciaAtualRef.current = 0;
        setDistanciaPuxada(0);
      }
    }

    async function handleTouchEnd() {
      if (inicioYRef.current === null) return;
      inicioYRef.current = null;
      const puxado = distanciaAtualRef.current;
      distanciaAtualRef.current = 0;
      setDistanciaPuxada(0);

      if (puxado >= limiarPx && !recarregando) {
        setRecarregando(true);
        try {
          await onRefreshRef.current();
        } finally {
          setRecarregando(false);
        }
      }
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [habilitado, limiarPx, recarregando]);

  return {
    distanciaPuxada,
    recarregando,
    prontoParaSoltar: distanciaPuxada >= limiarPx,
  };
}
