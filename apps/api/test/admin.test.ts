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

  it('es solo lectura: no existen rutas para modificar ni borrar', async () => {
    const tok = `Bearer ${await t.login()}`;
    for (const [m, p] of [['post', '/admin/stats'], ['put', '/admin/stats'], ['patch', '/admin/users/x/role'], ['delete', '/admin/users/x'], ['get', '/admin/users'], ['get', '/admin/resumes']] as const) {
      const r = await (t.http() as never as Record<string, (u: string) => { set: (k: string, v: string) => Promise<{ status: number }> }>)[m](p).set('Authorization', tok);
      expect(r.status).toBe(404);
    }
  });
});

describe('panel de solo lectura: datos', () => {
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

  it('la actividad diaria trae 30 días con ceros y el total de hoy', async () => {
    const r = await t.http().get('/admin/activity').set('Authorization', `Bearer ${await t.login()}`);
    expect(r.body.days).toHaveLength(30);
    const days = r.body.days.map((d: { day: string }) => d.day);
    expect([...days].sort()).toEqual(days); // en orden
    expect(new Set(days).size).toBe(30);
    const today = r.body.days[29];
    expect(today).toEqual({ day: today.day, visits: 5, builderOpens: 2, downloads: 3 });
    expect(r.body.days[0]).toMatchObject({ visits: 0, builderOpens: 0, downloads: 0 });
    expect((await t.http().get('/admin/activity?days=7').set('Authorization', `Bearer ${await t.login()}`)).body.days).toHaveLength(7);
  });
});

describe('seguridad general', () => {
  it('health sin sesión y CORS solo para el origen del sitio', async () => {
    expect((await t.http().get('/health')).body).toEqual({ ok: true });
    const r = await t.http().options('/events').set('Origin', 'http://localhost:3000').set('Access-Control-Request-Method', 'POST');
    expect(r.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });
});
