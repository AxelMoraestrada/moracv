import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { FULL_CV } from './fixtures';

const docxMock = vi.fn(async (_d?: unknown) => 'Axel_Alfredo_Mora_CV.docx');
const pdfMock = vi.fn(async (_d?: unknown) => 'Axel_Alfredo_Mora_CV.pdf');
const track = vi.fn();
vi.mock('@/lib/analytics', () => ({ trackBuilder: vi.fn(), trackVisit: vi.fn(), trackDownload: (...a: unknown[]) => track(...a) }));
vi.mock('../features/builder/export/docx/downloadDocx', () => ({ downloadDocx: (d: unknown) => docxMock(d) }));
vi.mock('../features/builder/export/pdf/downloadPdf', () => ({ downloadPdf: (d: unknown) => pdfMock(d) }));

import { BuilderApp } from '@/features/builder/BuilderApp';

const seed = (data: unknown) =>
  localStorage.setItem('moracv:draft:v1', JSON.stringify({ step: 0, data, savedAt: new Date().toISOString() }));

beforeEach(() => { localStorage.clear(); docxMock.mockClear(); pdfMock.mockClear(); track.mockClear(); });
afterEach(cleanup);

describe('Descarga desde el builder', () => {
  it('con el CV vacío no descarga y explica qué falta', async () => {
    const u = userEvent.setup();
    render(<BuilderApp />);
    await screen.findByLabelText('Nombre completo');
    await u.click(screen.getByRole('button', { name: 'Descargar .docx' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/obligatorios/);
    expect(alert.textContent).toMatch(/nombre completo/i);
    expect(docxMock).not.toHaveBeenCalled();
  });

  it('con el CV completo descarga .docx y .pdf y confirma el nombre del archivo', async () => {
    const u = userEvent.setup();
    seed(FULL_CV);
    render(<BuilderApp />);
    await waitFor(() => expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('Axel Alfredo Mora Estrada'));
    await u.click(screen.getByRole('button', { name: 'Descargar .docx' }));
    expect(await screen.findByText(/Axel_Alfredo_Mora_CV\.docx/)).toBeTruthy();
    expect(docxMock).toHaveBeenCalledTimes(1);
    await u.click(screen.getByRole('button', { name: 'Descargar .pdf' }));
    expect(await screen.findByText(/Axel_Alfredo_Mora_CV\.pdf/)).toBeTruthy();
    expect(pdfMock).toHaveBeenCalledTimes(1);
    // estadística anónima: formato, plantilla y puntaje (el puesto y las palabras clave los toma lib/analytics del CV)
    expect(track).toHaveBeenCalledTimes(2);
    expect(track.mock.calls[0].slice(1, 3)).toEqual(['docx', 'sin-experiencia']);
    expect(track.mock.calls[1].slice(1, 3)).toEqual(['pdf', 'sin-experiencia']);
    expect(typeof track.mock.calls[0][3]).toBe('number');
  });

  it('al descargar muestra la verificación ATS y permite borrar los datos de un equipo compartido', async () => {
    const u = userEvent.setup();
    seed(FULL_CV);
    render(<BuilderApp />);
    await waitFor(() => expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('Axel Alfredo Mora Estrada'));
    await u.click(screen.getByRole('button', { name: 'Descargar .pdf' }));
    expect(await screen.findByText(/Verificación ATS: \d+\/100/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: /Estoy en un equipo compartido: borrar mis datos/ }));
    expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('');
    expect(localStorage.getItem('moracv:draft:v1')).toBeNull(); // nada queda para la siguiente persona
    expect(await screen.findByText(/borramos tus datos de este equipo/)).toBeTruthy();
  });

  it('el PDF es el botón principal (va primero)', async () => {
    render(<BuilderApp />);
    await screen.findByLabelText('Nombre completo');
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names.indexOf('Descargar .pdf')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('Descargar .pdf')).toBeLessThan(names.indexOf('Descargar .docx'));
  });

  it('si la descarga falla o se bloquea por la revisión ATS, no se cuenta como descarga', async () => {
    const u = userEvent.setup();
    render(<BuilderApp />);
    await screen.findByLabelText('Nombre completo');
    await u.click(screen.getByRole('button', { name: 'Descargar .pdf' })); // CV vacío: bloqueado
    expect(track).not.toHaveBeenCalled();
  });

  it('el editor ya no tiene cuentas ni IA: solo borrador local y descargas', async () => {
    render(<BuilderApp />);
    await screen.findByLabelText('Nombre completo');
    for (const t of [/Guardar en mi cuenta/, /Mis CVs/, /Iniciar sesión/, /Mejorar con IA/]) expect(screen.queryByText(t)).toBeNull();
    expect(screen.getByRole('button', { name: 'Guardar JSON' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cargar JSON' })).toBeTruthy();
  });
});

describe('pdfmake del navegador', () => {
  it('genera un PDF válido desde fuentes WOFF cargadas en base64 (como en producción)', async () => {
    const { default: pdfMake } = await import('pdfmake/build/pdfmake');
    const { PDF_FONT_FILES, buildPdfDefinition } = await import('../features/builder/export/pdf/buildPdf');
    const dir = path.resolve(__dirname, '../public/fonts');
    const vfs = {
      'Carlito-Regular.woff': fs.readFileSync(path.join(dir, 'Carlito-Regular.woff')).toString('base64'),
      'Carlito-Bold.woff': fs.readFileSync(path.join(dir, 'Carlito-Bold.woff')).toString('base64'),
    };
    const buf: Uint8Array = await new Promise((resolve) => pdfMake.createPdf(buildPdfDefinition(FULL_CV), undefined, PDF_FONT_FILES, vfs).getBuffer((b: Uint8Array) => resolve(b)));
    const head = new TextDecoder().decode(buf.slice(0, 5));
    expect(head).toBe('%PDF-');
    expect(buf.length).toBeGreaterThan(10_000);
  });
});
