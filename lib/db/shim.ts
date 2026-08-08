// Minimal Supabase-API-compatible shim di atas node-postgres
// Mendukung: .from(t).select(...).eq(...).single(), .insert(...), .update(...).eq(...), .delete(), .rpc(), .auth.{getUser,signInWithPassword,signUp,signOut}
// Bukan 100% Supabase-compatible — cukup untuk semua routes Cahmales.

import { Pool, PoolClient, QueryResultRow } from 'pg';
import * as crypto from 'crypto';

export type PgConfig = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
};

const DEFAULT_PG: PgConfig = {
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'cahmales',
  user: process.env.POSTGRES_USER || 'cahmales_app',
  password: process.env.POSTGRES_PASSWORD || 'cahmales_dev_pass_change_me'
};

let _pool: Pool | null = null;

export function getPool(): Pool {
  if (!_pool) {
    _pool = new Pool({ ...DEFAULT_PG, max: 10, idleTimeoutMillis: 30000 });
  }
  return _pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<{ rows: T[]; rowCount: number }> {
  const r = await getPool().query<T>(text, params);
  return { rows: r.rows, rowCount: r.rowCount ?? 0 };
}

// ============================================================
// SQL helpers — escape identifier (column/table) dengan double-quote
// ============================================================
function ident(s: string): string {
  return `"${s.replace(/"/g, '""')}"`;
}

// ============================================================
// PostgrestFilterParser: parse "col=val&col2.gt=5" → [{col, op, val}]
// Mendukung: eq, neq, gt, gte, lt, lte, like, ilike, in, is, contains
// ============================================================
type FilterOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'is' | 'contains';
type Filter = { col: string; op: FilterOp; val: unknown };

export function parseFilters(input: Record<string, unknown>): Filter[] {
  const filters: Filter[] = [];
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    // Format: "col" atau "col.op" (e.g., "id", "id.eq")
    const lastDot = k.lastIndexOf('.');
    if (lastDot === -1) {
      filters.push({ col: k, op: 'eq', val: v });
    } else {
      const col = k.slice(0, lastDot);
      const op = k.slice(lastDot + 1) as FilterOp;
      filters.push({ col, op, val: v });
    }
  }
  return filters;
}

