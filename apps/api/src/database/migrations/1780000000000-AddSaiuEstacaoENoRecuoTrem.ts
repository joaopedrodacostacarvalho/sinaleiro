import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSaiuEstacaoENoRecuoTrem1780000000000
  implements MigrationInterface {
  name = 'AddSaiuEstacaoENoRecuoTrem1780000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."reporte_status_trem_enum" ADD VALUE IF NOT EXISTS 'SAIU_ESTACAO'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."reporte_status_trem_enum" ADD VALUE IF NOT EXISTS 'NO_RECUO'`,
    );
  }

  public async down(): Promise<void> {
    // Enums no PostgreSQL não suportam remoção direta de valores sem recriar o tipo
  }
}
