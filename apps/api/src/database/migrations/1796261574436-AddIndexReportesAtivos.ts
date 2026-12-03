import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddIndexReportesAtivos1796261574436 implements MigrationInterface {

	name = 'AddIndexReportesAtivos1796261574436';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_reporte_tipo_trem_data_criacao"
      ON "reporte" ("tipo", "trem_id", "data_hora_criacao" DESC)
      WHERE "trem_id" IS NOT NULL
    `);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_reporte_tipo_trem_data_criacao"
    `);
	}
}
