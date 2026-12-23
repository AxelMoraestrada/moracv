import { Redis } from '@upstash/redis';

/** Almacén clave-valor para cuotas, rate limiting y caché. `durable` = compartido y persistente entre instancias. */
export interface Kv {
  readonly durable: boolean;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec?: number): Promise<void>;
  /** Suma 1 y devuelve el nuevo valor; fija la expiración solo en la primera escritura de la ventana. */
  incr(key: string, ttlSec: number): Promise<number>;
  decr(key: string): Promise<number>;
  del(key: string): Promise<void>;
}

export class UpstashKv implements Kv {
  readonly durable = true;
  private r: Redis;
  constructor(url: string, token: string) { this.r = new Redis({ url, token }); }
  async get(key: string) { const v = await this.r.get<unknown>(key); return v == null ? null : typeof v === 'string' ? v : JSON.stringify(v); }
  async set(key: string, value: string, ttlSec?: number) { await (ttlSec ? this.r.set(key, value, { ex: ttlSec }) : this.r.set(key, value)); }
  async incr(key: string, ttlSec: number) {
    const n = await this.r.incr(key);
    if (n === 1) await this.r.expire(key, ttlSec);
    return n;
  }
  async decr(key: string) { return this.r.decr(key); }
  async del(key: string) { await this.r.del(key); }
}

/** Solo para desarrollo y pruebas (o como respaldo del rate limit). No es compartido entre instancias. */
export class MemoryKv implements Kv {
  readonly durable = false;
  private m = new Map<string, { v: string; exp?: number }>();
  private live(key: string) {
    const e = this.m.get(key);
    if (e?.exp && e.exp <= Date.now()) { this.m.delete(key); return undefined; }
    return e;
  }
  async get(key: string) { return this.live(key)?.v ?? null; }
  async set(key: string, value: string, ttlSec?: number) { this.m.set(key, { v: value, exp: ttlSec ? Date.now() + ttlSec * 1000 : undefined }); }
  async incr(key: string, ttlSec: number) {
    const e = this.live(key);
    const n = Number(e?.v ?? 0) + 1;
    this.m.set(key, { v: String(n), exp: e?.exp ?? Date.now() + ttlSec * 1000 });
    return n;
  }
  async decr(key: string) {
    const e = this.live(key);
    const n = Math.max(0, Number(e?.v ?? 0) - 1);
    this.m.set(key, { v: String(n), exp: e?.exp });
    return n;
  }
  async del(key: string) { this.m.delete(key); }
}
