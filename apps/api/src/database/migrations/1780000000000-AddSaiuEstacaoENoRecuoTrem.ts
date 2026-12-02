import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSaiuEstacaoENoRecuoTrem1780000000000
  implements MigrationInterface {
  name = 'AddSaiuEstacaoENoRecuoTrem1780000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE
        enum_type_name text;
      BEGIN
        SELECT udt_name INTO enum_type_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'reportes'
          AND column_name = 'status_trem';

        IF enum_type_name IS NOT NULL AND enum_type_name NOT IN ('varchar', 'text', 'bpchar') THEN
          EXECUTE format('ALTER TYPE public.%I ADD VALUE IF NOT EXISTS ''SAIU_ESTACAO''', enum_type_name);
          EXECUTE format('ALTER TYPE public.%I ADD VALUE IF NOT EXISTS ''NO_RECUO''', enum_type_name);
        END IF;
      END
      $$;
    `);
  }

  public async down(): Promise<void> {
    // Enums no PostgreSQL não suportam remoção direta de valores sem recriar o tipo
  }
}
