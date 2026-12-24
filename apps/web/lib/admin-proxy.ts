import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyAdminToken } from './auth';

/**
 * Reenvía una acción de escritura del panel al API con el token de la cookie HttpOnly
 * (el navegador nunca ve el token). La cookie es SameSite=Strict: otro sitio no puede disparar estas acciones.
 */
export async function proxyAdminDelete(path: string) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!(await verifyAdminToken(token))) return NextResponse.json({ message: 'Sesión vencida.' }, { status: 401 });
  const api = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!api) return NextResponse.json({ message: 'El servidor de estadísticas no está configurado.' }, { status: 503 });
  try {
    const res = await fetch(`${api}${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    return NextResponse.json(await res.json().catch(() => ({})), { status: res.ok ? 200 : res.status === 401 ? 401 : 502 });
  } catch {
    return NextResponse.json({ message: 'No se pudo conectar con el servidor.' }, { status: 502 });
  }
}
