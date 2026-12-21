import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required');
  }
  return url;
}

function connectionString(): string {
  const url = new URL(requireDatabaseUrl());
  // Prefer explicit libpq-compatible SSL with our Pool ssl option below.
  if (!url.searchParams.has('uselibpqcompat')) {
    url.searchParams.set('uselibpqcompat', 'true');
  }
  if (!url.searchParams.get('sslmode')) {
    url.searchParams.set('sslmode', 'require');
  }
  return url.toString();
}

export const pool = new Pool({
  connectionString: connectionString(),
  ssl: { rejectUnauthorized: false },
  max: 10,
});

export type DbClient = pg.PoolClient | pg.Pool;

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[],
  client: DbClient = pool,
) {
  return client.query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    throw err;
  } finally {
    client.release();
  }
}
