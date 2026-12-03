import type { MigrationInterface, QueryRunner } from 'typeorm';
import { ESTACOES_METROREC_COMPLETO } from '../seeds/metrorec.data.js';

export class SyncExactOsmCoordenadasMetrorec1796400000000
  implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const [{ tabela }] = (await queryRunner.query(
      `SELECT to_regclass('public.estacao') AS tabela`,
    )) as Array<{ tabela: string | null }>;

    if (!tabela) {
      return;
    }

    await queryRunner.query(
      `UPDATE estacao SET nome = 'Werneck' WHERE nome = 'Edgar Werneck'`,
    );

    for (const estacao of ESTACOES_METROREC_COMPLETO) {
      await queryRunner.query(
        `UPDATE estacao SET latitude = $1, longitude = $2 WHERE nome = $3`,
        [estacao.latitude, estacao.longitude, estacao.nome],
      );
    }
  }

  public async down(): Promise<void> {
    // Coordenadas anteriores eram aproximadas; rollback não aplicável.
  }
}
