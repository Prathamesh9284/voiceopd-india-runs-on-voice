import { mkdir } from 'node:fs/promises';
import { getEnv } from '@/lib/config/env';
import { runMigrations } from './migrate';
import * as schema from './schema';
import { seedIfEmpty } from './seed';

let dbPromise;

// One connection per server process. A failed connect is not cached so the next request retries.
export function getDb() {
  dbPromise ??= connect().catch((err) => {
    dbPromise = undefined;
    throw err;
  });
  return dbPromise;
}

export function resetDbForTests() {
  dbPromise = undefined;
}

async function connect() {
  const url = getEnv().databaseUrl;
  if (url) {
    const pg = (await import('pg')).default;
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const needsSsl = /supabase\.(co|com)|sslmode=require/.test(url);
    const pool = new pg.Pool({ connectionString: url, ssl: needsSsl ? { rejectUnauthorized: false } : undefined });
    return prepare(drizzle({ client: pool, schema }), (text) => pool.query(text));
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const dir = getEnv().pgliteDir;
  if (!dir.startsWith('memory://')) await mkdir(dir, { recursive: true });
  const client = new PGlite(dir);
  return prepare(drizzle({ client, schema }), (text) => client.exec(text));
}

async function prepare(db, exec) {
  await runMigrations(db, exec);
  await seedIfEmpty(db);
  return db;
}
