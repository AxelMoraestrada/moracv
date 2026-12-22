// @vitest-environment node
// Ida y vuelta: los PDF y Word que genera la app se vuelven a importar correctamente.
import { describe, expect, it, beforeAll } from 'vitest';
import { createRequire } from 'node:module';
import path from 'node:path';
// @ts-expect-error: jsdom no publica tipos en este proyecto
import { JSDOM } from 'jsdom';
import { Packer } from 'docx';
import { importCvText, ResumeData, templateKindOf } from '@moracv/shared';
import { buildDocxDocument } from '../features/builder/export/docx/buildDocx';
import { PDF_FONT, buildPdfDefinition } from '../features/builder/export/pdf/buildPdf';
import { readCvFile } from '../features/builder/import/readCvFile';
import { FULL_CV, FULL_CV_CON } from './fixtures';

beforeAll(() => { globalThis.DOMParser = new JSDOM().window.DOMParser; });

const PdfPrinter = createRequire(import.meta.url)('pdfmake');
const font = (w: string) => path.resolve(__dirname, `../public/fonts/Carlito-${w}.woff`);

function pdf(data: ResumeData): Promise<Buffer> {
  const printer = new PdfPrinter({ [PDF_FONT]: { normal: font('Regular'), bold: font('Bold'), italics: font('Regular'), bolditalics: font('Bold') } });
  const doc = printer.createPdfKitDocument(buildPdfDefinition(data));
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.end();
  });
}

describe.each([['sin experiencia', FULL_CV], ['con experiencia', FULL_CV_CON]] as const)('importar el CV exportado (%s)', (_n, cv) => {
  it.each(['pdf', 'docx'])('desde %s conserva datos, viñetas y fechas', { timeout: 30_000 }, async (ext) => {
    const buf = ext === 'pdf' ? await pdf(cv) : await Packer.toBuffer(buildDocxDocument(cv));
    const { data } = importCvText(await readCvFile(new File([new Uint8Array(buf)], `cv.${ext}`)), templateKindOf(cv));
    expect(data.header).toMatchObject({ targetRole: cv.header.targetRole, email: cv.header.email, phone: cv.header.phone, city: 'Lima' });
    expect(data.header.fullName).toBe(cv.header.fullName.toUpperCase());
    expect(data.summary).toBe(cv.summary);
    expect(data.experience.map((e) => [e.organization, e.role, e.range, e.bullets.map((b) => b.text)]))
      .toEqual(cv.experience.map((e) => [e.organization, e.role, e.range, e.bullets.map((b) => b.text)]));
    expect(data.education.map((e) => [e.degree, e.institution, e.range])).toEqual(cv.education.map((e) => [e.degree, e.institution, e.range]));
    expect(data.training.map((t) => [t.institution, t.name, t.date])).toEqual(cv.training.map((t) => [t.institution, t.name, t.date]));
    expect(data.competencies).toEqual(cv.competencies);
  });
});
