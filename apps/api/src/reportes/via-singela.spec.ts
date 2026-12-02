import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { StatusLinha, TipoReporte } from '@sinaleiro/types/enums';
import { assertAlvoCoerente } from './reportes.regras.js';

describe('Via Singela — validação de alvo e trecho De/Para', () => {
  it('rejeita VIA_SINGELA sem estacao_de_id ou estacao_para_id', () => {
    expect(() =>
      assertAlvoCoerente({
        tipo: TipoReporte.LINHA,
        linha_id: 1,
        status_linha: StatusLinha.VIA_SINGELA,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      assertAlvoCoerente({
        tipo: TipoReporte.LINHA,
        linha_id: 1,
        status_linha: StatusLinha.VIA_SINGELA,
        estacao_de_id: 2,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejeita VIA_SINGELA quando estação De e Para são iguais', () => {
    expect(() =>
      assertAlvoCoerente({
        tipo: TipoReporte.LINHA,
        linha_id: 1,
        status_linha: StatusLinha.VIA_SINGELA,
        estacao_de_id: 3,
        estacao_para_id: 3,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejeita estacao_de_id/estacao_para_id em outros status de linha (NORMAL, ATENCAO, PARALISADA)', () => {
    expect(() =>
      assertAlvoCoerente({
        tipo: TipoReporte.LINHA,
        linha_id: 1,
        status_linha: StatusLinha.ATENCAO,
        estacao_de_id: 2,
        estacao_para_id: 4,
      }),
    ).toThrow(BadRequestException);
  });

  it('aceita VIA_SINGELA com linha_id, estacao_de_id e estacao_para_id distintos', () => {
    expect(() =>
      assertAlvoCoerente({
        tipo: TipoReporte.LINHA,
        linha_id: 1,
        status_linha: StatusLinha.VIA_SINGELA,
        estacao_de_id: 2,
        estacao_para_id: 5,
      }),
    ).not.toThrow();
  });
});
