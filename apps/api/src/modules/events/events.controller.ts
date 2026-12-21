import { BadRequestException, Body, Controller, HttpCode, Inject, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { RateLimiter } from '../../common/rate-limit';
import type { Config } from '../../infra/config';
import type { Db } from '../../infra/db';
import { CONFIG, DB } from '../../infra/tokens';

const SHORT = { 'sin-experiencia': 'sin', 'con-experiencia': 'con' } as const;
const clean = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.replace(/\s+/g, ' ').trim().slice(0, max) : null);
const list = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v) ? v.map((x) => clean(x, maxLen)).filter((x): x is string => !!x).slice(0, maxItems) : [];

/**
 * Estadísticas ANÓNIMAS de uso. Es público a propósito (la persona no tiene cuenta) y por eso:
 *  - valida y recorta todo lo que recibe,
 *  - tiene límite de eventos por IP,
 *  - solo acepta datos no personales: tipo de evento, plantilla, formato, puesto y palabras clave.
 * Nunca recibe nombre, correo, teléfono ni el contenido del CV.
 */
@Controller('events')
export class EventsController {
  constructor(@Inject(DB) private db: Db, @Inject(CONFIG) private cfg: Config, @Inject(RateLimiter) private rl: RateLimiter) {}

  @Post() @HttpCode(204)
  async record(@Req() req: Request, @Body() b: Record<string, unknown>) {
    await this.rl.hit('events', req.ip ?? 'anon', this.cfg.eventsPerHour, 3600);
    const type = b?.type;
    if (type === 'visit') {
      await this.run('visit', null, null, null, [], [], null, false);
      return;
    }
    const template = SHORT[b?.template as keyof typeof SHORT];
    if (!template) throw new BadRequestException('Plantilla inválida.');
    if (type === 'builder') {
      await this.run('builder', template, null, null, [], [], null, false);
      return;
    }
    if (type === 'download') {
      if (b.format !== 'docx' && b.format !== 'pdf') throw new BadRequestException('Formato inválido.');
      const score = typeof b.score === 'number' && Number.isFinite(b.score) ? Math.max(0, Math.min(100, Math.round(b.score))) : null;
      await this.run('download', template, b.format, clean(b.role, 120), list(b.techs, 8, 40), list(b.softs, 8, 40), score, b.hasRepo === true);
      return;
    }
    throw new BadRequestException('Evento inválido.');
  }

  private run(type: string, template: string | null, format: string | null, role: string | null, techs: string[], softs: string[], score: number | null, hasRepo: boolean) {
    return this.db.query('SELECT record_event($1, $2, $3, $4, $5::text[], $6::text[], $7::int, $8::boolean)', [type, template, format, role, techs, softs, score, hasRepo]);
  }
}
