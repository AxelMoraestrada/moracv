import { NextResponse } from 'next/server';
import { proxyAdminDelete } from '@/lib/admin-proxy';

export const dynamic = 'force-dynamic';

/** Borra la actividad de UN mes (AAAA-MM). */
export async function DELETE(_req: Request, { params }: { params: { month: string } }) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(params.month)) return NextResponse.json({ message: 'Mes inválido.' }, { status: 400 });
  return proxyAdminDelete(`/admin/activity/${params.month}`);
}
