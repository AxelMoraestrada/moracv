import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SignJWT } from 'jose';
import { ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET, makeApp } from './harness';
import { hashPassword } from '../src/common/admin-auth';

let t: Awaited<ReturnType<typeof makeApp>>;
beforeAll(async () => {
  t = await makeApp({ loginAttempts: 1000 }); // el límite de intentos se prueba aparte, con su propia instancia
  const ev = (b: object) => t.http().post('/events').send(b);
  for (let i = 0; i < 5; i++) await ev({ type: 'visit' });
  await ev({ type: 'builder', template: 'sin-experiencia' });
  await ev({ type: 'builder', template: 'con-experiencia' });
  await ev({ type: 'download', format: 'pdf', template: 'sin-experiencia', role: 'Practicante Frontend', techs: ['React', 'Git'], softs: ['Liderazgo'], score: 80, hasRepo: true });
  await ev({ type: 'download', format: 'docx', template: 'con-experiencia', role: 'Analista de Marketing', techs: ['SEO', 'React'], score: 90, hasRepo: false });
  await ev({ type: 'download', format: 'pdf', template: 'con-experiencia', role: 'Analista de Marketing', techs: ['SEO'], score: 70, hasRepo: false });
});
afterAll(async () => { await t.close(); });

const sign = (secret: string, claims: object = { role: 'ADMIN' }, sub = 'admin', exp = '1h') =>
  new SignJWT(claims as never).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setExpirationTime(exp).sign(new TextEncoder().encode(secret));

