import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Linha } from '../linhas/entities/linha.entity.js';
import { LinhaSentido } from '../linhas/entities/linha-sentido.entity/linha-sentido.entity.js';
import { Estacao } from '../estacoes/entities/estacao.entity.js';
import { SeedService } from './seeds/seed.service.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationExt = import.meta.url.endsWith('.ts') ? '.ts' : '.js';

function sanitizarDatabaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('channel_binding');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const isProd = process.env.NODE_ENV === 'production';
        const isTest =
          process.env.NODE_ENV === 'test' ||
          Boolean(process.env.VITEST) ||
          Boolean(process.env.E2E_DB_NAME);

        const migrationsRun =
          process.env.TYPEORM_MIGRATIONS_RUN != null
            ? process.env.TYPEORM_MIGRATIONS_RUN === 'true'
            : true;

        const synchronize =
          isProd || migrationsRun
            ? false
            : process.env.TYPEORM_SYNCHRONIZE === 'true';

        const database = isTest
          ? (process.env.E2E_DB_NAME || 'sinaleiro_test')
          : (process.env.DB_NAME || 'sinaleiro');

        const databaseUrl = !isTest ? process.env.DATABASE_URL?.trim() : undefined;
        const usarSsl =
          !isTest &&
          (process.env.DB_SSL === 'true' ||
            Boolean(databaseUrl?.includes('sslmode=require')) ||
            Boolean(process.env.DB_HOST?.includes('neon.tech')));

        const conexaoBase = databaseUrl
          ? { url: sanitizarDatabaseUrl(databaseUrl) }
          : {
            host: process.env.DB_HOST ?? 'postgres',
            port: Number(process.env.DB_PORT ?? 5432),
            username: process.env.DB_USER ?? 'postgres',
            password: process.env.DB_PASSWORD ?? 'postgres',
            database,
          };

        return {
          type: 'postgres',
          ...conexaoBase,
          ssl: usarSsl ? { rejectUnauthorized: false } : false,
          autoLoadEntities: true,
          migrations: [join(__dirname, 'migrations', `*${migrationExt}`)],
          migrationsTransactionMode: 'each',
          retryAttempts: isTest ? 0 : 10,
          synchronize,
          migrationsRun,
        };
      },
    }),
    TypeOrmModule.forFeature([Linha, LinhaSentido, Estacao]),
  ],
  providers: [SeedService],
  exports: [SeedService],
})
export class DatabaseModule { }
