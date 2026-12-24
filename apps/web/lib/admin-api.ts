import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE } from './auth';

/** Lectura del API desde el SERVIDOR de Next, con el token de la cookie HttpOnly. El navegador nunca ve el token. */
export async function adminGet<T>(path: string): Promise<{ data: T | null; error: string | null }> {
  const api = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!api) return { data: null, error: 'El servidor de estadísticas no está configurado (falta API_URL).' };
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  try {
    const res = await fetch(`${api}${path}`, { headers: { Authorization: `Bearer ${token ?? ''}` }, cache: 'no-store' });
    if (res.status === 401) redirect('/login?next=/admin');
    if (!res.ok) return { data: null, error: 'No se pudieron cargar las estadísticas. Inténtalo de nuevo.' };
    return { data: (await res.json()) as T, error: null };
  } catch (e) {
    if (e && typeof e === 'object' && 'digest' in e) throw e; // la redirección de Next se propaga
    return { data: null, error: 'No se pudo conectar con el servidor de estadísticas.' };
  }
}
