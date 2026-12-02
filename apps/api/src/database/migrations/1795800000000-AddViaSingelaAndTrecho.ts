import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddViaSingelaAndTrecho1795800000000 implements MigrationInterface {
  name = 'AddViaSingelaAndTrecho1795800000000';
  transaction = false;

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "public"."reporte_status_linha_enum"
      ADD VALUE IF NOT EXISTS 'VIA_SINGELA'
    `);

    await queryRunner.query(`
      ALTER TABLE "reporte"
      ADD COLUMN IF NOT EXISTS "estacao_de_id" integer NULL,
      ADD COLUMN IF NOT EXISTS "estacao_para_id" integer NULL
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "reporte"
        ADD CONSTRAINT "FK_reporte_estacao_de"
        FOREIGN KEY ("estacao_de_id") REFERENCES "estacao"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "reporte"
        ADD CONSTRAINT "FK_reporte_estacao_para"
        FOREIGN KEY ("estacao_para_id") REFERENCES "estacao"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE "reporte" DROP CONSTRAINT IF EXISTS "reporte_alvo_unico"
    `);

    await queryRunner.query(`
      ALTER TABLE "reporte"
      ADD CONSTRAINT "reporte_alvo_unico" CHECK (
        (tipo = 'ESTACAO'
          AND estacao_id IS NOT NULL AND status_estacao IS NOT NULL
          AND linha_id IS NULL AND trem_id IS NULL
          AND status_linha IS NULL AND status_trem IS NULL
          AND estacao_de_id IS NULL AND estacao_para_id IS NULL)
        OR
        (tipo = 'LINHA'
          AND linha_id IS NOT NULL AND status_linha IS NOT NULL
          AND estacao_id IS NULL AND trem_id IS NULL
          AND status_estacao IS NULL AND status_trem IS NULL
          AND (
            (status_linha = 'VIA_SINGELA'
              AND estacao_de_id IS NOT NULL
              AND estacao_para_id IS NOT NULL
              AND estacao_de_id <> estacao_para_id)
            OR
            (status_linha <> 'VIA_SINGELA'
              AND estacao_de_id IS NULL
              AND estacao_para_id IS NULL)
          ))
        OR
        (tipo = 'TREM'
          AND trem_id IS NOT NULL AND estacao_id IS NOT NULL AND status_trem IS NOT NULL
          AND linha_id IS NULL AND status_estacao IS NULL AND status_linha IS NULL
          AND estacao_de_id IS NULL AND estacao_para_id IS NULL)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "reporte" DROP CONSTRAINT IF EXISTS "reporte_alvo_unico"
    `);

    await queryRunner.query(`
      DELETE FROM "reporte" WHERE "status_linha"::text = 'VIA_SINGELA'
    `);

    await queryRunner.query(`
      ALTER TABLE "reporte"
      DROP CONSTRAINT IF EXISTS "FK_reporte_estacao_para",
      DROP CONSTRAINT IF EXISTS "FK_reporte_estacao_de",
      DROP COLUMN IF EXISTS "estacao_para_id",
      DROP COLUMN IF EXISTS "estacao_de_id"
    `);

    await queryRunner.query(`
      ALTER TABLE "reporte"
      ADD CONSTRAINT "reporte_alvo_unico" CHECK (
        (tipo = 'ESTACAO'
          AND estacao_id IS NOT NULL AND status_estacao IS NOT NULL
          AND linha_id IS NULL AND trem_id IS NULL
          AND status_linha IS NULL AND status_trem IS NULL)
        OR
        (tipo = 'LINHA'
          AND linha_id IS NOT NULL AND status_linha IS NOT NULL
          AND estacao_id IS NULL AND trem_id IS NULL
          AND status_estacao IS NULL AND status_trem IS NULL)
        OR
        (tipo = 'TREM'
          AND trem_id IS NOT NULL AND estacao_id IS NOT NULL AND status_trem IS NOT NULL
          AND linha_id IS NULL AND status_estacao IS NULL AND status_linha IS NULL)
      )
    `);
  }
}
