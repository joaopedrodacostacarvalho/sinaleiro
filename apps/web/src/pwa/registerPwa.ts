/// <reference types="vite-plugin-pwa/client" />
import { registerSW } from 'virtual:pwa-register';

export interface OpcoesRegistroPwa {
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
  onRegisterError?: (erro: unknown) => void;
}

export interface ControlePwa {
  suportado: boolean;
  atualizarServiceWorker: (reloadPage?: boolean) => Promise<void>;
}

export interface EstadoSwPwa {
  atualizacaoDisponivel: boolean;
  prontoOffline: boolean;
}

export type FuncaoRegisterSW = typeof registerSW;

let estadoSwAtual: EstadoSwPwa = {
  atualizacaoDisponivel: false,
  prontoOffline: false,
};

let updaterServiceWorkerAtual: (reloadPage?: boolean) => Promise<void> = async () =>
  undefined;

const listenersEstadoSw = new Set<() => void>();

function notificarListenersSw(): void {
  for (const listener of listenersEstadoSw) {
    listener();
  }
}

export function obterEstadoSwPwa(): EstadoSwPwa {
  return estadoSwAtual;
}

export function assinarEstadoSwPwa(listener: () => void): () => void {
  listenersEstadoSw.add(listener);
  return () => {
    listenersEstadoSw.delete(listener);
  };
}

export function aplicarAtualizacaoSwPwa(reloadPage = true): Promise<void> {
  return updaterServiceWorkerAtual(reloadPage);
}

export function registrarServiceWorkerPwa(
  opcoes: OpcoesRegistroPwa = {},
  registerSwFn: FuncaoRegisterSW = registerSW,
): ControlePwa {
  estadoSwAtual = {
    atualizacaoDisponivel: false,
    prontoOffline: false,
  };
  notificarListenersSw();

  if (typeof navigator === 'undefined' || !navigator.serviceWorker) {
    updaterServiceWorkerAtual = async () => undefined;
    return {
      suportado: false,
      atualizarServiceWorker: updaterServiceWorkerAtual,
    };
  }

  const updateSW = registerSwFn({
    immediate: true,
    onNeedRefresh: () => {
      estadoSwAtual = { ...estadoSwAtual, atualizacaoDisponivel: true };
      notificarListenersSw();
      opcoes.onNeedRefresh?.();
    },
    onOfflineReady: () => {
      estadoSwAtual = { ...estadoSwAtual, prontoOffline: true };
      notificarListenersSw();
      opcoes.onOfflineReady?.();
    },
    onRegisterError: opcoes.onRegisterError,
  });

  updaterServiceWorkerAtual = updateSW;

  return {
    suportado: true,
    atualizarServiceWorker: updateSW,
  };
}
