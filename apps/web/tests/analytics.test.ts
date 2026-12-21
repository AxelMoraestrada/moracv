import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FULL_CV } from './fixtures';

const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 204 }));

async function load(api = 'http://api.test') {
  vi.stubEnv('NEXT_PUBLIC_API_URL', api);
  vi.resetModules();
  return import('@/lib/analytics');
}
const bodies = () => fetchMock.mock.calls.map((c) => JSON.parse((c[1] as RequestInit).body as string));

beforeEach(() => { fetchMock.mockClear(); vi.stubGlobal('fetch', fetchMock); sessionStorage.clear(); Object.defineProperty(navigator, 'doNotTrack', { value: null, configurable: true }); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('estadísticas anónimas', () => {
  it('cuenta una sola visita y una sola apertura por plantilla en cada sesión', async () => {
    const a = await load();
    a.trackVisit(); a.trackVisit(); a.trackVisit();
    a.trackBuilder('sin-experiencia'); a.trackBuilder('sin-experiencia');
    a.trackBuilder('con-experiencia');
    expect(bodies()).toEqual([{ type: 'visit' }, { type: 'builder', template: 'sin-experiencia' }, { type: 'builder', template: 'con-experiencia' }]);
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/events');
  });

  it('la descarga envía SOLO datos no personales (puesto, palabras clave, puntaje, formato, plantilla)', async () => {
    const a = await load();
    a.trackDownload(FULL_CV, 'pdf', 'sin-experiencia', 85);
    const [body] = bodies();
    expect(Object.keys(body).sort()).toEqual(['format', 'hasRepo', 'role', 'score', 'softs', 'techs', 'template', 'type']);
    expect(body).toMatchObject({ type: 'download', format: 'pdf', template: 'sin-experiencia', score: 85, role: 'Practicante de Desarrollo Frontend', hasRepo: true });
    expect(body.techs).toEqual(['React', 'TypeScript', 'CSS', 'Git']);
    const raw = JSON.stringify(body);
    for (const secret of ['Axel', 'Mora', 'axel@correo.com', '999 999 999', 'github.com', 'linkedin', 'Mich iStore', 'Desarrollé']) expect(raw).not.toContain(secret);
  });

  it('respeta "No rastrear" del navegador', async () => {
    Object.defineProperty(navigator, 'doNotTrack', { value: '1', configurable: true });
    const a = await load();
    a.trackVisit(); a.trackBuilder('sin-experiencia'); a.trackDownload(FULL_CV, 'docx', 'sin-experiencia', 80);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sin servidor configurado no hace ninguna petición y un fallo de red no rompe nada', async () => {
    const off = await load('');
    off.trackVisit(); off.trackDownload(FULL_CV, 'pdf', 'sin-experiencia', 80);
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockRejectedValueOnce(new Error('sin red'));
    const on = await load();
    expect(() => on.trackDownload(FULL_CV, 'pdf', 'sin-experiencia', 80)).not.toThrow();
  });
});
