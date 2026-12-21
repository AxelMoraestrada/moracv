import { ResumeData, cvFileName } from '@moracv/shared';

/** Carga `docx` solo al descargar (la landing y el admin nunca lo descargan). */
export async function downloadDocx(data: ResumeData): Promise<string> {
  const [{ Packer }, { buildDocxDocument }] = await Promise.all([import('docx'), import('./buildDocx')]);
  const blob = await Packer.toBlob(buildDocxDocument(data));
  const name = cvFileName(data, 'docx');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return name;
}
