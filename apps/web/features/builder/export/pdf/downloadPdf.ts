import { ResumeData } from '@moracv/shared';
import { PDF_FONT_FILES, buildPdfDefinition, pdfFileName } from './buildPdf';

const FONT_URLS: Record<string, string> = {
  'Carlito-Regular.woff': '/fonts/Carlito-Regular.woff',
  'Carlito-Bold.woff': '/fonts/Carlito-Bold.woff',
};

const toBase64 = (buf: ArrayBuffer) => {
  let s = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

/** Genera el PDF en el navegador (pdfmake se carga solo al descargar) y lo descarga. */
export async function downloadPdf(data: ResumeData): Promise<string> {
  const [{ default: pdfMake }, ...files] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    ...Object.entries(FONT_URLS).map(async ([name, url]) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`No se pudo cargar la fuente ${name}`);
      return [name, toBase64(await res.arrayBuffer())] as const;
    }),
  ]);
  const vfs = Object.fromEntries(files);
  const name = pdfFileName(data);
  await new Promise<void>((resolve, reject) => {
    try {
      pdfMake.createPdf(buildPdfDefinition(data), undefined, PDF_FONT_FILES, vfs).download(name, () => resolve());
    } catch (e) {
      reject(e);
    }
  });
  return name;
}
