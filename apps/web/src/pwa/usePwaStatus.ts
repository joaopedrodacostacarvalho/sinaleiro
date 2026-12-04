import { useCallback, useEffect, useState } from 'react';
import {
  aplicarAtualizacaoSwPwa,
  assinarEstadoSwPwa,
  obterEstadoSwPwa,
} from './registerPwa';

export interface StatusPwa {
  online: boolean;
  atualizacaoDisponivel: boolean;
  prontoOffline: boolean;
  aplicarAtualizacao: () => Promise<void>;
}

function lerStatusOnlineInicial(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function usePwaStatus(): StatusPwa {
  const [online, setOnline] = useState<boolean>(lerStatusOnlineInicial);
  const [estadoSw, setEstadoSw] = useState(obterEstadoSwPwa);

  useEffect(() => {
    const aoFicarOnline = () => setOnline(true);
    const aoFicarOffline = () => setOnline(false);

    window.addEventListener('online', aoFicarOnline);
    window.addEventListener('offline', aoFicarOffline);

    const cancelarAssinaturaSw = assinarEstadoSwPwa(() => {
      setEstadoSw(obterEstadoSwPwa());
    });

    return () => {
      window.removeEventListener('online', aoFicarOnline);
      window.removeEventListener('offline', aoFicarOffline);
      cancelarAssinaturaSw();
    };
  }, []);

  const aplicarAtualizacao = useCallback(async () => {
    await aplicarAtualizacaoSwPwa(true);
  }, []);

  return {
    online,
    atualizacaoDisponivel: estadoSw.atualizacaoDisponivel,
    prontoOffline: estadoSw.prontoOffline,
    aplicarAtualizacao,
  };
}
