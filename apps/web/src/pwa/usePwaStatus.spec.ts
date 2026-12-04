import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registrarServiceWorkerPwa, type FuncaoRegisterSW } from './registerPwa';
import { usePwaStatus } from './usePwaStatus';

describe('usePwaStatus', () => {
  const onlineOriginal = navigator.onLine;
  const swOriginal = navigator.serviceWorker;

  afterEach(() => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: onlineOriginal,
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: swOriginal,
    });
    vi.restoreAllMocks();
  });

  it('acompanha transições offline e online do navegador', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });

    const { result } = renderHook(() => usePwaStatus());
    expect(result.current.online).toBe(true);

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });

    expect(result.current.online).toBe(false);

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: true,
      });
      window.dispatchEvent(new Event('online'));
    });

    expect(result.current.online).toBe(true);
  });

  it('expõe atualizacaoDisponivel quando o Service Worker dispara onNeedRefresh e aplica reload', async () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {},
    });

    let dispararNeedRefresh: (() => void) | undefined;
    const updateSwMock = vi
      .fn<(reloadPage?: boolean) => Promise<void>>()
      .mockResolvedValue(undefined);

    const registerSwMock = vi.fn<FuncaoRegisterSW>((opts) => {
      dispararNeedRefresh = opts?.onNeedRefresh;
      return updateSwMock;
    });

    registrarServiceWorkerPwa({}, registerSwMock);

    const { result } = renderHook(() => usePwaStatus());
    expect(result.current.atualizacaoDisponivel).toBe(false);

    act(() => {
      dispararNeedRefresh?.();
    });

    expect(result.current.atualizacaoDisponivel).toBe(true);

    await act(async () => {
      await result.current.aplicarAtualizacao();
    });

    expect(updateSwMock).toHaveBeenCalledWith(true);
  });
});
