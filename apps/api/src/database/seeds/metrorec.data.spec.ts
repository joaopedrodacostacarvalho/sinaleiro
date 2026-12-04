import { describe, expect, it } from 'vitest';
import { haversineMetros } from '../../common/geo/haversine.js';
import {
  ESTACOES_METROREC_COMPLETO,
  METROREC_DATA,
} from './metrorec.data.js';
import { Sentido } from '@sinaleiro/types/enums';

describe('METROREC_DATA — Topologia em Y, Integrações e Coordenadas Oficiais', () => {
  it('cadastra exatamente 36 estações físicas únicas sem duplicatas no seed', () => {
    expect(ESTACOES_METROREC_COMPLETO).toHaveLength(36);

    const nomesCatalogo = ESTACOES_METROREC_COMPLETO.map((e) => e.nome);
    expect(new Set(nomesCatalogo).size).toBe(36);

    const estacoesSeed = METROREC_DATA.flatMap((linha) => linha.estacoes);
    expect(estacoesSeed).toHaveLength(36);
    expect(new Set(estacoesSeed.map((e) => e.nome)).size).toBe(36);
  });

  it('utiliza a nomenclatura oficial "Werneck" e as cores oficiais das linhas', () => {
    const nomes = new Set(ESTACOES_METROREC_COMPLETO.map((e) => e.nome));
    expect(nomes.has('Werneck')).toBe(true);
    expect(nomes.has('Edgar Werneck')).toBe(false);

    const porNomeLinha = new Map(METROREC_DATA.map((l) => [l.nome, l]));
    expect(porNomeLinha.get('Linha Centro - Ramal Camaragibe')?.cor).toBe('#F37021');
    expect(porNomeLinha.get('Linha Centro - Ramal Jaboatão')?.cor).toBe('#E31C23');
    expect(porNomeLinha.get('Linha Sul')?.cor).toBe('#0054A6');
    expect(porNomeLinha.get('Linha Diesel (VLT) - Ramal Cabo')?.cor).toBe('#00A651');
    expect(porNomeLinha.get('Linha Diesel (VLT) - Ramal Curado')?.cor).toBe('#6B7280');
  });

  it('representa o modelo em Y da Linha Centro e todas as estações de integração nos percursos', () => {
    const porNomeLinha = new Map(METROREC_DATA.map((l) => [l.nome, l]));

    const centro1 = porNomeLinha.get('Linha Centro - Ramal Camaragibe')!;
    const centro2 = porNomeLinha.get('Linha Centro - Ramal Jaboatão')!;
    const sul = porNomeLinha.get('Linha Sul')!;
    const vltCabo = porNomeLinha.get('Linha Diesel (VLT) - Ramal Cabo')!;
    const vltCurado = porNomeLinha.get('Linha Diesel (VLT) - Ramal Curado')!;

    expect(centro1.percursoCompleto).toHaveLength(15);
    expect(centro1.percursoCompleto[0]).toBe('Recife');
    expect(centro1.percursoCompleto[9]).toBe('Coqueiral');
    expect(centro1.percursoCompleto[14]).toBe('Camaragibe');

    expect(centro2.percursoCompleto).toHaveLength(14);
    expect(centro2.percursoCompleto.slice(0, 10)).toEqual(
      centro1.percursoCompleto.slice(0, 10),
    );
    expect(centro2.percursoCompleto.slice(10)).toEqual([
      'Cavaleiro',
      'Floriano',
      'Engenho Velho',
      'Jaboatão',
    ]);

    expect(sul.percursoCompleto).toHaveLength(12);
    expect(sul.percursoCompleto[0]).toBe('Recife');
    expect(sul.percursoCompleto[1]).toBe('Joana Bezerra');
    expect(sul.percursoCompleto[11]).toBe('Cajueiro Seco');

    expect(vltCabo.percursoCompleto).toHaveLength(6);
    expect(vltCabo.percursoCompleto[0]).toBe('Cajueiro Seco');
    expect(vltCabo.percursoCompleto[5]).toBe('Cabo');

    expect(vltCurado.percursoCompleto).toEqual([
      'Cajueiro Seco',
      'Marcos Freire',
      'Jorge Lins',
      'Curado',
    ]);
  });

  it('possui coordenadas válidas na RMR e distâncias plausíveis entre estações consecutivas', () => {
    const mapaEstacoes = new Map(
      ESTACOES_METROREC_COMPLETO.map((e) => [e.nome, e]),
    );

    for (const estacao of ESTACOES_METROREC_COMPLETO) {
      expect(estacao.latitude).toBeGreaterThanOrEqual(-8.32);
      expect(estacao.latitude).toBeLessThanOrEqual(-7.98);
      expect(estacao.longitude).toBeGreaterThanOrEqual(-35.08);
      expect(estacao.longitude).toBeLessThanOrEqual(-34.86);
    }

    for (const linha of METROREC_DATA) {
      for (let i = 0; i < linha.percursoCompleto.length - 1; i++) {
        const atual = mapaEstacoes.get(linha.percursoCompleto[i])!;
        const proxima = mapaEstacoes.get(linha.percursoCompleto[i + 1])!;
        expect(atual).toBeDefined();
        expect(proxima).toBeDefined();

        const distancia = haversineMetros(
          { lat: atual.latitude, lng: atual.longitude },
          { lat: proxima.latitude, lng: proxima.longitude },
        );
        const isVltSuburbano = linha.nome.toLowerCase().includes('vlt');
        const tetoDistanciaMetros = isVltSuburbano ? 7_000 : 3_500;

        expect(distancia).toBeGreaterThanOrEqual(350);
        expect(distancia).toBeLessThanOrEqual(tetoDistanciaMetros);
      }
    }
  });

  it('não inclui a estação inexistente Sotave e mantém exatamente 4 paradas no VLT Curado', () => {
    const nomes = ESTACOES_METROREC_COMPLETO.map((e) => e.nome.toLowerCase());
    expect(nomes).not.toContain('sotave');
    expect(nomes).not.toContain('muribeca');

    const vltCurado = METROREC_DATA.find((l) =>
      l.nome.toLowerCase().includes('curado'),
    );
    expect(vltCurado?.percursoCompleto).toEqual([
      'Cajueiro Seco',
      'Marcos Freire',
      'Jorge Lins',
      'Curado',
    ]);
    expect(vltCurado?.sentidos).toEqual([
      Sentido.CURADO,
      Sentido.CAJUEIRO_SECO,
    ]);
  });
});
