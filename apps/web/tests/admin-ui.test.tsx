import { render, screen, cleanup, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Ranking, StatCards, type Stats } from '@/features/admin/components/StatCards';
import { ActivityChart } from '@/features/admin/components/ActivityChart';
import { Maintenance, type MaintenanceData } from '@/features/admin/components/Maintenance';
import { LoginForm, safeNext } from '@/features/auth/LoginForm';

const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', async (orig) => ({ ...(await orig<typeof import('next/navigation')>()), useRouter: () => ({ refresh }) }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const n = (v: number) => new Intl.NumberFormat('es-PE').format(v);

const STATS: Stats = {
  visits: 1520, builderOpens: 800, builderOpensSin: 500, builderOpensCon: 300, downloadsDocx: 410, downloadsPdf: 655, downloadsTotal: 1065,
  downloadsSin: 700, downloadsCon: 365, avgAtsScore: 78.5, repoRatePct: 62.5, generatedAt: new Date().toISOString(), topRoles: [], topTech: [], topSoft: [],
};

describe('Panel', () => {
  it('muestra visitas, aperturas del editor, descargas por formato y por plantilla, puntaje y repositorios', () => {
    render(<StatCards s={STATS} />);
    const text = document.body.textContent!;
    for (const e of ['Visitas a la web', n(1520), 'Abrieron el editor', n(800), `${n(500)} sin experiencia · ${n(300)} con experiencia`, 'Descargas .docx', n(410), 'Descargas .pdf', n(655), n(1065), '78.5 / 100', '62.5%']) expect(text).toContain(e);
    expect(screen.queryByRole('button')).toBeNull(); // nada que modificar
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('rankings con barras y mensaje cuando no hay datos', () => {
    render(<><Ranking title="Puestos" rows={[{ display: 'Practicante Frontend', uses: 40 }, { display: 'Analista', uses: 10 }]} /><Ranking title="Vacío" rows={[]} /></>);
    expect(screen.getByText('Practicante Frontend')).toBeTruthy();
    expect(screen.getByText('Sin datos todavía.')).toBeTruthy();
  });

  const MONTHS = Array.from({ length: 12 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, '0')}`, visits: i === 0 ? 0 : i * 10, builderOpens: i % 5, downloads: i % 3 }));

  it('la gráfica mensual tiene una barra por mes y una tabla con los mismos datos', () => {
    render(<ActivityChart months={MONTHS} />);
    expect(screen.getByRole('img', { name: 'Visitas por mes' }).children).toHaveLength(12);
    expect(screen.getAllByRole('row')).toHaveLength(13);
    expect(screen.getByText(/Desde Enero de 2026: 660 visitas/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Borrar Enero de 2026' })).toBeNull(); // un mes sin datos no tiene nada que borrar
  });

  it('borrar un mes pide confirmación, llama al servidor y recarga los datos', async () => {
    const u = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    render(<ActivityChart months={MONTHS} />);
    await u.click(screen.getByRole('button', { name: 'Borrar Marzo de 2026' }));
    expect(fetchMock).not.toHaveBeenCalled(); // primero pregunta
    await u.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(fetchMock).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'Borrar Marzo de 2026' }));
    await u.click(screen.getByRole('button', { name: 'Sí, borrar' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/activity/2026-03', { method: 'DELETE' });
  });

  it('si el servidor falla, lo avisa y no recarga', async () => {
    const u = userEvent.setup();
    refresh.mockClear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502 }));
    render(<ActivityChart months={MONTHS} />);
    await u.click(screen.getByRole('button', { name: 'Borrar Marzo de 2026' }));
    await u.click(screen.getByRole('button', { name: 'Sí, borrar' }));
    expect((await screen.findByRole('alert')).textContent).toContain('No se pudo borrar');
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('Mantenimiento', () => {
  const DATA: MaintenanceData = { dbSizeBytes: 9 * 1024 * 1024, keywordCap: 5000, lowUseKeywords: 12, tables: [{ name: 'system_metrics', rows: 12 }, { name: 'monthly_metrics', rows: 6 }, { name: 'keyword_stats', rows: 4200 }] };

  it('muestra tamaño, filas y el uso del tope, con aviso cuando está cerca', () => {
    render(<Maintenance data={DATA} />);
    expect(screen.getByText(/9 MB/)).toBeTruthy();
    expect(screen.getByText('4200')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('84');
    expect(screen.getByText(/cerca del tope/)).toBeTruthy();
  });

  it('limpiar pide confirmación, llama al servidor y recarga; sin palabras de un solo uso el botón se desactiva', async () => {
    const u = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ deleted: 12 }) });
    vi.stubGlobal('fetch', fetchMock);
    refresh.mockClear();
    const { unmount } = render(<Maintenance data={DATA} />);
    await u.click(screen.getByRole('button', { name: /Limpiar palabras de un solo uso \(12\)/ }));
    expect(fetchMock).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'Sí, borrar' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/keywords', { method: 'DELETE' });
    expect(screen.getByRole('status').textContent).toContain('12 palabras');
    unmount();
    render(<Maintenance data={{ ...DATA, lowUseKeywords: 0 }} />);
    expect((screen.getByRole('button', { name: /Limpiar palabras/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('formulario de acceso', () => {
  it('solo redirige a rutas internas de /admin', () => {
    expect(safeNext('/admin')).toBe('/admin');
    expect(safeNext('/admin/actividad')).toBe('/admin/actividad');
    for (const bad of [undefined, '', '//evil.com', 'https://evil.com', '/admin/../x', '/otra', 'javascript:alert(1)', '/admin?x=1']) expect(safeNext(bad)).toBe('/admin');
  });

  it('envía las credenciales a /api/admin/login y entra al panel', async () => {
    const assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, assign }, writable: true });
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const u = userEvent.setup();
    render(<LoginForm next="/admin/actividad" />);
    await u.type(screen.getByLabelText('Correo'), 'admin@moracv.pe');
    await u.type(screen.getByLabelText('Contraseña'), 'mi-clave-larga');
    await u.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/admin/actividad'));
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/login', expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'admin@moracv.pe', password: 'mi-clave-larga' }) }));
  });

  it('muestra el mensaje del servidor si las credenciales son incorrectas o hay bloqueo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'Demasiadas solicitudes. Inténtalo más tarde.' }), { status: 429 })));
    const u = userEvent.setup();
    render(<LoginForm />);
    await u.type(screen.getByLabelText('Correo'), 'a@b.com');
    await u.type(screen.getByLabelText('Contraseña'), 'x');
    await u.click(screen.getByRole('button', { name: 'Entrar' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Demasiadas solicitudes. Inténtalo más tarde.');
    expect(within(document.body).getByRole('button', { name: 'Entrar' })).toBeTruthy(); // vuelve a estar disponible
  });
});
