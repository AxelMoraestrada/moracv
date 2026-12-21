/** Lee un CV (PDF, DOCX, TXT) y devuelve su texto, una línea por renglón. Todo ocurre en el navegador. */
const MAX_BYTES = 10 * 1024 * 1024;

export class CvReadError extends Error {}

export async function readCvFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new CvReadError('El archivo supera los 10 MB.');
  const ext = file.name.toLowerCase().split('.').pop();
  if (ext === 'txt' || ext === 'md') return file.text();
  if (ext !== 'pdf' && ext !== 'docx') throw new CvReadError('Formato no admitido. Usa PDF, Word (.docx), TXT o un JSON de MoraCV.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = ext === 'pdf' ? await readPdf(bytes) : await readDocx(bytes);
  if (text.replace(/\s/g, '').length < 40) {
    throw new CvReadError('No se encontró texto. Si tu CV es una foto o un escaneo, usa una versión en Word o un PDF con texto seleccionable.');
  }
  return text;
}

async function readDocx(bytes: Uint8Array): Promise<string> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(bytes);
  const names = [...Object.keys(zip.files).filter((f) => /^word\/header\d*\.xml$/.test(f)), 'word/document.xml'];
  const out: string[] = [];
  for (const name of names) {
    const xml = await zip.file(name)?.async('string');
    if (!xml) continue;
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    // Los cuadros de texto se repiten en mc:Fallback: se descarta la copia.
    Array.from(doc.getElementsByTagName('mc:Fallback')).forEach((n) => n.parentNode?.removeChild(n));
    for (const p of Array.from(doc.getElementsByTagName('w:p'))) {
      let line = '';
      for (const el of Array.from(p.getElementsByTagName('*'))) {
        // El texto de un párrafo anidado (cuadro de texto) se procesa con su propio párrafo.
        let owner = el.parentNode;
        while (owner && owner.nodeName !== 'w:p') owner = owner.parentNode;
        if (owner !== p) continue;
        if (el.nodeName === 'w:t') line += el.textContent ?? '';
        else if (el.nodeName === 'w:tab' && el.parentNode?.nodeName === 'w:r') line += '\t';
        else if (el.nodeName === 'w:br') line += '\n';
      }
      if (line.trim()) out.push(p.getElementsByTagName('w:numPr').length ? `• ${line.trim()}` : line.trim());
    }
  }
  return out.join('\n');
}

type Item = { str: string; x: number; y: number; w: number; size: number };

async function readPdf(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // El worker se carga como módulo (sin archivos externos); un CV es pequeño.
  // @ts-expect-error: el worker no publica tipos
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker ??= await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false });
  try {
    const pdf = await task.promise;
    const out: string[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 10); n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      const items: Item[] = content.items.flatMap((i) =>
        'str' in i && i.str.trim() ? [{ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, size: Math.abs(i.transform[3]) || 10 }] : []);
      for (const column of columns(items, page.getViewport({ scale: 1 }).width)) out.push(...toLines(column));
    }
    return out.join('\n');
  } catch (e) {
    if ((e as Error).name === 'PasswordException') throw new CvReadError('El PDF tiene contraseña. Quítala y vuelve a subirlo.');
    throw e;
  } finally {
    await task.destroy();
  }
}

/** CVs de dos columnas: busca un canal vertical vacío con bastante texto a cada lado. */
function columns(items: Item[], width: number): Item[][] {
  const total = items.reduce((a, i) => a + i.str.length, 0);
  for (let cut = width * 0.25; cut <= width * 0.7; cut += 4) {
    const crossing = items.filter((i) => i.x < cut && i.x + i.w > cut);
    // Solo se admiten cruces arriba (nombre o título a lo ancho).
    const top = crossing.length ? Math.min(...crossing.map((i) => i.y)) : Infinity;
    const below = items.filter((i) => i.y < top);
    const left = below.filter((i) => i.x + i.w <= cut);
    const right = below.filter((i) => i.x >= cut);
    const share = (a: Item[]) => a.reduce((s, i) => s + i.str.length, 0) / total;
    const aligned = right.filter((i) => Math.abs(i.x - Math.min(...right.map((r) => r.x))) < 3).length;
    if (crossing.length <= 4 && share(left) > 0.18 && share(right) > 0.3 && aligned >= 6) {
      return [items.filter((i) => i.y >= top), left, right];
    }
  }
  return [items];
}

function toLines(items: Item[]): string[] {
  const rows: Item[][] = [];
  for (const item of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - item.y) < item.size * 0.4) row.push(item);
    else rows.push([item]);
  }
  const lines: string[] = [];
  let indent: number | null = null; // sangría del texto de la viñeta abierta
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let line = '';
    let end = row[0].x;
    for (const i of row) {
      line += (line && i.x - end > i.size * 0.15 ? ' ' : '') + i.str;
      end = i.x + i.w;
    }
    line = line.replace(/\s+/g, ' ').trim();
    const bullet = /^[•●▪■◦‣∙*➢➤✓✔-]/.test(line);
    if (bullet) {
      const first = row.find((i) => i.str.replace(/^[\s•●▪■◦‣∙*➢➤✓✔-]+/, ''));
      indent = first && first !== row[0] ? first.x : row[0].x + row[0].size * 0.6;
      lines.push(line);
    } else if (indent !== null && lines.length && row[0].x >= indent - 3 && row[0].x <= indent + 12) {
      lines[lines.length - 1] += ` ${line}`;
    } else {
      indent = null;
      lines.push(line);
    }
  }
  return lines;
}
