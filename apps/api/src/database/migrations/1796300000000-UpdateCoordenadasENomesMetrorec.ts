import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateCoordenadasENomesMetrorec1796300000000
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ tabela }] = (await queryRunner.query(
      `SELECT to_regclass('public.estacao') AS tabela`,
    )) as Array<{ tabela: string | null }>;

    if (!tabela) {
      return;
    }

    await queryRunner.query(
      `UPDATE estacao SET nome = 'Edgar Werneck' WHERE nome = 'Werneck'`,
    );
  }
}
