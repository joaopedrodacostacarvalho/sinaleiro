import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveEstacaoESentidoSotave1796500000000
  implements MigrationInterface {
  name = 'RemoveEstacaoESentidoSotave1796500000000';
  readonly transaction = false;

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."linha_sentido_sentido_enum" ADD VALUE IF NOT EXISTS 'CURADO'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."trem_sentido_enum" ADD VALUE IF NOT EXISTS 'CURADO'`,
    );

    // Atualiza sentidos do VLT Ramal Curado para CURADO e CAJUEIRO_SECO
    await queryRunner.query(`
      INSERT INTO "linha_sentido" ("linha_id", "sentido")
      SELECT "id", 'CURADO'::"public"."linha_sentido_sentido_enum"
      FROM "linha"
      WHERE "nome" ILIKE '%curado%'
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "linha_sentido" ("linha_id", "sentido")
      SELECT "id", 'CAJUEIRO_SECO'::"public"."linha_sentido_sentido_enum"
      FROM "linha"
      WHERE "nome" ILIKE '%curado%'
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      DELETE FROM "linha_sentido"
      WHERE "sentido" = 'SOTAVE'
         OR (
           "sentido" = 'RECIFE'
           AND "linha_id" IN (SELECT "id" FROM "linha" WHERE "nome" ILIKE '%curado%')
         )
    `);

    await queryRunner.query(`
      UPDATE "trem"
      SET "sentido" = 'CURADO'
      WHERE "sentido" = 'SOTAVE'
    `);

    // Desvincula referências em trem (caso a coluna exista) e remove reportes/estação Sotave
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'trem'
            AND column_name = 'estacao_atual_id'
        ) THEN
          EXECUTE '
            UPDATE "trem"
            SET "estacao_atual_id" = NULL
            WHERE "estacao_atual_id" IN (
              SELECT "id" FROM "estacao" WHERE LOWER(TRIM("nome")) = ''sotave''
            )
          ';
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      DELETE FROM "reporte"
      WHERE "estacao_id" IN (
        SELECT "id" FROM "estacao" WHERE LOWER(TRIM("nome")) = 'sotave'
      )
    `);

    await queryRunner.query(`
      DELETE FROM "estacao"
      WHERE LOWER(TRIM("nome")) = 'sotave'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "estacao" ("nome", "latitude", "longitude", "linha_id")
      SELECT 'Sotave', -8.156111, -34.946944, "id"
      FROM "linha"
      WHERE "nome" ILIKE '%curado%'
        AND NOT EXISTS (
          SELECT 1 FROM "estacao" WHERE LOWER(TRIM("nome")) = 'sotave'
        )
      LIMIT 1
    `);
  }
}
