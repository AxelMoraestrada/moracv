import { proxyAdminDelete } from '@/lib/admin-proxy';

export const dynamic = 'force-dynamic';

/** Borra las palabras clave que solo se usaron una vez. */
export async function DELETE() {
  return proxyAdminDelete('/admin/keywords/low-use');
}