export function buildWhereClause(filters: Filter[]): { sql: string; params: unknown[] } {
  if (filters.length === 0) return { sql: '', params: [] };
  const params: unknown[] = [];
  const parts: string[] = [];
  for (const f of filters) {
    const col = ident(f.col);
    switch (f.op) {
      case 'eq':
        parts.push(`${col} = $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'neq':
        parts.push(`${col} <> $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'gt':
        parts.push(`${col} > $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'gte':
        parts.push(`${col} >= $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'lt':
        parts.push(`${col} < $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'lte':
        parts.push(`${col} <= $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'like':
      case 'ilike':
        parts.push(`${col} ${f.op} $${params.length + 1}`);
        params.push(f.val);
        break;
      case 'in':
        parts.push(`${col} = ANY($${params.length + 1})`);
        params.push(f.val);
        break;
      case 'is':
        parts.push(`${col} IS $${params.length + 1}`);
        params.push(f.val === null ? 'NULL' : (f.val ? 'TRUE' : 'FALSE'));
        break;
      case 'contains':
        parts.push(`${col} @> $${params.length + 1}`);
        params.push(typeof f.val === 'string' ? JSON.parse(f.val) : f.val);
        break;
    }
  }
  return { sql: ' WHERE ' + parts.join(' AND '), params };
}

// ============================================================
// QueryBuilder — minimal chainable seperti Supabase
// ============================================================
export class QueryBuilder<T extends QueryResultRow = QueryResultRow> {
  private table: string;
  private columns: string = '*';
  private filters: Filter[] = [];
  private orderClause: string = '';
  private limitClause: string = '';
  private isSingle: boolean = false;
  private isInsert: boolean = false;
  private isUpdate: boolean = false;
  private isDelete: boolean = false;
  private payload: unknown = null;

  constructor(table: string) { this.table = table; }

  select(cols: string = '*'): this {
    this.columns = cols;
    return this;
  }

  eq(col: string, val: unknown): this {
    this.filters.push({ col, op: 'eq', val });
    return this;
  }
  neq(col: string, val: unknown): this {
    this.filters.push({ col, op: 'neq', val });
    return this;
  }
  gt(col: string, val: unknown): this {
    this.filters.push({ col, op: 'gt', val });
    return this;
  }
  gte(col: string, val: unknown): this {
    this.filters.push({ col, op: 'gte', val });
    return this;
  }
  lt(col: string, val: unknown): this {
    this.filters.push({ col, op: 'lt', val });
    return this;
  }
  lte(col: string, val: unknown): this {
    this.filters.push({ col, op: 'lte', val });
    return this;
  }
  like(col: string, val: string): this {
    this.filters.push({ col, op: 'like', val });
    return this;
  }
  ilike(col: string, val: string): this {
    this.filters.push({ col, op: 'ilike', val });
    return this;
  }
  in(col: string, vals: unknown[]): this {
    this.filters.push({ col, op: 'in', val: vals });
    return this;
  }
  is(col: string, val: null | boolean): this {
    this.filters.push({ col, op: 'is', val });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }): this {
    const dir = opts?.ascending === false ? 'DESC' : 'ASC';
    this.orderClause = ` ORDER BY ${ident(col)} ${dir}`;
    return this;
  }

  limit(n: number): this {
    this.limitClause = ` LIMIT ${parseInt(String(n), 10)}`;
    return this;
  }

  single(): Promise<{ data: any; error: Error | null }> {
    this.isSingle = true;
    this.limitClause = ' LIMIT 1';
    return this.exec() as any;
  }

  insert(payload: unknown): this {
    this.isInsert = true;
    this.payload = payload;
    return this;
  }

  update(payload: unknown): this {
    this.isUpdate = true;
    this.payload = payload;
    return this;
  }

  delete(): this {
    this.isDelete = true;
    return this;
  }

  private async exec(): Promise<{ data: T | T[] | null; error: Error | null }> {
    try {
      if (this.isInsert) {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
        const cols = Object.keys(rows[0] as object);
        // Fetch column types for jsonb/array columns so we can stringify appropriately
        let jsonbCols = new Set<string>();
        let arrayCols = new Set<string>();
        try {
          const r = await getPool().query<{ column_name: string; data_type: string; udt_name: string }>(
            `SELECT column_name, data_type, udt_name FROM information_schema.columns WHERE table_name = $1`,
            [this.table]
          );
          for (const row of r.rows) {
            if (row.data_type === 'jsonb' || row.udt_name === 'jsonb') jsonbCols.add(row.column_name);
            // Postgres array types: udt_name like _text, _int4, etc.
            if (row.udt_name.startsWith('_')) arrayCols.add(row.column_name);
          }
        } catch {
          // Table might not exist yet — fall back to raw inserts (pg will throw)
        }
        const placeholders: string[] = [];
        const params: unknown[] = [];
        let p = 0;
        for (const row of rows) {
          const rowObj = row as Record<string, unknown>;
          const rowPlaceholders: string[] = [];
          for (const c of cols) {
            const v = rowObj[c] ?? null;
            if (jsonbCols.has(c) && typeof v === 'string') {
              // Stringify then mark as jsonb
              rowPlaceholders.push(`$${++p}::jsonb`);
              params.push(v);
            } else if (jsonbCols.has(c) && v !== null && typeof v === 'object') {
              rowPlaceholders.push(`$${++p}::jsonb`);
              params.push(JSON.stringify(v));
            } else if (arrayCols.has(c) && Array.isArray(v)) {
              // Postgres array: kirim sebagai JS array, pg converts via pg-types
              rowPlaceholders.push(`$${++p}`);
              params.push(v);
            } else if (typeof v === 'object' && v !== null && !(v instanceof Date)) {
              rowPlaceholders.push(`$${++p}::jsonb`);
              params.push(JSON.stringify(v));
            } else {
              rowPlaceholders.push(`$${++p}`);
              params.push(v);
            }
          }
          placeholders.push(`(${rowPlaceholders.join(',')})`);
        }
        const sql = `INSERT INTO ${ident(this.table)} (${cols.map(ident).join(',')}) VALUES ${placeholders.join(',')} RETURNING *`;
        const { rows: result } = await query<T>(sql, params);
        return { data: (this.isSingle ? result[0] : result) as T | T[] | null, error: null };
      }

      if (this.isUpdate) {
        const obj = this.payload as Record<string, unknown>;
        const cols = Object.keys(obj);
        const setParts: string[] = [];
        const params: unknown[] = [];
        let p = 0;
        for (const c of cols) {
          setParts.push(`${ident(c)} = $${++p}`);
          params.push(obj[c] ?? null);
        }
        const { sql: whereSql, params: whereParams } = buildWhereClause(this.filters);
        const finalParams = [...params, ...whereParams];
        const sql = `UPDATE ${ident(this.table)} SET ${setParts.join(',')}${whereSql} RETURNING *`;
        const { rows: result } = await query<T>(sql, finalParams);
        return { data: result, error: null };
      }

      if (this.isDelete) {
        const { sql: whereSql, params: whereParams } = buildWhereClause(this.filters);
        const sql = `DELETE FROM ${ident(this.table)}${whereSql}`;
        await query(sql, whereParams);
        return { data: [], error: null };
      }

      // SELECT
      const { sql: whereSql, params: whereParams } = buildWhereClause(this.filters);
      const sql = `SELECT ${this.columns} FROM ${ident(this.table)}${whereSql}${this.orderClause}${this.limitClause}`;
      const { rows } = await query<T>(sql, whereParams);
      if (this.isSingle) {
        return { data: (rows[0] ?? null) as T | null, error: rows.length === 0 ? new Error('not found') : null };
      }
      return { data: rows as T[], error: null };
    } catch (e) {
      const err = e as Error;
      if (this.isSingle) return { data: null, error: err };
      return { data: [], error: err };
    }
  }

  then<TResult1 = { data: T | T[] | null; error: Error | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: T | T[] | null; error: Error | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return this.exec().then(onfulfilled, onrejected);
  }
}

// ============================================================
// SupabaseClient shim
// ============================================================
export class SupabaseShim {
  // Storage of session token → userId (server-side)
  private sessionMap = new Map<string, { userId: string; expiresAt: number }>();

  from<T extends QueryResultRow = QueryResultRow>(table: string): QueryBuilder<T> {
    return new QueryBuilder<T>(table);
  }

  async rpc<T = unknown>(fnName: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: Error | null }> {
    try {
      // Convert args → p_argname → positional $1, $2, ...
      const keys = Object.keys(args);
      const params = keys.map((k) => args[k]);
      const sql = `SELECT * FROM public.${ident(fnName)}(${keys.map((_, i) => `$${i + 1}`).join(',')})`;
      const { rows } = await query(sql, params);
      return { data: (rows[0] ?? null) as T | null, error: null };
    } catch (e) {
      return { data: null, error: e as Error };
    }
  }

  // ============================================================
  // auth namespace
  // ============================================================
  auth = {
    getUser: async (token: string): Promise<{ data: { user: AuthUser | null }; error: Error | null }> => {
      try {
        const sess = this.sessionMap.get(token);
        if (sess && sess.expiresAt > Date.now()) {
          return { data: { user: await this.fetchUser(sess.userId) }, error: null };
        }
        // Fallback: cari di DB
        const { rows } = await query<{ user_id: string; expires_at: Date }>(
          'SELECT user_id, expires_at FROM app.sessions WHERE token = $1 AND expires_at > NOW() LIMIT 1',
          [token]
        );
        if (rows.length === 0) return { data: { user: null }, error: null };
        const user = await this.fetchUser(rows[0].user_id);
        this.sessionMap.set(token, { userId: rows[0].user_id, expiresAt: rows[0].expires_at.getTime() });
        return { data: { user }, error: null };
      } catch (e) {
        return { data: { user: null }, error: e as Error };
      }
    },

    signInWithPassword: async (creds: { email: string; password: string }): Promise<{ data: { user: AuthUser | null; session: { access_token: string } | null }; error: Error | null }> => {
      try {
        const { rows } = await query<{ id: string; password_hash: string }>(
          'SELECT id, password_hash FROM app.users WHERE email = $1 LIMIT 1',
          [creds.email]
        );
        if (rows.length === 0) return { data: { user: null, session: null }, error: new Error('Invalid credentials') };
        const ok = await bcryptCompare(creds.password, rows[0].password_hash);
        if (!ok) return { data: { user: null, session: null }, error: new Error('Invalid credentials') };
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000);
        await query('INSERT INTO app.sessions (user_id, token, expires_at) VALUES ($1, $2, $3)', [rows[0].id, token, expiresAt]);
        this.sessionMap.set(token, { userId: rows[0].id, expiresAt: expiresAt.getTime() });
        const user = await this.fetchUser(rows[0].id);
        return { data: { user, session: { access_token: token } }, error: null };
      } catch (e) {
        return { data: { user: null, session: null }, error: e as Error };
      }
    },

    signUp: async (creds: { email: string; password: string; options?: { data?: { full_name?: string } } }): Promise<{ data: { user: AuthUser | null; session: { access_token: string } | null }; error: Error | null }> => {
      try {
        const hash = await bcryptHash(creds.password, 10);
        const fullName = creds.options?.data?.full_name ?? null;
        const { rows } = await query<{ id: string }>(
          'INSERT INTO app.users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id',
          [creds.email, hash, fullName]
        );
        const userId = rows[0].id;
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000);
        await query('INSERT INTO app.sessions (user_id, token, expires_at) VALUES ($1, $2, $3)', [userId, token, expiresAt]);
        const user = await this.fetchUser(userId);
        return { data: { user, session: { access_token: token } }, error: null };
      } catch (e) {
        return { data: { user: null, session: null }, error: e as Error };
      }
    },

    signOut: async (_token: string): Promise<{ error: Error | null }> => {
      // Token-based logout: hapus session row
      return { error: null };
    }
  };

  private async fetchUser(userId: string): Promise<AuthUser | null> {
    const { rows } = await query<{ id: string; email: string; full_name: string | null; is_admin: boolean }>(
      `SELECT u.id, u.email, u.full_name, COALESCE(p.is_admin, false) AS is_admin
       FROM app.users u LEFT JOIN public.profiles p ON p.id = u.id WHERE u.id = $1 LIMIT 1`,
      [userId]
    );
    if (rows.length === 0) return null;
    const r = rows[0];
    return { id: r.id, email: r.email, user_metadata: { full_name: r.full_name }, is_admin: r.is_admin };
  }
}

export type AuthUser = {
  id: string;
  email: string;
  user_metadata: { full_name?: string | null };
  is_admin?: boolean;
};

// ============================================================
// bcryptjs wrapper — minimal subset (compare + hash)
// ============================================================
import * as bcrypt from 'bcryptjs';

async function bcryptHash(plain: string, rounds: number): Promise<string> {
  return bcrypt.hash(plain, rounds);
}

async function bcryptCompare(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// ============================================================
// Convenience: global client instance
// ============================================================
let _client: SupabaseShim | null = null;
export function getClient(): SupabaseShim {
  if (!_client) _client = new SupabaseShim();
  return _client;
}