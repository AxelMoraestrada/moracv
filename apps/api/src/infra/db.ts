import { Pool } from 'pg';

/** Contrato mínimo de base de datos. En producción es `pg`; en pruebas, PGlite (Postgres real en WASM). */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

export class PgDb implements Db {
  private pool: Pool;
  constructor(url: string) {
    // Pool pequeño: las capas gratuitas limitan conexiones. Usa la URL con pooler (pgbouncer / Neon pooled).
    this.pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
  }
  async query<T>(sql: string, params: unknown[] = []) {
    const r = await this.pool.query(sql, params);
    return { rows: r.rows as T[] };
  }
}
