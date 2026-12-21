/**
 * API local SIN base de datos externa: Postgres real en memoria (PGlite) con el mismo esquema SQL.
 * Los datos se pierden al detenerlo. Para PROBAR el panel crea un administrador de desarrollo:
 *     correo: admin@moracv.local     contraseña: moracv-admin-dev
 * Solo funciona fuera de producción y solo si no definiste ADMIN_EMAIL / ADMIN_PASSWORD_HASH tú mismo.
 */
import 'reflect-metadata';
import { PGlite } from '@electric-sql/pglite';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import fs from 'node:fs';
import path from 'node:path';
import { AppModule } from '../src/app.module';
import { hashPassword } from '../src/common/admin-auth';
import { loadConfig } from '../src/infra/config';
import { CONFIG, DB } from '../src/infra/tokens';
import { configureApp } from '../src/setup';

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('dev-memory no se puede usar en producción.');
  const raw = new PGlite();
  await raw.exec(fs.readFileSync(path.resolve(__dirname, '../db/001_schema.sql'), 'utf8'));
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
  const cfg = app.get(CONFIG, { strict: false }) as ReturnType<typeof loadConfig>;
  (app.get(DB, { strict: false }) as { query: unknown }).query = async (q: string, p: unknown[] = []) => ({ rows: (await raw.query(q, p)).rows });
  let devAdmin = false;
  if (!cfg.adminEmail && !cfg.adminPasswordHash) {
    cfg.adminEmail = 'admin@moracv.local';
    cfg.adminPasswordHash = await hashPassword('moracv-admin-dev');
    devAdmin = true;
  }
  if (!cfg.adminJwtSecret) cfg.adminJwtSecret = 'secreto-solo-para-desarrollo-local-0123456789';
  configureApp(app, cfg.webOrigin);
  await app.listen(cfg.port);
  console.log(`MoraCV API (base en memoria) en http://localhost:${cfg.port}`);
  if (devAdmin) console.log('Administrador de desarrollo -> correo: admin@moracv.local  contraseña: moracv-admin-dev');
}
void main();
