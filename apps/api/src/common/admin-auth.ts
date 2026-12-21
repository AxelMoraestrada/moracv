import { CanActivate, ExecutionContext, HttpException, HttpStatus, Inject, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { Config } from '../infra/config';
import { CONFIG } from '../infra/tokens';
import { RateLimiter } from './rate-limit';

const KEYLEN = 32;
const N = 16384, R = 8, P = 1;
const scryptAsync = (pw: string, salt: Buffer, n: number, r: number, p: number) =>
  new Promise<Buffer>((res, rej) => scrypt(pw, salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));

/** Formato: scrypt$N$r$p$<sal base64>$<hash base64>. Se genera con `npm run admin:hash -w @moracv/api`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, hash] = stored.split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await scryptAsync(password, Buffer.from(salt, 'base64'), Number(n), Number(r), Number(p));
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// Hash de relleno: si el correo no coincide igual se calcula un scrypt, para no revelar por tiempo si el correo existe.
const DUMMY = `scrypt$${N}$${R}$${P}$${Buffer.alloc(16, 1).toString('base64')}$${Buffer.alloc(KEYLEN, 2).toString('base64')}`;

@Injectable()
export class AdminAuthService {
  constructor(@Inject(CONFIG) private cfg: Config, @Inject(RateLimiter) private rl: RateLimiter) {}

  private get secret() {
    return this.cfg.adminJwtSecret.length >= 32 ? new TextEncoder().encode(this.cfg.adminJwtSecret) : null;
  }
  private get configured() {
    return !!(this.cfg.adminEmail && this.cfg.adminPasswordHash && this.secret);
  }

  /** Devuelve un token de sesión (JWT firmado) si las credenciales son correctas. */
  async login(email: unknown, password: unknown, ip: string): Promise<{ token: string; expiresInSec: number }> {
    if (!this.configured) throw new ServiceUnavailableException('El acceso de administrador no está configurado.');
    await this.rl.hit('admin-login', ip, this.cfg.loginAttempts, 15 * 60);
    const mail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const pw = typeof password === 'string' ? password : '';
    if (!mail || !pw || pw.length > 200) throw new UnauthorizedException('Correo o contraseña incorrectos.');
    const emailOk = mail === this.cfg.adminEmail;
    const passOk = await verifyPassword(pw, emailOk ? this.cfg.adminPasswordHash : DUMMY);
    if (!emailOk || !passOk) throw new UnauthorizedException('Correo o contraseña incorrectos.');
    const expiresInSec = Math.max(1, this.cfg.adminSessionHours) * 3600;
    const token = await new SignJWT({ role: 'ADMIN' })
      .setProtectedHeader({ alg: 'HS256' }).setSubject('admin').setIssuedAt().setExpirationTime(`${expiresInSec}s`).sign(this.secret!);
    return { token, expiresInSec };
  }

  async verify(token: string): Promise<boolean> {
    if (!this.secret) return false;
    try {
      const { payload } = await jwtVerify(token, this.secret, { algorithms: ['HS256'] });
      return payload.role === 'ADMIN' && payload.sub === 'admin';
    } catch {
      return false;
    }
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(AdminAuthService) private auth: AdminAuthService) {}
  async canActivate(ctx: ExecutionContext) {
    const h = ctx.switchToHttp().getRequest<Request>().headers.authorization;
    if (!h?.startsWith('Bearer ') || !(await this.auth.verify(h.slice(7)))) throw new UnauthorizedException('Inicia sesión como administrador.');
    return true;
  }
}

export { HttpException, HttpStatus };
