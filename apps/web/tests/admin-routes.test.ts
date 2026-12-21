// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { SignJWT } from 'jose';

const SECRET = 'secreto-de-sesion-de-prueba-minimo-32-caracteres!!';
const sign = (secret = SECRET, claims: object = { role: 'ADMIN' }, sub = 'admin', exp = '1h') =>
  new SignJWT(claims as never).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setExpirationTime(exp).sign(new TextEncoder().encode(secret));

beforeEach(() => { vi.stubEnv('ADMIN_JWT_SECRET', SECRET); vi.stubEnv('API_URL', 'http://api.test'); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('verifyAdminToken', () => {
  it('acepta solo tokens de administrador válidos', async () => {
    const { verifyAdminToken } = await import('@/lib/auth');
    expect(await verifyAdminToken(await sign())).toBe(true);
    expect(await verifyAdminToken(undefined)).toBe(false);
    expect(await verifyAdminToken('abc.def.ghi')).toBe(false);
    expect(await verifyAdminToken(await sign('otro-secreto-otro-secreto-otro-secreto-123'))).toBe(false);
    expect(await verifyAdminToken(await sign(SECRET, { role: 'USER' }))).toBe(false);
    expect(await verifyAdminToken(await sign(SECRET, { role: 'ADMIN' }, 'otro'))).toBe(false);
    expect(await verifyAdminToken(await sign(SECRET, { role: 'ADMIN' }, 'admin', '-1h'))).toBe(false);
  });

  it('falla cerrado si el secreto falta o es corto', async () => {
    const { verifyAdminToken } = await import('@/lib/auth');
    const tok = await sign();
    vi.stubEnv('ADMIN_JWT_SECRET', '');
    expect(await verifyAdminToken(tok)).toBe(false);
    vi.stubEnv('ADMIN_JWT_SECRET', 'corto');
    expect(await verifyAdminToken(await sign('corto'))).toBe(false);
  });
});

describe('middleware de /admin', () => {
  const run = async (cookie?: string) => {
    const { middleware } = await import('../middleware');
    return middleware(new NextRequest('http://localhost:3000/admin/actividad', { headers: cookie ? { cookie: `moracv_admin=${cookie}` } : {} }));
  };

  it('sin sesión o con una sesión inválida redirige al login conservando el destino', async () => {
    for (const c of [undefined, 'basura', await sign('otro-secreto-otro-secreto-otro-secreto-123')]) {
      const r = await run(c);
      expect(r.status).toBe(307);
      expect(r.headers.get('location')).toBe('http://localhost:3000/login?next=%2Fadmin%2Factividad');
    }
  });

  it('con sesión válida deja pasar y no deja cachear', async () => {
    const r = await run(await sign());
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('private, no-store');
  });
});

describe('POST /api/admin/login', () => {
  const call = async (body: unknown, headers: Record<string, string> = {}) => {
    const { POST } = await import('../app/api/admin/login/route');
    return POST(new Request('http://localhost:3000/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
  };

  it('guarda la sesión en una cookie HttpOnly y SameSite=Strict, y no devuelve el token en el cuerpo', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ token: 'TOKEN-SECRETO', expiresInSec: 28800 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const r = await call({ email: 'admin@moracv.pe', password: 'x' }, { 'x-forwarded-for': '200.1.2.3' });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
    const cookie = r.headers.get('set-cookie')!;
    expect(cookie).toContain('moracv_admin=TOKEN-SECRETO');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(cookie).toMatch(/Max-Age=28800/);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).not.toMatch(/Secure/i); // solo en producción
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://api.test/admin/login');
    expect((init.headers as Record<string, string>)['X-Forwarded-For']).toBe('200.1.2.3'); // el API limita intentos por IP real
  });

  it('en producción la cookie lleva Secure', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ token: 'T', expiresInSec: 60 }), { status: 200 })));
    expect((await call({ email: 'a', password: 'b' })).headers.get('set-cookie')).toMatch(/Secure/i);
  });

  it('credenciales incorrectas, bloqueo por intentos y servidor caído: sin cookie y con el mensaje adecuado', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'Correo o contraseña incorrectos.' }), { status: 401 })));
    const bad = await call({ email: 'a', password: 'b' });
    expect(bad.status).toBe(401);
    expect(bad.headers.get('set-cookie')).toBeNull();
    expect((await bad.json()).message).toBe('Correo o contraseña incorrectos.');

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'Demasiadas solicitudes. Inténtalo más tarde.' }), { status: 429 })));
    expect((await call({ email: 'a', password: 'b' })).status).toBe(429);

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('caído'); }));
    expect((await call({ email: 'a', password: 'b' })).status).toBe(502);
    expect((await call('esto no es json')).status).toBe(400);
  });

  it('sin API configurada responde 503', async () => {
    vi.stubEnv('API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    expect((await call({ email: 'a', password: 'b' })).status).toBe(503);
  });
});

describe('POST /api/admin/logout', () => {
  it('borra la cookie de sesión', async () => {
    const { POST } = await import('../app/api/admin/logout/route');
    const cookie = (await POST()).headers.get('set-cookie')!;
    expect(cookie).toContain('moracv_admin=;');
    expect(cookie).toMatch(/Max-Age=0/);
    expect(cookie).toMatch(/HttpOnly/i);
  });
});
