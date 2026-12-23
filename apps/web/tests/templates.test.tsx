import { render, screen, cleanup, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FULL_CV, FULL_CV_CON } from './fixtures';
import { BuilderApp } from '@/features/builder/BuilderApp';
import { TemplateChooser } from '@/features/builder/components/TemplateChooser';
import { Hero } from '@/features/landing/sections/Hero';
import { FinalCta } from '@/features/landing/sections/FinalCta';
import { Navbar } from '@/features/landing/sections/Navbar';
import { HowItWorks } from '@/features/landing/sections/HowItWorks';
import { HarvardFormat } from '@/features/landing/sections/HarvardFormat';
import { Faq } from '@/features/landing/sections/Faq';
import { Footer } from '@/features/landing/sections/Footer';

// jsdom no trae IntersectionObserver, que usan las animaciones al hacer scroll: se simula como «ya visible».
class FakeObserver {
  constructor(private cb: (e: unknown[]) => void) {}
  observe(el: Element) { this.cb([{ isIntersecting: true, target: el, intersectionRatio: 1 }]); }
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('IntersectionObserver', FakeObserver);

const preview = () => screen.getByRole('img', { name: /vista previa del cv/i });
const open = async (kind: 'sin-experiencia' | 'con-experiencia') => { render(<BuilderApp kind={kind} />); await screen.findByLabelText('Nombre completo'); };

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Editor con experiencia', () => {
  it('pide los campos de la plantilla y arma la hoja en vivo (subtítulo, empresa — ciudad, Actualidad)', async () => {
    const u = userEvent.setup();
    await open('con-experiencia');
    expect(screen.getByLabelText('Título profesional u objetivo')).toBeTruthy();
    expect(screen.getByLabelText('Años de experiencia')).toBeTruthy();
    expect(screen.getByLabelText('Área o industria')).toBeTruthy();
    expect(screen.queryByLabelText('Carrera o formación')).toBeNull();
    expect(preview().textContent).toContain('Título profesional · X años de experiencia en tu área');

    await u.type(screen.getByLabelText('Nombre completo'), 'María Quispe');
    await u.type(screen.getByLabelText('Título profesional u objetivo'), 'Analista de Marketing Digital');
    await u.type(screen.getByLabelText('Años de experiencia'), '5');
    await u.type(screen.getByLabelText('Área o industria'), 'marketing digital');
    expect(preview().textContent).toContain('Analista de Marketing Digital · 5 años de experiencia en marketing digital');

    await u.click(screen.getByRole('button', { name: '+ Agregar cargo' }));
    await u.type(screen.getByLabelText('Nombre de la empresa'), 'Agencia Pixel');
    await u.type(screen.getByLabelText('Ciudad, País'), 'Lima, Perú');
    await u.type(screen.getByLabelText('Cargo'), 'Analista');
    const t = preview().textContent!;
    expect(t).toContain('EXPERIENCIA PROFESIONAL');
    expect(t).toContain('Agencia Pixel  —  Lima, Perú');
    expect(t).toMatch(/Analista\s+\|\s+[a-zé]+ \d{4} – Actualidad/);
    expect(screen.getByLabelText('Trabajo aquí actualmente')).toBeTruthy();
    expect(screen.getAllByLabelText(/Viñeta \d/)).toHaveLength(3); // la plantilla pide 3 a 5 viñetas por cargo
    expect(screen.queryByLabelText(/Repositorio \(GitHub\)/)).toBeNull();
  });

  it('las tarjetas del formulario siguen el orden de CADA plantilla', async () => {
    const titles = () => screen.getAllByText(/^(Resumen profesional|Experiencia|Educación|Formación complementaria)/, { selector: 'summary span span:first-child' }).map((e) => e.textContent!);
    await open('con-experiencia');
    const con = titles();
    expect(con.findIndex((t) => t.startsWith('Experiencia'))).toBeLessThan(con.indexOf('Educación'));
    cleanup();
    await open('sin-experiencia');
    const sin = titles();
    expect(sin.indexOf('Educación')).toBeLessThan(sin.findIndex((t) => t.startsWith('Experiencia')));
  });

