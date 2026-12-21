import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Kv } from '../infra/kv';
import { KV } from '../infra/tokens';

@Injectable()
export class RateLimiter {
  constructor(@Inject(KV) private kv: Kv) {}

  /** Ventana fija. Lanza 429 al superar el límite. */
  async hit(name: string, id: string, limit: number, windowSec: number) {
    const bucket = Math.floor(Date.now() / 1000 / windowSec);
    const n = await this.kv.incr(`rl:${name}:${id}:${bucket}`, windowSec);
    if (n > limit) throw new HttpException('Demasiadas solicitudes. Inténtalo más tarde.', HttpStatus.TOO_MANY_REQUESTS);
  }
}
