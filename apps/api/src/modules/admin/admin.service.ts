import { Inject, Injectable } from '@nestjs/common';
import type { Db } from '../../infra/db';
import type { Kv } from '../../infra/kv';
import { DB, KV } from '../../infra/tokens';

const STATS_KEY = 'admin:stats';
const ACTIVITY_KEY = (d: number) => `admin:activity:${d}`;

export interface ActivityDay { day: string; visits: number; builderOpens: number; downloads: number }

/** Solo lectura. Métricas O(1) (vista de una fila + top N) con caché de 60 s. */
@Injectable()
export class AdminService {
  constructor(@Inject(DB) private db: Db, @Inject(KV) private kv: Kv) {}

  async stats() {
    const cached = await this.kv.get(STATS_KEY).catch(() => null);
    if (cached) return JSON.parse(cached);
    const top = (kind: string) => this.db.query('SELECT display, uses FROM keyword_stats WHERE kind = $1 ORDER BY uses DESC, display LIMIT 10', [kind]);
    const [dash, roles, tech, soft] = await Promise.all([this.db.query('SELECT * FROM admin_dashboard'), top('role'), top('tech'), top('soft')]);
    const d = dash.rows[0] as Record<string, string | number>;
    const out = {
      visits: Number(d.visits), builderOpens: Number(d.builder_opens),
      builderOpensSin: Number(d.builder_opens_sin), builderOpensCon: Number(d.builder_opens_con),
      downloadsDocx: Number(d.downloads_docx), downloadsPdf: Number(d.downloads_pdf), downloadsTotal: Number(d.downloads_total),
      downloadsSin: Number(d.downloads_sin), downloadsCon: Number(d.downloads_con),
      avgAtsScore: Number(d.avg_ats_score), repoRatePct: Number(d.repo_rate_pct),
      topRoles: roles.rows, topTech: tech.rows, topSoft: soft.rows,
      generatedAt: new Date().toISOString(),
    };
    await this.kv.set(STATS_KEY, JSON.stringify(out), 60).catch(() => undefined);
    return out;
  }

  /** Actividad diaria de los últimos N días (día calendario de Lima), con ceros en los días sin datos. */
  async activity(daysRaw?: string): Promise<{ days: ActivityDay[] }> {
    const days = Math.min(90, Math.max(7, Number(daysRaw) || 30));
    const cached = await this.kv.get(ACTIVITY_KEY(days)).catch(() => null);
    if (cached) return JSON.parse(cached);
    const r = await this.db.query<{ day: string; key: string; value: string }>(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, key, value::text AS value FROM daily_metrics
       WHERE day > lima_today() - $1::int ORDER BY day`, [days]);
    const today = (await this.db.query<{ d: string }>("SELECT to_char(lima_today(), 'YYYY-MM-DD') AS d")).rows[0].d;
    const map = new Map<string, ActivityDay>();
    for (let i = days - 1; i >= 0; i--) {
      const dt = new Date(`${today}T00:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() - i);
      const day = dt.toISOString().slice(0, 10);
      map.set(day, { day, visits: 0, builderOpens: 0, downloads: 0 });
    }
    for (const row of r.rows) {
      const e = map.get(row.day);
      if (!e) continue;
      const v = Number(row.value);
      if (row.key === 'visits') e.visits += v;
      else if (row.key === 'builder_opens') e.builderOpens += v;
      else if (row.key === 'downloads_docx' || row.key === 'downloads_pdf') e.downloads += v;
    }
    const out = { days: [...map.values()] };
    await this.kv.set(ACTIVITY_KEY(days), JSON.stringify(out), 60).catch(() => undefined);
    return out;
  }
}
