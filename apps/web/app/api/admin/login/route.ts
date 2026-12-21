import { NextResponse } from 'next/server';
import { ADMIN_COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Login del administrador: valida contra el API y guarda la sesión en una cookie HttpOnly
 * (SameSite=Strict, Secure en producción). El token nunca se entrega al JavaScript de la página.
 */
export async function POST(req: Request) {
  const api = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!api) return NextResponse.json({ message: 'El acceso de administrador no está configurado.' }, { status: 503 });

  let body: { email?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ message: 'Solicitud inválida.' }, { status: 400 }); }

  let res: Response;
  try {
    res = await fetch(`${api}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': req.headers.get('x-forwarded-for') ?? '' }, // el API limita intentos por IP real
      body: JSON.stringify({ email: body.email, password: body.password }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ message: 'No se pudo conectar con el servidor.' }, { status: 502 });
  }
  const json = (await res.json().catch(() => ({}))) as { token?: string; expiresInSec?: number; message?: string };
  if (!res.ok || !json.token) {
    return NextResponse.json({ message: json.message ?? 'No se pudo iniciar sesión.' }, { status: res.status === 429 || res.status === 503 ? res.status : 401 });
  }
  const out = NextResponse.json({ ok: true });
  out.cookies.set(ADMIN_COOKIE, json.token, {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: json.expiresInSec ?? 8 * 3600,
  });
  return out;
}
