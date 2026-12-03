import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  ESTACOES_METROREC_COMPLETO,
  METROREC_DATA,
} from '../seeds/metrorec.data.js';

export class UpdateCoordenadasENomesMetrorec1796300000000
  implements MigrationInterface {
  name = 'UpdateCoordenadasENomesMetrorec1796300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const [{ tabela }] = (await queryRunner.query(
      `SELECT to_regclass('public.estacoes') AS tabela`,
    )) as Array<{ tabela: string | null }>;

    // Em banco novo, a tabela será criada pelo synchronize e populada pelo MetrorecSeed
    if (!tabela) {
      return;
    }

    await queryRunner.query(
      `UPDATE estacoes SET nome = 'Werneck' WHERE nome = 'Edgar Werneck'`,
    );

    for (const estacao of ESTACOES_METROREC_COMPLETO) {
      await queryRunner.query(
        `UPDATE estacoes SET latitude = $1, longitude = $2 WHERE nome = $3`,
        [estacao.latitude, estacao.longitude, estacao.nome],
      );
    }

    for (const linha of METROREC_DATA) {
      await queryRunner.query(
        `UPDATE linhas SET cor = $1 WHERE nome = $2`,
        [linha.cor, linha.nome],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE estacoes SET nome = 'Edgar Werneck' WHERE nome = 'Werneck'`,
    );
  }
}