  it('educación sin "cursos destacados" y la hoja muestra la educación después de la experiencia', async () => {
    localStorage.setItem('moracv:draft:v1:con-experiencia', JSON.stringify({ step: 0, data: FULL_CV_CON, savedAt: new Date().toISOString() }));
    await open('con-experiencia');
    await waitFor(() => expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('María Quispe Rojas'));
    expect(screen.queryByText('Cursos destacados')).toBeNull();
    const t = preview().textContent!;
    expect(t.indexOf('EXPERIENCIA PROFESIONAL')).toBeLessThan(t.indexOf('EDUCACIÓN'));
    expect(t).toContain('Tesis destacada en marketing digital');
    expect(t).toContain('FORMACIÓN COMPLEMENTARIA Y CERTIFICACIONES');
  });

  it('cada plantilla tiene su propio borrador (no se mezclan)', async () => {
    const u = userEvent.setup();
    localStorage.setItem('moracv:draft:v1', JSON.stringify({ step: 0, data: FULL_CV, savedAt: new Date().toISOString() }));
    await open('con-experiencia');
    expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe(''); // no hereda el de "sin experiencia"
    await u.type(screen.getByLabelText('Nombre completo'), 'Solo Con');
    await waitFor(() => expect(localStorage.getItem('moracv:draft:v1:con-experiencia')).toContain('Solo Con'), { timeout: 2000 });
    expect(localStorage.getItem('moracv:draft:v1')).not.toContain('Solo Con');
    expect(localStorage.getItem('moracv:draft:v1')).toContain('Axel Alfredo');
  });

  it('el validador exige años y área, y 3 viñetas por cargo, antes de permitir descargar', async () => {
    const u = userEvent.setup();
    const incomplete = { ...FULL_CV_CON, header: { ...FULL_CV_CON.header, experienceYears: '', experienceArea: '' } };
    localStorage.setItem('moracv:draft:v1:con-experiencia', JSON.stringify({ step: 0, data: incomplete, savedAt: new Date().toISOString() }));
    await open('con-experiencia');
    await waitFor(() => expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('María Quispe Rojas'));
    await u.click(screen.getByRole('button', { name: 'Descargar .docx' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/tiempo de experiencia/);
    expect(alert.textContent).toMatch(/área o industria/);
  });

  it('el botón "Completar con mis datos" arma el resumen con título, años y área', async () => {
    const u = userEvent.setup();
    const d = { ...FULL_CV_CON, summary: '' };
    localStorage.setItem('moracv:draft:v1:con-experiencia', JSON.stringify({ step: 0, data: d, savedAt: new Date().toISOString() }));
    await open('con-experiencia');
    await waitFor(() => expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('María Quispe Rojas'));
    await u.click(screen.getByRole('button', { name: 'Completar con mis datos' }));
    expect((screen.getByLabelText('Resumen') as HTMLTextAreaElement).value).toContain('Analista de Marketing Digital con 5 años de experiencia en marketing digital.');
  });

  it('abrir un JSON de la otra plantilla lo guarda como borrador de esa plantilla y cambia a ella', async () => {
    const assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, assign }, writable: true });
    await open('sin-experiencia');
    const input = screen.getByLabelText('Cargar archivo JSON') as HTMLInputElement;
    const text = JSON.stringify(FULL_CV_CON);
    const file = new File([text], 'x.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => text });
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/builder?tipo=con-experiencia'));
    expect(localStorage.getItem('moracv:draft:v1:con-experiencia')).toContain('María Quispe Rojas');
  });
});

