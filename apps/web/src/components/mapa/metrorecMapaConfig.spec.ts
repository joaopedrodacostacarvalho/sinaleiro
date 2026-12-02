import { describe, expect, it } from 'vitest';
import { StatusTrem } from '@sinaleiro/types';
import {
  calcularPosicaoTremNoTrilho,
  criarIconeTrem,
  formatarTempoRelativoTrem,
} from './metrorecMapaConfig';

describe('metrorecMapaConfig — marcador e deslocamento de trem', () => {
  const estacoes = [
    { id: 1, linha_id: 1, nome: 'Recife', latitude: -8.0678, longitude: -34.8851, status_efetivo: 'NORMAL' },
    { id: 2, linha_id: 1, nome: 'Joana Bezerra', latitude: -8.0736, longitude: -34.8964, status_efetivo: 'NORMAL' },
    { id: 3, linha_id: 1, nome: 'Afogados', latitude: -8.0772, longitude: -34.9094, status_efetivo: 'NORMAL' },
  ] as any;

  it('formata tempo relativo em minutos ou "agora" quando < 1 min', () => {
    const agora = Date.parse('2026-12-02T01:10:00.000Z');
    expect(formatarTempoRelativoTrem('2026-12-02T01:09:40.000Z', agora)).toBe('agora');
    expect(formatarTempoRelativoTrem('2026-12-02T01:03:00.000Z', agora)).toBe('há 7 min');
  });

  it('desloca o trem suavemente no sentido do destino quando status é SAIU_ESTACAO', () => {
    const agora = Date.parse('2026-12-02T01:10:00.000Z');
    const trem = {
      id: 't-26',
      linha_id: 1,
      id_vagao: '26',
      sentido: 'CAMARAGIBE',
      estacao_atual_id: 2,
      latitude: -8.0736,
      longitude: -34.8964,
      ultimo_avistamento_em: '2026-12-02T01:08:00.000Z',
      status_efetivo: StatusTrem.SAIU_ESTACAO,
    } as any;

    const pos = calcularPosicaoTremNoTrilho(trem, estacoes, estacoes, agora)!;

    expect(pos[1]).toBeLessThan(-34.8964);
    expect(pos[1]).toBeGreaterThan(-34.9094);
  });

  it('renderiza prefixo, destino, status e subtítulo "Saiu AFG · há 7 min" no DivIcon', () => {
    const agora = Date.parse('2026-12-02T01:10:00.000Z');
    const icon = criarIconeTrem(
      {
        id: 't-26',
        linha_id: 1,
        id_vagao: '26',
        sentido: 'CAMARAGIBE',
        ultimo_avistamento_em: '2026-12-02T01:03:00.000Z',
        status_efetivo: StatusTrem.SAIU_ESTACAO,
      } as any,
      false,
      'Afogados',
      agora,
    );

    const html = String(icon.options.html);
    expect(html).toContain('#26');
    expect(html).toContain('→CAM');
    expect(html).toContain('SAIU');
    expect(html).toContain('Saiu AFG · há 7 min');
  });
});
