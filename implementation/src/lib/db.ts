import pg from "pg";

// Mặc định kết nối PostgreSQL trên máy, database lendflow (npm run db:setup).
const globalForPool = globalThis as unknown as { lendflowPool?: pg.Pool };

export const pool =
  globalForPool.lendflowPool ??
  new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://localhost/lendflow" });
globalForPool.lendflowPool = pool;

// bigint (số tiền) trả về dạng number; số tiền tối đa 100 triệu nên không tràn.
pg.types.setTypeParser(20, (v) => Number(v));
// numeric (tỷ lệ) trả về dạng number.
pg.types.setTypeParser(1700, (v) => Number(v));

export type Db = pg.Pool | pg.PoolClient;

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

export async function one<T = Record<string, unknown>>(db: Db, sql: string, params: unknown[] = []): Promise<T | null> {
  const r = await db.query(sql, params);
  return (r.rows[0] as T) ?? null;
}

export async function many<T = Record<string, unknown>>(db: Db, sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await db.query(sql, params);
  return r.rows as T[];
}
