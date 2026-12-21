import { jwtVerify } from 'jose';

/** Cookie de sesión del administrador (HttpOnly: el JavaScript de la página no puede leerla). */
export const ADMIN_COOKIE = 'moracv_admin';

/**
 * ¿Es un token de administrador válido? Verifica firma, vencimiento y rol.
 * FALLA CERRADO: sin ADMIN_JWT_SECRET (mínimo 32 caracteres) no existe sesión válida.
 * Es la barrera del frontend; el API vuelve a verificar el mismo token en cada petición.
 */
export async function verifyAdminToken(token?: string | null): Promise<boolean> {
  const secret = process.env.ADMIN_JWT_SECRET ?? '';
  if (!token || secret.length < 32) return false;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ['HS256'] });
    return payload.role === 'ADMIN' && payload.sub === 'admin';
  } catch {
    return false;
  }
}
