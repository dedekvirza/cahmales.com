import { Pool, PoolClient, QueryResult } from 'pg';

// Singleton — survive Next.js HMR in dev
const globalForPg = global as unknown as { pgPool?: Pool };

export const pgPool =
  globalForPg.pgPool ??
  new Pool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '5433'), // ponytail: default 5433 per task context
    database: process.env.DB_NAME || 'cahmales',
    user: process.env.DB_USER || 'cahmales_app',
    password: process.env.DB_PASSWORD!,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    ssl:
      process.env.DB_SSL === 'true'
        ? { rejectUnauthorized: false }
        : false,
  });

if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pgPool;

/**
 * Parameterized query helper — protects against SQL injection.
 * Returns rows as typed array.
 */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const start = Date.now();
  const res = await pgPool.query(text, params);
  const duration = Date.now() - start;
  if (duration > 500) console.warn(`[slow query ${duration}ms]`, text.slice(0, 120));
  return res.rows as T[];
}

/**
 * Query returning a single row or null.
 */
export async function queryOne<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/**
 * Transaction wrapper — BEGIN/COMMIT/ROLLBACK handled automatically.
 */
export async function transaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Supabase-compatible query shape for easy migration.
 * Maps .from(table).select() → query() with parameterized SQL.
 */
export type SupabaseRow = Record<string, unknown>;

export class PgQueryBuilder {
  constructor(private table: string) {}

  async select<T = SupabaseRow>(
    columns = '*',
    filters?: Record<string, unknown>
  ): Promise<{ data: T[]; error: Error | null }> {
    try {
      const cols = columns === '*' ? '*' : columns;
      let sql = `SELECT ${cols} FROM ${this.table}`;
      const params: unknown[] = [];
      const conditions: string[] = [];

      if (filters) {
        const entries = Object.entries(filters);
        entries.forEach(([key, value], i) => {
          if (value === null) {
            conditions.push(`${key} IS NULL`);
          } else if (Array.isArray(value)) {
            // IN clause
            const placeholders = value.map((_, j) => `$${i + j + 1}`).join(', ');
            conditions.push(`${key} IN (${placeholders})`);
            params.push(...value);
          } else {
            conditions.push(`${key} = $${i + 1}`);
            params.push(value);
          }
        });
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }

      const rows = await query<T>(sql, params);
      return { data: rows, error: null };
    } catch (err) {
      return { data: [], error: err as Error };
    }
  }

  async insert<T = SupabaseRow>(
    row: Record<string, unknown>
  ): Promise<{ data: T | null; error: Error | null }> {
    try {
      const keys = Object.keys(row);
      const vals = Object.values(row);
      const cols = keys.join(', ');
      const placeholders = vals.map((_, i) => `$${i + 1}`).join(', ');
      const sql = `INSERT INTO ${this.table} (${cols}) VALUES (${placeholders}) RETURNING *`;
      const rows = await query<T>(sql, vals);
      return { data: rows[0] ?? null, error: null };
    } catch (err) {
      return { data: null, error: err as Error };
    }
  }

  async update<T = SupabaseRow>(
    set: Record<string, unknown>,
    filters: Record<string, unknown>
  ): Promise<{ data: T[]; error: Error | null }> {
    try {
      const setKeys = Object.keys(set);
      const setVals = Object.values(set);
      const filterKeys = Object.keys(filters);
      const filterVals = Object.values(filters);

      const setClause = setKeys.map((k, i) => `${k} = $${i + 1}`).join(', ');
      const offset = setKeys.length;
      const filterClause = filterKeys
        .map((k, i) => `${k} = $${offset + i + 1}`)
        .join(' AND ');

      const sql = `UPDATE ${this.table} SET ${setClause} WHERE ${filterClause} RETURNING *`;
      const rows = await query<T>(sql, [...setVals, ...filterVals]);
      return { data: rows, error: null };
    } catch (err) {
      return { data: [], error: err as Error };
    }
  }

  async delete(
    filters: Record<string, unknown>
  ): Promise<{ error: Error | null }> {
    try {
      const keys = Object.keys(filters);
      const vals = Object.values(filters);
      const clause = keys.map((k, i) => `${k} = $${i + 1}`).join(' AND ');
      await query(`DELETE FROM ${this.table} WHERE ${clause}`, vals);
      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  }

  async count(
    filters?: Record<string, unknown>
  ): Promise<{ count: number; error: Error | null }> {
    try {
      let sql = `SELECT COUNT(*) as count FROM ${this.table}`;
      const params: unknown[] = [];
      if (filters) {
        const entries = Object.entries(filters);
        const conditions = entries.map(([k, v], i) => {
          params.push(v);
          return `${k} = $${i + 1}`;
        });
        sql += ' WHERE ' + conditions.join(' AND ');
      }
      const rows = await query<{ count: string }>(sql, params);
      return { count: parseInt(rows[0]?.count ?? '0', 10), error: null };
    } catch (err) {
      return { count: 0, error: err as Error };
    }
  }
}

/**
 * Supabase-compatible `.from(table)` API surface.
 * Usage: db.from('users').select('*', { id: userId })
 */
export const db = {
  from: (table: string) => new PgQueryBuilder(table),
};
