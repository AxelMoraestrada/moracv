import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Borra la actividad de UN mes (AAAA-MM). Reenvía la petición al API con el token de la cookie HttpOnly,
 * para que el navegador nunca vea el token. La cookie es SameSite=Strict, así que otro sitio no puede disparar esto.
 */
export async function DELETE(_req: Request, { params }: { params: { month: string } }) {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  if (!(await verifyAdminToken(token))) return NextResponse.json({ message: 'Sesión vencida.' }, { status: 401 });
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(params.month)) return NextResponse.json({ message: 'Mes inválido.' }, { status: 400 });
  const api = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!api) return NextResponse.json({ message: 'El servidor de estadísticas no está configurado.' }, { status: 503 });
  try {
    const res = await fetch(`${api}/admin/activity/${params.month}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    return NextResponse.json(await res.json().catch(() => ({})), { status: res.ok ? 200 : res.status === 401 ? 401 : 502 });
  } catch {
    return NextResponse.json({ message: 'No se pudo conectar con el servidor.' }, { status: 502 });
  }
}