describe('contraseña del administrador', () => {
  it('guarda un hash scrypt con sal (nunca la contraseña) y distinto cada vez', async () => {
    const a = await hashPassword('otra-contraseña-larga-1');
    const b = await hashPassword('otra-contraseña-larga-1');
    expect(a).toMatch(/^scrypt\$16384\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(a).not.toContain('otra-contraseña');
    expect(a).not.toBe(b);
  });
});

describe('login del administrador', () => {
  it('con las credenciales correctas entrega un token que abre el panel', async () => {
    const r = await t.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    expect(r.status).toBe(200);
    expect(r.body.token).toMatch(/^eyJ/);
    expect(r.body.expiresInSec).toBe(8 * 3600);
    expect((await t.http().get('/admin/stats').set('Authorization', `Bearer ${r.body.token}`)).status).toBe(200);
  });

  it('el correo no distingue mayúsculas, pero la contraseña sí', async () => {
    expect((await t.http().post('/admin/login').send({ email: ADMIN_EMAIL.toUpperCase(), password: ADMIN_PASSWORD })).status).toBe(200);
    expect((await t.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD.toUpperCase() })).status).toBe(401);
  });

  it('rechaza credenciales malas con el MISMO mensaje (no revela si el correo existe)', async () => {
    const wrongPass = await t.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: 'incorrecta-incorrecta' });
    const wrongMail = await t.http().post('/admin/login').send({ email: 'otro@correo.com', password: ADMIN_PASSWORD });
    const empty = await t.http().post('/admin/login').send({});
    for (const r of [wrongPass, wrongMail, empty]) { expect(r.status).toBe(401); expect(r.body.message).toBe('Correo o contraseña incorrectos.'); }
  });

  it('bloquea tras demasiados intentos (429), incluso con la contraseña correcta', async () => {
    const lim = await makeApp({ loginAttempts: 3 });
    for (let i = 0; i < 3; i++) expect((await lim.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: 'mala-mala-mala-mala' })).status).toBe(401);
    expect((await lim.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).status).toBe(429);
    await lim.close();
  });

  it('sin credenciales configuradas el acceso queda cerrado (503) y el secreto corto no sirve', async () => {
    const none = await makeApp({ adminPasswordHash: '' });
    expect((await none.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).status).toBe(503);
    await none.close();
    const short = await makeApp({ adminJwtSecret: 'corto' });
    expect((await short.http().post('/admin/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).status).toBe(503);
    await short.close();
  });
});

describe('panel de solo lectura: acceso', () => {
  it('exige un token de administrador válido', async () => {
    const paths = ['/admin/stats', '/admin/activity'];
    for (const p of paths) {
      expect((await t.http().get(p)).status).toBe(401);
      expect((await t.http().get(p).set('Authorization', 'Bearer abc.def.ghi')).status).toBe(401);
      expect((await t.http().get(p).set('Authorization', `Bearer ${await sign('otro-secreto-otro-secreto-otro-secreto-123')}`)).status).toBe(401); // firmado con otra clave
      expect((await t.http().get(p).set('Authorization', `Bearer ${await sign(JWT_SECRET, { role: 'USER' })}`)).status).toBe(401); // rol incorrecto
      expect((await t.http().get(p).set('Authorization', `Bearer ${await sign(JWT_SECRET, { role: 'ADMIN' }, 'otro')}`)).status).toBe(401);
      expect((await t.http().get(p).set('Authorization', `Bearer ${await sign(JWT_SECRET, { role: 'ADMIN' }, 'admin', '-1h')}`)).status).toBe(401); // vencido
    }
  });

  it('solo existen dos borrados (un mes y palabras de un solo uso): no hay rutas para modificar usuarios ni CVs', async () => {
    const tok = `Bearer ${await t.login()}`;
    for (const [m, p] of [['post', '/admin/stats'], ['put', '/admin/stats'], ['patch', '/admin/users/x/role'], ['delete', '/admin/users/x'], ['get', '/admin/users'], ['get', '/admin/resumes']] as const) {
      const r = await (t.http() as never as Record<string, (u: string) => { set: (k: string, v: string) => Promise<{ status: number }> }>)[m](p).set('Authorization', tok);
      expect(r.status).toBe(404);
    }
  });
});

describe('panel: datos y borrado de meses', () => {
  it('las métricas coinciden con lo ocurrido', async () => {
    const r = await t.http().get('/admin/stats').set('Authorization', `Bearer ${await t.login()}`);
    expect(r.body).toMatchObject({
      visits: 5, builderOpens: 2, builderOpensSin: 1, builderOpensCon: 1,
      downloadsDocx: 1, downloadsPdf: 2, downloadsTotal: 3, downloadsSin: 1, downloadsCon: 2,
      avgAtsScore: 80, repoRatePct: 33.3,
    });
    expect(r.body.topRoles[0]).toMatchObject({ display: 'Analista de Marketing', uses: 2 });
    expect(r.body.topTech.slice(0, 2).map((x: { display: string }) => x.display).sort()).toEqual(['React', 'SEO']);
    expect(r.body.topSoft[0].display).toBe('Liderazgo');
    expect((await t.http().get('/admin/stats').set('Authorization', `Bearer ${await t.login()}`)).body.generatedAt).toBe(r.body.generatedAt); // caché 60 s
  });

  it('la actividad mensual muestra solo meses reales: desde el primero con datos hasta el actual', async () => {
    const auth = { Authorization: `Bearer ${await t.login()}` };
    const r = await t.http().get('/admin/activity').set(auth);
    expect(r.body.months).toHaveLength(1); // todo ocurrió este mes: no se inventan meses anteriores
    expect(r.body.months[0]).toEqual({ month: r.body.months[0].month, visits: 5, builderOpens: 2, downloads: 3 });
    // Un dato de hace 3 meses: aparecen esos 4 meses, con ceros en los intermedios.
    await t.db.query("INSERT INTO monthly_metrics (month, key, value) VALUES (lima_month() - interval '3 months', 'visits', 7)");
    await t.kv.del('admin:activity:months');
    const m = (await t.http().get('/admin/activity').set(auth)).body.months as { month: string; visits: number }[];
    expect(m.map((x) => x.visits)).toEqual([7, 0, 0, 5]);
    expect([...m.map((x) => x.month)].sort()).toEqual(m.map((x) => x.month));
    await t.db.query("DELETE FROM monthly_metrics WHERE key = 'visits' AND month < lima_month()");
    await t.kv.del('admin:activity:months');
  });

  it('borrar un mes: exige sesión, valida el formato y no toca los totales del Resumen', async () => {
    const auth = { Authorization: `Bearer ${await t.login()}` };
    const month = (await t.http().get('/admin/activity').set(auth)).body.months[0].month as string;
    expect((await t.http().delete(`/admin/activity/${month}`)).status).toBe(401); // sin sesión
    for (const bad of ['2026-13', '2026-1', 'abc', '2026-01-01']) expect((await t.http().delete(`/admin/activity/${bad}`).set(auth)).status).toBe(400);
    const del = await t.http().delete(`/admin/activity/${month}`).set(auth);
    expect(del.status).toBe(200);
    expect(del.body.deleted).toBeGreaterThan(0);
    expect((await t.http().get('/admin/activity').set(auth)).body.months[0]).toEqual({ month, visits: 0, builderOpens: 0, downloads: 0 });
    expect((await t.http().get('/admin/stats').set(auth)).body.visits).toBe(5); // los totales se conservan
    expect((await t.http().delete(`/admin/activity/${month}`).set(auth)).body.deleted).toBe(0); // repetirlo no rompe nada
  });
});

describe('mantenimiento', () => {
  it('exige sesión, informa el estado de la base y limpia las palabras de un solo uso', async () => {
    expect((await t.http().get('/admin/maintenance')).status).toBe(401);
    expect((await t.http().delete('/admin/keywords/low-use')).status).toBe(401);
    const auth = { Authorization: `Bearer ${await t.login()}` };
    const before = (await t.http().get('/admin/maintenance').set(auth)).body;
    expect(before.dbSizeBytes).toBeGreaterThan(0);
    expect(before.keywordCap).toBe(5000);
    expect(before.tables.map((x: { name: string }) => x.name)).toEqual(['system_metrics', 'monthly_metrics', 'keyword_stats']);
    expect(before.lowUseKeywords).toBeGreaterThan(0);
    const total = before.tables.find((x: { name: string }) => x.name === 'keyword_stats').rows;
    const del = await t.http().delete('/admin/keywords/low-use').set(auth);
    expect(del.status).toBe(200);
    expect(del.body.deleted).toBe(before.lowUseKeywords);
    const after = (await t.http().get('/admin/maintenance').set(auth)).body;
    expect(after.lowUseKeywords).toBe(0);
    expect(after.tables.find((x: { name: string }) => x.name === 'keyword_stats').rows).toBe(total - del.body.deleted);
    const stats = (await t.http().get('/admin/stats').set(auth)).body; // los rankings siguen y ya no traen palabras de un solo uso
    expect(stats.topRoles[0]).toMatchObject({ display: 'Analista de Marketing', uses: 2 });
    expect([...stats.topRoles, ...stats.topTech, ...stats.topSoft].every((k: { uses: number }) => k.uses > 1)).toBe(true);
  });

  it('el tope de palabras clave: las nuevas se ignoran al llenarse y las existentes siguen sumando', async () => {
    await t.db.query("DELETE FROM keyword_stats WHERE term LIKE 'relleno-%'");
    await t.db.query("INSERT INTO keyword_stats (kind, term, display, uses) SELECT 'tech', 'relleno-' || g, 'relleno ' || g, 5 FROM generate_series(1, keyword_cap() - (SELECT count(*)::int FROM keyword_stats)) g");
    await t.db.query("SELECT record_event('download', 'sin', 'pdf', NULL, ARRAY['palabra-nueva-tope', 'relleno-1'], NULL, NULL, false)");
    const n = (await t.db.query<{ n: number }>("SELECT count(*)::int AS n FROM keyword_stats")).rows[0].n;
    expect(n).toBe(5000);
    expect((await t.db.query("SELECT 1 FROM keyword_stats WHERE term = 'palabra-nueva-tope'")).rows).toHaveLength(0);
    expect((await t.db.query<{ uses: string }>("SELECT uses::text FROM keyword_stats WHERE term = 'relleno-1'")).rows[0].uses).toBe('6');
    await t.db.query("DELETE FROM keyword_stats WHERE term LIKE 'relleno-%'");
  });
});

describe('seguridad general', () => {
  it('health sin sesión y CORS solo para el origen del sitio', async () => {
    expect((await t.http().get('/health')).body).toEqual({ ok: true });
    const r = await t.http().options('/events').set('Origin', 'http://localhost:3000').set('Access-Control-Request-Method', 'POST');
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });
});