describe('Selector de plantilla en /builder', () => {
  it('ofrece las dos plantillas con su enlace y avisa si ya hay un borrador', async () => {
    localStorage.setItem('moracv:draft:v1:con-experiencia', JSON.stringify({ step: 0, data: FULL_CV_CON, savedAt: new Date().toISOString() }));
    render(<TemplateChooser />);
    const sin = screen.getByRole('link', { name: /sin experiencia/i });
    const con = screen.getByRole('link', { name: /con experiencia/i });
    expect(sin.getAttribute('href')).toBe('/builder?tipo=sin-experiencia');
    expect(con.getAttribute('href')).toBe('/builder?tipo=con-experiencia');
    await waitFor(() => expect(within(con).getByText(/Tienes un borrador guardado/)).toBeTruthy());
    expect(within(sin).queryByText(/Tienes un borrador guardado/)).toBeNull();
  });
});

describe('Landing', () => {
  it('Hero: CTA inmediato, selector píldora de ejemplos y demo de auto-expansión', async () => {
    const u = userEvent.setup();
    render(<Hero />);
    expect(screen.getByRole('link', { name: 'Crear mi CV gratis' }).getAttribute('href')).toBe('/builder');
    expect(screen.getByRole('link', { name: 'Ver reglas ATS' }).getAttribute('href')).toBe('#formato-harvard');
    expect(screen.getByRole('radio', { name: 'Sin experiencia' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('img', { name: /sin experiencia de una estudiante/ })).toBeTruthy();
    expect(document.body.textContent).toContain('Tienda Andina');
    expect(document.body.textContent).toContain('hice una tienda web');
    await u.click(screen.getByRole('radio', { name: 'Con experiencia' }));
    await waitFor(() => expect(screen.getByRole('img', { name: /con experiencia de un profesional/ })).toBeTruthy());
    expect(document.body.textContent).toContain('Agencia Pixel  —  Lima, Perú');
  });

  it('Barra superior: botón Crear mi CV a la derecha, sin Acceso Admin; CTA final con las dos plantillas y los formatos', () => {
    render(<Navbar />);
    expect(screen.getByRole('link', { name: 'Crear mi CV' }).getAttribute('href')).toBe('/builder');
    expect(screen.queryByRole('link', { name: 'Acceso Admin' })).toBeNull();
    cleanup();
    render(<FinalCta />);
    expect(screen.getByRole('link', { name: 'Crear CV Harvard sin experiencia' }).getAttribute('href')).toBe('/builder?tipo=sin-experiencia');
    expect(screen.getByRole('link', { name: 'Crear CV Harvard con experiencia' }).getAttribute('href')).toBe('/builder?tipo=con-experiencia');
    expect(screen.getByText('.DOCX')).toBeTruthy();
    expect(screen.getByText('.PDF')).toBeTruthy();
  });

  it('Cómo funciona y Formato Harvard: pasos, enlace final, antes/después y reglas con Evita/Mejor', () => {
    render(<><HowItWorks /><HarvardFormat /></>);
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole('link', { name: 'Empezar ahora →' })).toBeTruthy();
    expect(screen.getByText(/No recomendado: bloqueado por ATS/)).toBeTruthy();
    expect(screen.getByText(/Optimizado: formato Harvard/)).toBeTruthy();
    expect(screen.getAllByText('Evita')).toHaveLength(5);
    expect(screen.getAllByText('Mejor')).toHaveLength(5);
  });

  it('FAQ: acordeón accesible y bloque de contacto', async () => {
    const u = userEvent.setup();
    render(<Faq />);
    const q = screen.getByRole('button', { name: /realmente 100% gratis/ });
    expect(q.getAttribute('aria-expanded')).toBe('false');
    await u.click(q);
    expect(q.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByText(/no cuesta nada/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'moraaxel16ing@gmail.com' }).getAttribute('href')).toBe('mailto:moraaxel16ing@gmail.com');
  });

  it('Pie: enlaces legales, copyright, aviso de Harvard y contacto', () => {
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'Privacidad' }).getAttribute('href')).toBe('/privacidad');
    expect(screen.getByRole('link', { name: 'Términos' }).getAttribute('href')).toBe('/terminos');
    expect(screen.getByText('© 2026 MoraCV. Todos los derechos reservados.')).toBeTruthy();
    expect(screen.getByText(/no está afiliado a la Universidad de Harvard/)).toBeTruthy();
    expect(screen.getByText('Hecho en Perú')).toBeTruthy();
  });
});