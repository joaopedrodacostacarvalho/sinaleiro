import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapaResponse } from '../api/mapa';
import { salvarSnapshotMapaOffline, lerSnapshotMapaOffline, CACHE_MAPA_STORAGE_KEY, limparSnapshotMapaOffline, formatarHorarioSincronizacao } from './mapaOfflineCache';

const MAPA_EXEMPLO: MapaResponse = {
  atualizado_em: '2026-12-03T20:00:00.000Z',
  linhas: [
    {
      id: 1,
      nome: 'Linha Centro - Camaragibe',
      cor: '#dc2626',
      status_efetivo: 'NORMAL',
      sentidos: ['RECIFE', 'CAMARAGIBE'],
      estacoes: [
        {
          id: 10,
          nome: 'Coqueiral',
          latitude: -8.091437,
          longitude: -34.964716,
          linha_id: 1,
          status_efetivo: 'NORMAL',
        },
      ],
      trens: [],
    },
  ],
};

describe('mapaOfflineCache', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('salva e recupera o último snapshot válido do mapa com timestamp de sincronização', () => {
    const salvo = salvarSnapshotMapaOffline(
      MAPA_EXEMPLO,
      new Date('2026-12-03T20:05:00.000Z'),
    );

    expect(salvo).toBe(true);

    const recuperado = lerSnapshotMapaOffline();
    expect(recuperado).not.toBeNull();
    expect(recuperado?.mapa.linhas).toHaveLength(1);
    expect(recuperado?.mapa.linhas[0].estacoes[0].nome).toBe('Coqueiral');
    expect(recuperado?.salvoEm).toBe('2026-12-03T20:05:00.000Z');
  });

  it('ignora JSON corrompido ou estrutura inválida sem lançar exceção', () => {
    localStorage.setItem(CACHE_MAPA_STORAGE_KEY, '{json-invalido');
    expect(lerSnapshotMapaOffline()).toBeNull();

    localStorage.setItem(
      CACHE_MAPA_STORAGE_KEY,
      JSON.stringify({ salvoEm: '2026-12-03T20:00:00.000Z', mapa: {} }),
    );
    expect(lerSnapshotMapaOffline()).toBeNull();
  });

  it('não quebra quando localStorage.setItem falha por quota excedida', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    expect(() => salvarSnapshotMapaOffline(MAPA_EXEMPLO)).not.toThrow();
    expect(salvarSnapshotMapaOffline(MAPA_EXEMPLO)).toBe(false);
  });

  it('limpa o snapshot armazenado e formata horário HH:MM em pt-BR', () => {
    salvarSnapshotMapaOffline(MAPA_EXEMPLO);
    limparSnapshotMapaOffline();
    expect(lerSnapshotMapaOffline()).toBeNull();

    const formatado = formatarHorarioSincronizacao('2026-12-03T20:15:00.000Z');
    expect(formatado).toMatch(/^\d{2}:\d{2}$/);
    expect(formatarHorarioSincronizacao('data-invalida')).toBeNull();
  });
});
