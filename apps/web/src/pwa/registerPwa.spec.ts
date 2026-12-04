import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  registrarServiceWorkerPwa,
  type FuncaoRegisterSW,
} from './registerPwa';

describe('registrarServiceWorkerPwa', () => {
  const swOriginal = navigator.serviceWorker;

  afterEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: swOriginal,
    });
    vi.restoreAllMocks();
  });

  it('não lança erro e retorna updater no-op quando serviceWorker não é suportado', () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: undefined,
    });

    const registerSwMock = vi.fn<FuncaoRegisterSW>();
    const controle = registrarServiceWorkerPwa({}, registerSwMock);

    expect(registerSwMock).not.toHaveBeenCalled();
    expect(controle.suportado).toBe(false);
    expect(() => controle.atualizarServiceWorker(true)).not.toThrow();
  });

  it('registra o Service Worker com immediate=true e encaminha callbacks de atualização e offline', () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {},
    });

    const updateSwMock = vi
      .fn<(reloadPage?: boolean) => Promise<void>>()
      .mockResolvedValue(undefined);

    const registerSwMock = vi.fn<FuncaoRegisterSW>((opts) => {
      opts?.onNeedRefresh?.();
      opts?.onOfflineReady?.();
      return updateSwMock;
    });

    const onNeedRefresh = vi.fn();
    const onOfflineReady = vi.fn();

    const controle = registrarServiceWorkerPwa(
      { onNeedRefresh, onOfflineReady },
      registerSwMock,
    );

    expect(controle.suportado).toBe(true);
    expect(registerSwMock).toHaveBeenCalledWith(
      expect.objectContaining({ immediate: true }),
    );
    expect(onNeedRefresh).toHaveBeenCalledTimes(1);
    expect(onOfflineReady).toHaveBeenCalledTimes(1);

    void controle.atualizarServiceWorker(true);
    expect(updateSwMock).toHaveBeenCalledWith(true);
  });
});
