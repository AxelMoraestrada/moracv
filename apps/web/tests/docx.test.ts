// @vitest-environment node
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { Packer } from 'docx';
import { HARVARD_TOKENS as T, blocksToPlainText, buildCvBlocks, cvFileName } from '@moracv/shared';
import { buildDocxDocument } from '../features/builder/export/docx/buildDocx';
import { FULL_CV, FULL_CV_CON } from './fixtures';

async function open(data = FULL_CV) {
  const buf = await Packer.toBuffer(buildDocxDocument(data));
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file('word/document.xml')!.async('string');
  return { zip, xml, names: Object.keys(zip.files) };
}
const textOf = (xml: string) =>
  [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((m) => [...m[0].matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((t) => t[1]).join(''));
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

describe.each([['sin experiencia', FULL_CV], ['con experiencia', FULL_CV_CON]] as const)('DOCX %s: reglas ATS estrictas', (_n, CV) => {
  it('no contiene tablas, imágenes, cuadros de texto, encabezados ni pies', async () => {
    const { xml, names } = await open(CV);
    expect(xml).not.toMatch(/<w:tbl[ >]/);
    expect(xml).not.toMatch(/<w:drawing|<w:pict|<mc:AlternateContent|txbxContent|<w:object/);
    expect(xml).not.toMatch(/headerReference|footerReference/);
    expect(names.filter((n) => /header|footer|media\//i.test(n))).toEqual([]);
    expect(xml).not.toMatch(/<w:cols /); // una sola columna
  });

  it('página A4 y márgenes exactos de la plantilla', async () => {
    const { xml } = await open(CV);
    expect(xml).toMatch(new RegExp(`<w:pgSz[^>]*w:w="${T.page.widthTw}"[^>]*w:h="${T.page.heightTw}"`));
    const mar = xml.match(/<w:pgMar[^>]*>/)![0];
    expect(mar).toContain(`w:top="${T.page.marginTopTw}"`);
    expect(mar).toContain(`w:bottom="${T.page.marginBottomTw}"`);
    expect(mar).toContain(`w:left="${T.page.marginLeftTw}"`);
    expect(mar).toContain(`w:right="${T.page.marginRightTw}"`);
  });

  it('usa solo Calibri y el idioma es-PE', async () => {
    const { zip, xml } = await open(CV);
    const fonts = new Set([...xml.matchAll(/w:ascii="([^"]+)"/g)].map((m) => m[1]));
    expect([...fonts]).toEqual(['Calibri']);
    const styles = await zip.file('word/styles.xml')!.async('string');
    expect(styles).toContain('w:ascii="Calibri"');
    expect(styles).toContain(`w:val="${T.lang}"`);
  });

  it('el texto del DOCX coincide exactamente con los bloques de la vista previa', async () => {
    const { xml } = await open(CV);
    const docx = textOf(xml).map(decode).filter((l) => l !== '');
    expect(docx).toEqual(blocksToPlainText(buildCvBlocks(CV)));
  });

  it('mantiene el orden de secciones de la plantilla y oculta Logros si está vacío', async () => {
    const { xml } = await open(CV);
    const lines = textOf(xml).map(decode);
    const order = (CV === FULL_CV_CON
      ? ['RESUMEN PROFESIONAL', 'EXPERIENCIA PROFESIONAL', 'EDUCACIÓN', 'FORMACIÓN COMPLEMENTARIA Y CERTIFICACIONES', 'COMPETENCIAS']
      : [T.sections.summary, T.sections.education, T.sections.training, T.sections.experience, T.sections.competencies]);
    const idx = order.map((s) => lines.indexOf(s));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(lines).not.toContain('LOGROS DESTACADOS');
    expect(lines).not.toContain(T.sections.achievements);
    expect(lines.join('\n')).not.toMatch(/OPCIONAL|CONSEJOS|INSTRUCCIONES|\[[^\]]*\]/);
  });

  it('muestra Logros cuando hay contenido', async () => {
    const { xml } = await open({ ...CV, achievements: ['Primer puesto en hackathon'] });
    expect(textOf(xml).map(decode)).toContain(CV === FULL_CV_CON ? 'LOGROS DESTACADOS' : T.sections.achievements);
  });

  it('títulos con línea inferior, viñetas reales con numeración y sin saltos manuales raros', async () => {
    const { xml, zip } = await open(CV);
    expect(xml.match(/<w:pBdr><w:bottom[^>]*w:val="single"[^>]*w:sz="6"[^>]*w:space="2"/g)!.length).toBe(5);
    expect((xml.match(/<w:numPr>/g) ?? []).length).toBeGreaterThanOrEqual(6);
    const num = await zip.file('word/numbering.xml')!.async('string');
    expect(num).toContain(`w:left="${T.bullet.leftTw}"`);
    expect(num).toContain(`w:hanging="${T.bullet.hangingTw}"`);
  });

  it('las fechas salen con el mes en texto', async () => {
    const { xml } = await open(CV);
    const all = textOf(xml).map(decode).join('\n');
    if (CV === FULL_CV_CON) {
      expect(all).toContain('marzo 2023 – Actualidad');
      expect(all).toContain('Agencia Pixel  —  Lima, Perú');
    } else {
      expect(all).toContain('marzo 2022 – en curso');
      expect(all).toContain('enero 2026 – marzo 2026');
    }
    expect(all).not.toMatch(/\b\d{1,2}\/\d{2,4}\b/);
  });

  it('el nombre de archivo sigue la plantilla (sin tildes ni espacios)', () => {
    expect(cvFileName(FULL_CV, 'docx')).toBe('Axel_Alfredo_Mora_CV.docx');
    expect(cvFileName(FULL_CV_CON, 'pdf')).toBe('Maria_Quispe_Rojas_CV.pdf');
    expect(cvFileName({ ...FULL_CV, header: { ...FULL_CV.header, fullName: 'Ñandú Pérez' } }, 'pdf')).toBe('Nandu_Perez_CV.pdf');
  });
});
