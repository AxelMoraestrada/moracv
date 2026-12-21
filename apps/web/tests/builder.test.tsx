import { render, screen, within, waitFor, cleanup, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BuilderApp } from '@/features/builder/BuilderApp';

const preview = () => screen.getByRole('img', { name: /vista previa del cv/i });
const open = async () => { render(<BuilderApp />); await screen.findByLabelText('Nombre completo'); };

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Builder en vivo', () => {
  it('la hoja se completa mientras escribes', async () => {
    const u = userEvent.setup();
    await open();
    expect(preview().textContent).toContain('TU NOMBRE APELLIDO'); // guía en gris
    await u.type(screen.getByLabelText('Nombre completo'), 'Axel Mora');
    await u.type(screen.getByLabelText('Puesto al que postulas'), 'Practicante Frontend');
    await u.type(screen.getByLabelText('Correo'), 'axel@correo.com');
    const t = preview().textContent!;
    expect(t).toContain('AXEL MORA');
    expect(t).toContain('Practicante Frontend');
    expect(t).toContain('axel@correo.com');
    expect(t).not.toContain('RESUMEN PROFESIONAL'); // secciones vacías no aparecen
  });

  it('experiencia: agrega, escribe, expande y se ve en la hoja con repo', async () => {
    const u = userEvent.setup();
    await open();
    await u.type(screen.getByLabelText('Puesto al que postulas'), 'Desarrollador Frontend');
    await u.click(screen.getByRole('button', { name: '+ Agregar experiencia' }));
    await u.type(screen.getByLabelText(/Organización, empresa/), 'Mich iStore');
    await u.type(screen.getByLabelText('Rol o cargo'), 'Desarrollador');
    await u.type(screen.getByLabelText(/Tecnologías o herramientas/), 'React, TypeScript{Enter}');
    await u.type(screen.getByLabelText('Viñeta 1'), 'Hice una tienda online');
    await u.type(screen.getByLabelText(/Repositorio \(GitHub\)/), 'https://github.com/axel/istore');
    let t = preview().textContent!;
    expect(t).toContain('Mich iStore');
    expect(t).toContain('Desarrollador | enero 2026'.slice(0, 13)); // rol en negrita + separador
    expect(t).toContain('Repositorio: github.com/axel/istore');
    const before = (screen.getByLabelText('Viñeta 1') as HTMLTextAreaElement).value;
    await u.click(screen.getAllByRole('button', { name: 'Expandir' })[0]);
    const after = (screen.getByLabelText('Viñeta 1') as HTMLTextAreaElement).value;
    expect(after.length).toBeGreaterThan(before.length);
    expect(after).toMatch(/^Hice una tienda online/);
    expect(after).toContain('React');
    expect(screen.getByText(/Texto generado automáticamente/)).toBeTruthy();
    expect(preview().textContent).toContain(after.slice(0, 40));
  });

  it('conocimientos técnicos: máximo 6', async () => {
    const u = userEvent.setup();
    await open();
    const box = screen.getByLabelText('Conocimientos técnicos');
    await u.type(box, 'A, B, C, D, E, F, G{Enter}');
    expect(screen.getByText('6 de 6')).toBeTruthy();
    expect(preview().textContent).toContain('A | B | C | D | E | F');
    expect(preview().textContent).not.toContain('| G');
  });

  it('logros: la sección se oculta si está vacía y aparece al escribir', async () => {
    const u = userEvent.setup();
    await open();
    expect(preview().textContent).not.toContain('LOGROS Y RECONOCIMIENTOS');
    await u.type(screen.getByLabelText(/Logros \(uno por línea\)/), 'Primer puesto en hackathon');
    expect(preview().textContent).toContain('LOGROS Y RECONOCIMIENTOS');
    expect(preview().textContent).toContain('Primer puesto en hackathon');
  });

  it('educación con fechas en texto y "en curso"', async () => {
    const u = userEvent.setup();
    await open();
    await u.click(screen.getByRole('button', { name: '+ Agregar educación' }));
    await u.type(screen.getByLabelText('Carrera o grado académico'), 'Ingeniería de Sistemas');
    await u.type(screen.getByLabelText('Universidad o instituto'), 'UPN');
    const t = preview().textContent!;
    expect(t).toMatch(/UPN\s*\|\s*[a-zé]+ \d{4} – en curso/);
  });

  it('se guarda en localStorage y se recupera al volver', async () => {
    const u = userEvent.setup();
    await open();
    await u.type(screen.getByLabelText('Nombre completo'), 'Persistente Prueba');
    await waitFor(() => expect(localStorage.getItem('moracv:draft:v1')).toContain('Persistente Prueba'), { timeout: 2000 });
    cleanup();
    await open();
    expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('Persistente Prueba');
    expect(preview().textContent).toContain('PERSISTENTE PRUEBA');
  });

  it('cargar un JSON inválido muestra error y no rompe nada', async () => {
    await open();
    const input = screen.getByLabelText('Cargar archivo JSON') as HTMLInputElement;
    const file = new File(['{"hola": 1}'], 'x.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => '{"hola": 1}' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/no es un CV de MoraCV válido/)).toBeTruthy();
  });

  it('limpiar todo pide confirmación y borra', async () => {
    const u = userEvent.setup();
    await open();
    await u.type(screen.getByLabelText('Nombre completo'), 'Borrar Me');
    await u.click(screen.getByRole('button', { name: 'Limpiar todo' }));
    await u.click(screen.getByRole('button', { name: 'Sí, borrar' }));
    expect((screen.getByLabelText('Nombre completo') as HTMLInputElement).value).toBe('');
    expect(localStorage.getItem('moracv:draft:v1')).toBeNull();
  });

  it('el puntaje ATS aparece y empieza bajo con un CV vacío', async () => {
    await open();
    const summary = screen.getByText(/Revisión ATS/).closest('summary')!;
    const score = Number(within(summary).getAllByText(/^\d+$/)[0].textContent);
    expect(score).toBeLessThan(40);
  });
});
