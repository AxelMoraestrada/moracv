import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { Db } from '../../infra/db';
import type { Kv } from '../../infra/kv';
import { DB, KV } from '../../infra/tokens';

const STATS_KEY = 'admin:stats';
const ACTIVITY_KEY = 'admin:activity:months';

export interface ActivityMonth { month: string; visits: number; builderOpens: number; downloads: number }

/** Solo lectura, salvo borrar un mes de actividad. Métricas O(1) (vista de una fila + top N) con caché de 60 s. */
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

  /** Actividad por mes (mes calendario de Lima): desde el primer mes con datos hasta el actual. */
  async activity(): Promise<{ months: ActivityMonth[] }> {
    const cached = await this.kv.get(ACTIVITY_KEY).catch(() => null);
    if (cached) return JSON.parse(cached);
    const r = await this.db.query<{ month: string; key: string; value: string }>(
      `SELECT to_char(month, 'YYYY-MM') AS month, key, value::text AS value FROM monthly_metrics
       WHERE month > lima_month() - interval '36 months' ORDER BY month`);
    const now = (await this.db.query<{ m: string }>("SELECT to_char(lima_month(), 'YYYY-MM') AS m")).rows[0].m;
    const blank = (month: string): ActivityMonth => ({ month, visits: 0, builderOpens: 0, downloads: 0 });
    // Solo meses reales: desde el primer mes con datos hasta el actual (los meses sin actividad en medio salen en cero).
    const first = r.rows.reduce((min, x) => (x.month < min ? x.month : min), now);
    const map = new Map<string, ActivityMonth>();
    for (let dt = new Date(`${first}-01T00:00:00Z`); dt.toISOString().slice(0, 7) <= now; dt.setUTCMonth(dt.getUTCMonth() + 1)) {
      const month = dt.toISOString().slice(0, 7);
      map.set(month, blank(month));
    }
    for (const row of r.rows) {
      const e = map.get(row.month) ?? blank(row.month);
      map.set(row.month, e);
      const v = Number(row.value);
      if (row.key === 'visits') e.visits += v;
      else if (row.key === 'builder_opens') e.builderOpens += v;
      else if (row.key === 'downloads_docx' || row.key === 'downloads_pdf') e.downloads += v;
    }
    const out = { months: [...map.values()].sort((x, y) => x.month.localeCompare(y.month)) };
    await this.kv.set(ACTIVITY_KEY, JSON.stringify(out), 60).catch(() => undefined);
    return out;
  }

  /** Única escritura del panel: borra los contadores de UN mes (YYYY-MM). No toca los totales de system_metrics. */
  async deleteMonth(month: string): Promise<{ month: string; deleted: number }> {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new BadRequestException('Mes inválido: usa el formato AAAA-MM.');
    const r = await this.db.query("DELETE FROM monthly_metrics WHERE month = ($1 || '-01')::date RETURNING key", [month]);
    await this.kv.del(ACTIVITY_KEY).catch(() => undefined);
    return { month, deleted: r.rows.length };
  }
}
