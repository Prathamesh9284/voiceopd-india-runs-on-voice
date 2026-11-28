import { sql } from 'drizzle-orm';
import { MIGRATIONS } from './migrations';

// `exec` runs multi-statement SQL (Drizzle's execute cannot on PGlite);
// `db` is used for the single-statement bookkeeping queries.
export async function runMigrations(db, exec) {
  await exec('create table if not exists _migrations (id text primary key, applied_at timestamptz not null default now());');
  const { rows } = await db.execute(sql`select id from _migrations`);
  const applied = new Set(rows.map((row) => row.id));
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.id)) continue;
    await exec(migration.sql);
    await db.execute(sql`insert into _migrations (id) values (${migration.id}) on conflict do nothing`);
  }
}
