import { describe, expect, it } from 'vitest';
import { assertProdConfig, loadConfig } from '../src/infra/config';

const ok = { ...loadConfig(), isProd: true, databaseUrl: 'postgres://x', adminEmail: 'a@b.com', adminPasswordHash: 'h', adminJwtSecret: 'x'.repeat(32), webOrigin: 'https://moracv.com' };

describe('configuración de producción', () => {
  it('no exige nada fuera de producción', () => expect(() => assertProdConfig({ ...ok, isProd: false, databaseUrl: '' })).not.toThrow());
  it('acepta una configuración completa', () => expect(() => assertProdConfig(ok)).not.toThrow());
  it.each([
    ['DATABASE_URL', { databaseUrl: '' }], ['ADMIN_EMAIL', { adminEmail: '' }], ['ADMIN_PASSWORD_HASH', { adminPasswordHash: '' }],
    ['ADMIN_JWT_SECRET', { adminJwtSecret: 'corto' }], ['WEB_ORIGIN', { webOrigin: 'http://localhost:3000' }],
  ])('falla y nombra %s si falta o es insegura', (name, patch) => expect(() => assertProdConfig({ ...ok, ...patch })).toThrow(name));
});
