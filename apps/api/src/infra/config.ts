export const loadConfig = () => ({
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  databaseUrl: process.env.DATABASE_URL ?? '',
  upstashUrl: process.env.UPSTASH_REDIS_REST_URL ?? '',
  upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN ?? '',
  /** Acceso del administrador (sin cuentas de usuario): correo + hash de contraseña (scrypt) + secreto de sesión. */
  adminEmail: (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase(),
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH ?? '',
  adminJwtSecret: process.env.ADMIN_JWT_SECRET ?? '',
  adminSessionHours: Number(process.env.ADMIN_SESSION_HOURS ?? 8),
  loginAttempts: Number(process.env.ADMIN_LOGIN_ATTEMPTS ?? 6), // por IP cada 15 minutos
  eventsPerHour: Number(process.env.EVENTS_PER_HOUR ?? 120), // por IP
});
export type Config = ReturnType<typeof loadConfig>;

/** En producción el API no arranca con una configuración incompleta o insegura (falla rápido y avisa qué falta). */
export function assertProdConfig(c: Config): void {
  if (!c.isProd) return;
  const faltan: string[] = [];
  if (!c.databaseUrl) faltan.push('DATABASE_URL');
  if (!c.adminEmail) faltan.push('ADMIN_EMAIL');
  if (!c.adminPasswordHash) faltan.push('ADMIN_PASSWORD_HASH');
  if (c.adminJwtSecret.length < 32) faltan.push('ADMIN_JWT_SECRET (mínimo 32 caracteres)');
  if (/localhost|127\.0\.0\.1/.test(c.webOrigin)) faltan.push('WEB_ORIGIN (apunta a localhost)');
  if (faltan.length) throw new Error(`Configuración de producción incompleta: ${faltan.join(', ')}`);
}
