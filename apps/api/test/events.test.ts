import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { makeApp } from './harness';

let t: Awaited<ReturnType<typeof makeApp>>;
beforeAll(async () => { t = await makeApp(); });
afterAll(async () => { await t.close(); });

const metric = async (key: string) => Number((await t.db.query<{ value: string }>('SELECT value FROM system_metrics WHERE key = $1', [key])).rows[0].value);
const post = (body: unknown) => t.http().post('/events').send(body as object);

describe('eventos anónimos', () => {
  it('cuenta visitas y aperturas del editor por plantilla, sin sesión', async () => {
    expect((await post({ type: 'visit' })).status).toBe(204);
    expect((await post({ type: 'visit' })).status).toBe(204);
    expect((await post({ type: 'builder', template: 'sin-experiencia' })).status).toBe(204);
    expect((await post({ type: 'builder', template: 'con-experiencia' })).status).toBe(204);
    expect((await post({ type: 'builder', template: 'con-experiencia' })).status).toBe(204);
    expect(await metric('visits')).toBe(2);
    expect(await metric('builder_opens')).toBe(3);
    expect(await metric('builder_opens_sin')).toBe(1);
    expect(await metric('builder_opens_con')).toBe(2);
  });

  it('una descarga suma formato, plantilla, puntaje, repositorio y palabras clave normalizadas', async () => {
    const dl = { type: 'download', format: 'pdf', template: 'sin-experiencia', role: 'Practicante Frontend', techs: ['React', 'TypeScript'], softs: ['Comunicación'], score: 80, hasRepo: true };
    expect((await post(dl)).status).toBe(204);
    expect((await post({ ...dl, format: 'docx', template: 'con-experiencia', role: '  practicante   frontend ', techs: ['react'], score: 90, hasRepo: false })).status).toBe(204);
    expect(await metric('downloads_pdf')).toBe(1);
    expect(await metric('downloads_docx')).toBe(1);
    expect(await metric('downloads_sin')).toBe(1);
    expect(await metric('downloads_con')).toBe(1);
    expect(await metric('ats_score_sum')).toBe(170);
    expect(await metric('ats_score_count')).toBe(2);
    expect(await metric('downloads_with_repo')).toBe(1);
    const kw = (await t.db.query<{ kind: string; display: string; uses: string }>('SELECT kind, display, uses::text FROM keyword_stats ORDER BY kind, display')).rows;
    expect(kw).toContainEqual({ kind: 'role', display: 'Practicante Frontend', uses: '2' }); // "practicante   frontend" cuenta como el mismo puesto
    expect(kw).toContainEqual({ kind: 'tech', display: 'React', uses: '2' });
  });

  it('también va a la serie mensual (mes de Lima)', async () => {
    const r = await t.db.query<{ key: string; value: string }>('SELECT key, value::text FROM monthly_metrics WHERE month = lima_month() ORDER BY key');
    const m = Object.fromEntries(r.rows.map((x) => [x.key, Number(x.value)]));
    expect(m).toMatchObject({ visits: 2, builder_opens: 3, downloads_pdf: 1, downloads_docx: 1 });
  });

  it('valida y recorta lo que recibe (sin inventar datos ni aceptar basura)', async () => {
    expect((await post({ type: 'otra-cosa' })).status).toBe(400);
    expect((await post({})).status).toBe(400);
    expect((await post({ type: 'builder', template: 'xyz' })).status).toBe(400);
    expect((await post({ type: 'download', template: 'sin-experiencia', format: 'exe' })).status).toBe(400);
    const before = await metric('ats_score_sum');
    await post({ type: 'download', format: 'pdf', template: 'sin-experiencia', score: 9999, techs: Array.from({ length: 30 }, (_, i) => `t${i}`), role: 'x'.repeat(500) });
    expect(await metric('ats_score_sum')).toBe(before + 100); // el puntaje se limita a 0-100
    const n = (await t.db.query<{ n: number }>("SELECT count(*)::int AS n FROM keyword_stats WHERE kind = 'tech' AND term ~ '^t[0-9]+$'")).rows[0].n;
    expect(n).toBe(8); // máximo 8 palabras clave por evento
    const role = (await t.db.query<{ term: string }>("SELECT term FROM keyword_stats WHERE kind = 'role' AND term LIKE 'xxx%'")).rows;
    expect(role).toHaveLength(0); // un puesto de 120 caracteres recortados supera el límite del catálogo y se ignora
  });

  it('no guarda datos personales: la base solo tiene contadores y palabras clave', async () => {
    await post({ type: 'download', format: 'pdf', template: 'sin-experiencia', fullName: 'Juan Pérez', email: 'juan@correo.com', phone: '999', header: { fullName: 'X' } });
    const tables = (await t.db.query<{ table_name: string }>("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1")).rows.map((r) => r.table_name);
    expect(tables).toEqual(['keyword_stats', 'monthly_metrics', 'system_metrics']);
    const dump = JSON.stringify((await t.db.query('SELECT * FROM keyword_stats')).rows) + JSON.stringify((await t.db.query('SELECT * FROM system_metrics')).rows);
    expect(dump).not.toMatch(/Juan|juan@|999/);
  });
});

describe('límite de eventos por IP', () => {
  it('responde 429 al pasarse', async () => {
    const lim = await makeApp({ eventsPerHour: 3 });
    for (let i = 0; i < 3; i++) expect((await lim.http().post('/events').send({ type: 'visit' })).status).toBe(204);
    expect((await lim.http().post('/events').send({ type: 'visit' })).status).toBe(429);
    await lim.close();
  });
});

describe('muchas personas a la vez', () => {
  it('80 eventos simultáneos de personas distintas suman exactamente, sin perder ni duplicar', async () => {
    const c = await makeApp({ eventsPerHour: 10_000 });
    const sends = Array.from({ length: 80 }, (_, i) => {
      const body = i % 4 === 0 ? { type: 'visit' }
        : i % 4 === 1 ? { type: 'builder', template: i % 8 === 1 ? 'sin-experiencia' : 'con-experiencia' }
          : { type: 'download', format: i % 4 === 2 ? 'pdf' : 'docx', template: 'sin-experiencia', role: `Puesto ${i % 3}`, techs: ['React'], score: 50 + (i % 5), hasRepo: i % 2 === 0 };
      return c.http().post('/events').send(body);
    });
    const res = await Promise.all(sends);
    expect(res.every((r) => r.status === 204)).toBe(true);
    const m = async (k: string) => Number((await c.db.query<{ value: string }>('SELECT value FROM system_metrics WHERE key = $1', [k])).rows[0].value);
    expect(await m('visits')).toBe(20);
    expect(await m('builder_opens')).toBe(20);
    expect(await m('downloads_pdf')).toBe(20);
    expect(await m('downloads_docx')).toBe(20);
    expect(await m('ats_score_count')).toBe(40);
    const sum = Array.from({ length: 80 }, (_, i) => i).filter((i) => i % 4 >= 2).reduce((a, i) => a + 50 + (i % 5), 0);
    expect(await m('ats_score_sum')).toBe(sum);
    const react = (await c.db.query<{ uses: string }>("SELECT uses::text FROM keyword_stats WHERE kind = 'tech' AND term = 'react'")).rows[0];
    expect(react.uses).toBe('40');
    await c.close();
  });
});
