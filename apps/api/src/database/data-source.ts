import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DataSource } from 'typeorm';

const __dirname = dirname(fileURLToPath(import.meta.url));

const loadEnvFile = (
  process as { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (typeof loadEnvFile === 'function') {
  for (const envPath of ['../../.env', '.env']) {
    try {
      loadEnvFile(envPath);
    } catch {
      // Ignora se o arquivo não existir (ex.: variáveis injetadas pelo Docker ou CI)
    }
  }
}

function sanitizarDatabaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('channel_binding');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const databaseUrl = process.env.DATABASE_URL?.trim();
const usarSsl =
  process.env.DB_SSL === 'true' ||
  Boolean(databaseUrl?.includes('sslmode=require')) ||
  Boolean(process.env.DB_HOST?.includes('neon.tech'));

export const AppDataSource = new DataSource({
  type: 'postgres',
  ...(databaseUrl
    ? { url: sanitizarDatabaseUrl(databaseUrl) }
    : {
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME ?? 'sinaleiro',
    }),
  ssl: usarSsl ? { rejectUnauthorized: false } : false,
  entities: [join(__dirname, '..', '**', '*.entity.js')],
  migrations: [join(__dirname, 'migrations', '*.js')],
  migrationsTransactionMode: 'each',
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production',
});
