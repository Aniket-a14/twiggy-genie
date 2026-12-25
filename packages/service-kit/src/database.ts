import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';

export type Database = NodePgDatabase & { $client: pg.Pool };

/** Each service connects with its own role, whose search_path is its own schema. */
export function connect(url: string, maxConnections = 10): Database {
  const pool = new pg.Pool({
    connectionString: url,
    max: maxConnections,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
  });
  // An idle connection dropping must not crash the process; the pool replaces it.
  pool.on('error', () => undefined);
  return drizzle({ client: pool });
}

export const ping = (database: Database) => database.$client.query('select 1');

/** Applies numbered SQL files once each, in order, under a lock so replicas can start together. */
export async function migrate(database: Database, directory: string): Promise<string[]> {
  const client = await database.$client.connect();
  const applied: string[] = [];
  try {
    await client.query('begin');
    await client.query(`select pg_advisory_xact_lock(hashtext(current_schema()))`);
    await client.query(
      'create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())',
    );
    const { rows } = await client.query<{ name: string }>('select name from migrations');
    const done = new Set(rows.map((row) => row.name));
    const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
    for (const file of files) {
      if (done.has(file)) continue;
      await client.query(await readFile(join(directory, file), 'utf8'));
      await client.query('insert into migrations (name) values ($1)', [file]);
      applied.push(file);
    }
    await client.query('commit');
    return applied;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
