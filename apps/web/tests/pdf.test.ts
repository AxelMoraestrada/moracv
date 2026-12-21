// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HARVARD_TOKENS as T, blocksToPlainText, buildCvBlocks } from '@moracv/shared';
import { PDF_FONT, buildPdfDefinition } from '../features/builder/export/pdf/buildPdf';
import { FULL_CV, FULL_CV_CON } from './fixtures';

const require = createRequire(import.meta.url);
const PdfPrinter = require('pdfmake');
const FONTS = path.resolve(__dirname, '../public/fonts');

function render(data = FULL_CV): Promise<Buffer> {
  const printer = new PdfPrinter({
    [PDF_FONT]: {
      normal: path.join(FONTS, 'Carlito-Regular.woff'), bold: path.join(FONTS, 'Carlito-Bold.woff'),
      italics: path.join(FONTS, 'Carlito-Regular.woff'), bolditalics: path.join(FONTS, 'Carlito-Bold.woff'),
    },
  });
  const doc = printer.createPdfKitDocument(buildPdfDefinition(data));
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}
const tool = (cmd: string, args: string[]) => execFileSync(cmd, args, { encoding: 'utf8' });
function withFile<T>(buf: Buffer, fn: (file: string) => T): T {
  const f = path.join(os.tmpdir(), `moracv-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(f, buf);
  try { return fn(f); } finally { fs.rmSync(f, { force: true }); }
}

describe('PDF: texto vectorial y reglas ATS', () => {
  it('es un PDF válido en A4 con una sola página para el CV de prueba', async () => {
    const buf = await render();
    expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
    withFile(buf, (f) => {
      const info = tool('pdfinfo', [f]);
      expect(info).toMatch(/Page size:\s+595\.\d+ x 841\.\d+ pts \(A4\)/);
      expect(info).toMatch(/Pages:\s+1/);
    });
  });

  it('no contiene imágenes (todo es texto vectorial)', async () => {
    withFile(await render(), (f) => {
      const lines = tool('pdfimages', ['-list', f]).trim().split('\n');
      expect(lines.length).toBe(2); // solo el encabezado de la tabla de pdfimages
    });
  });

  it('incrusta Carlito y no usa otras fuentes', async () => {
    withFile(await render(), (f) => {
      const rows = tool('pdffonts', [f]).trim().split('\n').slice(2);
      expect(rows.length).toBeGreaterThan(0);
      for (const r of rows) {
        expect(r).toMatch(/Carlito/);
        expect(r).toMatch(/\s+yes\s+yes\s+yes\s+/); // embebida, subconjunto, con mapa Unicode
      }
    });
  });

  it('el texto es seleccionable y contiene todo el contenido (tildes y ñ incluidas)', async () => {
    withFile(await render(), (f) => {
      const text = tool('pdftotext', ['-enc', 'UTF-8', f, '-']);
      const flat = text.replace(/\s+/g, ' ');
      for (const line of blocksToPlainText(buildCvBlocks(FULL_CV))) {
        // las viñetas y los saltos de línea se comparan sin espacios para tolerar el ajuste de línea
        const needle = line.replace(/\s+/g, ' ').replace(/^•\s*/, '');
        expect(flat.replace(/ /g, '')).toContain(needle.replace(/ /g, ''));
      }
      expect(text).toContain('INGENIERÍA'.slice(0, 0) + 'EDUCACIÓN');
      expect(text).not.toMatch(/OPCIONAL|CONSEJOS|INSTRUCCIONES|\[[^\]]*\]/);
      expect(text).not.toContain('LOGROS Y RECONOCIMIENTOS'); // vacío => oculto
    });
  });

  it('el orden de lectura sigue el de la plantilla', async () => {
    withFile(await render(), (f) => {
      const text = tool('pdftotext', ['-enc', 'UTF-8', f, '-']);
      const order = [T.sections.summary, T.sections.education, T.sections.training, T.sections.experience, T.sections.competencies];
      const idx = order.map((s) => text.indexOf(s));
      expect(idx.every((i) => i >= 0)).toBe(true);
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    });
  });

  it('un CV largo ocupa varias páginas y ninguna termina con un título huérfano', async () => {
    const longCv = structuredClone(FULL_CV);
    const base = longCv.experience[0];
    longCv.experience = Array.from({ length: 6 }, (_, i) => ({
      ...base, id: `x${i}`, organization: `Proyecto ${i + 1}`,
      bullets: Array.from({ length: 4 }, (_, k) => ({ id: `b${i}${k}`, source: 'user' as const, text: 'Desarrollé una funcionalidad completa del sistema, integrando la interfaz con los servicios y documentando cada decisión para el equipo.' })),
    }));
    withFile(await render(longCv), (f) => {
      const pages = Number(tool('pdfinfo', [f]).match(/Pages:\s+(\d+)/)![1]);
      expect(pages).toBeGreaterThanOrEqual(2);
      for (let p = 1; p <= pages; p++) {
        const lines = tool('pdftotext', ['-f', String(p), '-l', String(p), '-enc', 'UTF-8', f, '-']).trim().split('\n').filter(Boolean);
        expect(Object.values(T.sections)).not.toContain(lines[lines.length - 1]);
      }
    });
  });
});

describe('PDF plantilla con experiencia', () => {
  it('conserva el orden (Experiencia antes que Educación), "Actualidad" y el formato Empresa — Ciudad', async () => {
    withFile(await render(FULL_CV_CON), (f) => {
      const text = tool('pdftotext', ['-enc', 'UTF-8', f, '-']);
      const order = ['RESUMEN PROFESIONAL', 'EXPERIENCIA PROFESIONAL', 'EDUCACIÓN', 'FORMACIÓN COMPLEMENTARIA Y CERTIFICACIONES', 'COMPETENCIAS'];
      const idx = order.map((s) => text.indexOf(s));
      expect(idx.every((i) => i >= 0)).toBe(true);
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
      expect(text).toContain('marzo 2023 – Actualidad');
      expect(text.replace(/[ \t]+/g, ' ')).toContain('Agencia Pixel — Lima, Perú'); // pdftotext colapsa espacios repetidos
      expect(text).toContain('5 años de experiencia en marketing digital');
      expect(text).not.toContain('Cursos destacados');
      expect(tool('pdfinfo', [f])).toMatch(/Pages:\s+1/);
      expect(tool('pdfimages', ['-list', f]).trim().split('\n').length).toBe(2);
    });
  });
});

describe('varias personas a la vez', () => {
  it('genera PDFs en paralelo para personas distintas, sin mezclar datos entre ellas', async () => {
    const people = ['Ana Torres Vega', 'Luis Quispe Rojas', 'Rosa Mendoza Díaz', 'Carlos Huamán Ruiz', 'Lucía Paredes Soto', 'Pedro Ñahui Castro'].map((fullName, i) => {
      const base = structuredClone(i % 2 ? FULL_CV_CON : FULL_CV);
      base.header.fullName = fullName;
      base.header.email = `persona${i}@correo.com`;
      base.header.targetRole = `Puesto único ${i}`;
      return base;
    });
    const pdfs = await Promise.all(people.map((p) => render(p)));
    pdfs.forEach((buf, i) => {
      withFile(buf, (f) => {
        const text = tool('pdftotext', ['-enc', 'UTF-8', f, '-']);
        expect(tool('pdfinfo', [f])).toMatch(/Pages:\s+1/);
        expect(text).toContain(people[i].header.fullName.toUpperCase());
        expect(text).toContain(`persona${i}@correo.com`);
        people.forEach((other, j) => {
          if (j !== i) {
            expect(text).not.toContain(other.header.fullName.toUpperCase());
            expect(text).not.toContain(`persona${j}@correo.com`);
          }
        });
      });
    });
  });
});
