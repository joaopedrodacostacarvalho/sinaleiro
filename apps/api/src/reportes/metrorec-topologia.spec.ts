import { describe, expect, it, vi } from 'vitest';
import {
  Sentido,
  StatusEstacao,
  StatusLinha,
  TipoReporte,
} from '@sinaleiro/types/enums';
import {
  estacaoAtendeLinha,
  resolverSentidosEstacao,
} from './metrorec-topologia.js';
import { StatusService } from './status.service.js';
import { makeEstacao, makeReporte } from '../../test/fixtures.js';

describe('metrorec-topologia — Modelo em Y, Werneck e Integrações VLT', () => {
  it('reconhece "Werneck" no tronco compartilhado da Linha Centro (Centro-1 e Centro-2)', () => {
    const werneck = { nome: 'Werneck', linha_id: 1 };
    const ramalJaboatao = { id: 2, nome: 'Linha Centro - Ramal Jaboatão' };

    expect(estacaoAtendeLinha(werneck, ramalJaboatao)).toBe(true);

    const sentidos = resolverSentidosEstacao('Werneck', [
      Sentido.RECIFE,
      Sentido.CAMARAGIBE,
    ]);
    expect(sentidos).toEqual(
      expect.arrayContaining([
        Sentido.RECIFE,
        Sentido.CAMARAGIBE,
        Sentido.JABOATAO,
      ]),
    );
  });

  it('reconhece Cajueiro Seco como integração tanto do VLT Cabo quanto do VLT Curado', () => {
    const cajueiroSeco = { nome: 'Cajueiro Seco', linha_id: 3 };

    expect(
      estacaoAtendeLinha(cajueiroSeco, {
        id: 4,
        nome: 'Linha Diesel (VLT) - Ramal Cabo',
      }),
    ).toBe(true);

    expect(
      estacaoAtendeLinha(cajueiroSeco, {
        id: 5,
        nome: 'Linha Diesel (VLT) - Ramal Curado',
      }),
    ).toBe(true);

    const sentidos = resolverSentidosEstacao('Cajueiro Seco', [
      Sentido.RECIFE,
      Sentido.CAJUEIRO_SECO,
    ]);
    expect(sentidos).toEqual(
      expect.arrayContaining([
        Sentido.RECIFE,
        Sentido.CAJUEIRO_SECO,
        Sentido.CABO,
        Sentido.SOTAVE,
      ]),
    );
  });

  it('deriva status crítico no Ramal Jaboatão e na Linha Sul quando o tronco compartilhado (Recife/Barro) paralisa', async () => {
    const reporteRepo = {
      find: vi.fn().mockResolvedValue([
        makeReporte({
          tipo: TipoReporte.ESTACAO,
          estacao_id: 1, // Recife (linha_id = 1)
          status_estacao: StatusEstacao.PARALISADA,
          confianca: 30,
        }),
        makeReporte({
          tipo: TipoReporte.ESTACAO,
          estacao_id: 8, // Barro (linha_id = 1)
          status_estacao: StatusEstacao.PARALISADA,
          confianca: 30,
        }),
      ]),
    };

    const estacaoRepo = {
      find: vi.fn().mockResolvedValue([
        makeEstacao({ id: 1, linha_id: 1, nome: 'Recife' }),
        makeEstacao({ id: 8, linha_id: 1, nome: 'Barro' }),
        makeEstacao({ id: 16, linha_id: 2, nome: 'Cavaleiro' }),
        makeEstacao({ id: 20, linha_id: 3, nome: 'Largo da Paz' }),
      ]),
      findOne: vi.fn().mockResolvedValue(null),
    };

    const linhaRepo = {
      find: vi.fn().mockResolvedValue([
        { id: 1, nome: 'Linha Centro - Ramal Camaragibe' },
        { id: 2, nome: 'Linha Centro - Ramal Jaboatão' },
        { id: 3, nome: 'Linha Sul' },
      ]),
    };

    const cache = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn(),
      del: vi.fn(),
    };

    const service = new StatusService(
      reporteRepo as never,
      estacaoRepo as never,
      cache as never,
      linhaRepo as never,
    );

    const mapa = await service.getMapa();
    const porId = new Map(mapa.linhas.map((l) => [l.id, l.status_efetivo]));

    // Recife + Barro paralisadas -> Centro-1 e Centro-2 ficam PARALISADA
    expect(porId.get(1)?.status).toBe(StatusLinha.PARALISADA);
    expect(porId.get(2)?.status).toBe(StatusLinha.PARALISADA);
    // Recife paralisada (1 estação compartilhada) -> Linha Sul entra em ATENCAO
    expect(porId.get(3)?.status).toBe(StatusLinha.ATENCAO);
  });
});
