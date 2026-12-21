import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { importCvText, validateAts } from '@moracv/shared';
import { BuilderApp } from '@/features/builder/BuilderApp';

afterEach(() => { cleanup(); localStorage.clear(); });
// jsdom no implementa Blob.text(), que sí existe en los navegadores.
Blob.prototype.text ??= function (this: Blob) {
  return new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(this); });
};

const CV = `Juan Pérez Soto
Analista de Datos
Lima, Perú | juan@correo.com | +51 999 888 777 | linkedin.com/in/juan

PERFIL PROFESIONAL
Analista con 3 años de experiencia en datos.

EXPERIENCIA LABORAL
Analista de Datos en Banco Andino
Mar 2022 - Actualidad
- Automaticé reportes semanales que redujeron en 30% el tiempo de
entrega del área.
Asistente de Reportes | Comercial Sur | 2020 - 2021
• Elaboré tableros de ventas.

ESTUDIOS
Universidad Nacional de Ingeniería
Bachiller en Estadística
2016 - 2020

HABILIDADES
SQL, Python, Power BI, Trabajo en equipo

IDIOMAS
Inglés: avanzado

REFERENCIAS
A solicitud`;

describe('importar un CV cualquiera', () => {
  it('reparte el contenido en la plantilla elegida sin perder ni inventar', () => {
    const { data, warnings, unassigned } = importCvText(CV, 'con-experiencia');
    expect(data.header).toMatchObject({ fullName: 'Juan Pérez Soto', targetRole: 'Analista de Datos', city: 'Lima', country: 'Perú', email: 'juan@correo.com', experienceYears: '3', experienceArea: 'datos' });
    expect(data.experience.map((e) => [e.organization, e.role])).toEqual([['Banco Andino', 'Analista de Datos'], ['Comercial Sur', 'Asistente de Reportes']]);
    expect(data.experience[0].range.end).toBe('en_curso');
    expect(data.experience[0].bullets[0].text).toContain('de entrega del área');
    expect(data.education[0]).toMatchObject({ institution: 'Universidad Nacional de Ingeniería', degree: 'Bachiller en Estadística' });
    expect(data.competencies.softSkills).toEqual(['Trabajo en equipo']);
    expect(data.competencies.languages).toEqual([{ name: 'Inglés', level: 'avanzado' }]);
    expect(warnings.join()).toContain('mes');
    expect(unassigned).toContain('A solicitud');
  });

  it('sin fechas no inventa: bloquea la exportación hasta completarlas', () => {
    const { data } = importCvText('Ana Ruiz\nEXPERIENCIA\nTienda Sol\nVendedora\n• Atendí clientes.', 'sin-experiencia');
    expect(data.experience[0].range.start.year).toBe(0);
    expect(validateAts(data).issues.some((i) => i.code === 'DATE_INVALID')).toBe(true);
  });

  it('en el editor: subir, ver en la hoja y deshacer', async () => {
    const u = userEvent.setup();
    render(<BuilderApp kind="con-experiencia" />);
    await u.upload(await screen.findByLabelText('Importar CV existente'), new File([CV], 'cv.txt', { type: 'text/plain' }));
    const sheet = screen.getByRole('img', { name: /vista previa del cv/i });
    await waitFor(() => expect(sheet.textContent).toContain('Banco Andino'));
    await u.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(sheet.textContent).not.toContain('Banco Andino');
  });
});
