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
