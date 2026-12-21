import { render, screen, cleanup, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Ranking, StatCards, type Stats } from '@/features/admin/components/StatCards';
import { ActivityChart } from '@/features/admin/components/ActivityChart';
import { LoginForm, safeNext } from '@/features/auth/LoginForm';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const n = (v: number) => new Intl.NumberFormat('es-PE').format(v);

const STATS: Stats = {
  visits: 1520, builderOpens: 800, builderOpensSin: 500, builderOpensCon: 300, downloadsDocx: 410, downloadsPdf: 655, downloadsTotal: 1065,
  downloadsSin: 700, downloadsCon: 365, avgAtsScore: 78.5, repoRatePct: 62.5, generatedAt: new Date().toISOString(), topRoles: [], topTech: [], topSoft: [],
};

describe('Panel (solo lectura)', () => {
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

  it('la gráfica diaria tiene una barra por día y una tabla con los mismos datos', () => {
    const days = Array.from({ length: 30 }, (_, i) => ({ day: `2026-12-${String(i + 1).padStart(2, '0')}`, visits: i, builderOpens: i % 5, downloads: i % 3 }));
    const { container } = render(<ActivityChart days={days} />);
    expect(container.querySelectorAll('svg rect')).toHaveLength(30);
    expect(screen.getByRole('img', { name: /Visitas por día durante los últimos 30 días/ })).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(31);
    expect(screen.getByText(/Últimos 30 días: 435 visitas/)).toBeTruthy();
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
