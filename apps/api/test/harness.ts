import 'reflect-metadata';
import { PGlite } from '@electric-sql/pglite';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { hashPassword } from '../src/common/admin-auth';
import type { Config } from '../src/infra/config';
import type { Db } from '../src/infra/db';
import { MemoryKv } from '../src/infra/kv';
import { CONFIG, DB, KV } from '../src/infra/tokens';
import { configureApp } from '../src/setup';

export const ADMIN_EMAIL = 'admin@moracv.pe';
export const ADMIN_PASSWORD = 'una-contraseña-muy-larga-123';
export const JWT_SECRET = 'secreto-de-sesion-de-prueba-minimo-32-caracteres!!';
let hashCache: string | undefined;
export const adminHash = async () => (hashCache ??= await hashPassword(ADMIN_PASSWORD));

export const baseConfig = async (o: Partial<Config> = {}): Promise<Config> => ({
  isProd: false, port: 0, webOrigin: 'http://localhost:3000', databaseUrl: '', upstashUrl: '', upstashToken: '',
  adminEmail: ADMIN_EMAIL, adminPasswordHash: await adminHash(), adminJwtSecret: JWT_SECRET, adminSessionHours: 8,
  loginAttempts: 6, eventsPerHour: 120, ...o,
});

/** Postgres real (PGlite, en WASM) con el esquema SQL de producción. */
export async function makeDb(): Promise<Db & { raw: PGlite }> {
  const raw = new PGlite();
  await raw.exec(fs.readFileSync(path.resolve(__dirname, '../db/001_schema.sql'), 'utf8'));
  return { raw, query: async (q: string, p: unknown[] = []) => ({ rows: (await raw.query(q, p)).rows as never[] }) };
}

export async function makeApp(config: Partial<Config> = {}) {
  const db = await makeDb();
  const cfg = await baseConfig(config);
  const kv = new MemoryKv();
  const mod = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CONFIG).useValue(cfg).overrideProvider(DB).useValue(db).overrideProvider(KV).useValue(kv).compile();
  const app = mod.createNestApplication<NestExpressApplication>({ bodyParser: true });
  configureApp(app, cfg.webOrigin);
  await app.init();
  const http = () => request(app.getHttpServer());
  let cached: string | undefined;
  const login = async () => (cached ??= (await http().post('/admin/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).body.token as string);
  return { app, db, kv, http, login, close: () => app.close() };
}
