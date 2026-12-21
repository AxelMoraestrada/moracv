'use client';
import { useEffect, useRef, useState } from 'react';
import { emptyResume, importCvText, ImportResult, isResumeData, ResumeData, TEMPLATES, TemplateKind } from '@moracv/shared';
import { CvReadError, readCvFile } from '../import/readCvFile';

type Props = { data: ResumeData; kind: TemplateKind; onImport: (data: ResumeData) => void };

const hasContent = (d: ResumeData) => {
  const empty = emptyResume();
  const pick = (x: ResumeData) => JSON.stringify([x.header, x.summary, x.education, x.training, x.experience, x.competencies, x.achievements]);
  return pick(d) !== pick(empty);
};

async function convert(file: File, kind: TemplateKind): Promise<ImportResult> {
  if (file.name.toLowerCase().endsWith('.json')) {
    const parsed: unknown = JSON.parse(await file.text());
    if (!isResumeData(parsed)) throw new CvReadError('El JSON no es un CV de MoraCV válido.');
    return { data: { ...parsed, meta: { ...parsed.meta, templateId: TEMPLATES[kind].id } }, warnings: [], unassigned: [] };
  }
  return importCvText(await readCvFile(file), kind);
}

/** Zona para arrastrar un CV existente y adaptarlo a la plantilla elegida. */
export function ImportCv({ data, kind, onImport }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(ImportResult & { previous: ResumeData }) | null>(null);
  const [pending, setPending] = useState<File | null>(null);

  // Si el archivo se suelta fuera de la zona, el navegador no debe abrirlo y sacar a la persona del editor.
  useEffect(() => {
    const block = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    return () => { window.removeEventListener('dragover', block); window.removeEventListener('drop', block); };
  }, []);

  const run = async (file: File) => {
    setPending(null); setBusy(true); setError(null); setResult(null);
    try {
      const next = await convert(file, kind);
      setResult({ ...next, previous: data });
      onImport(next.data);
    } catch (e) {
      setError(e instanceof CvReadError ? e.message : 'No se pudo leer el archivo. Prueba con otra versión (PDF o .docx).');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  const choose = (file?: File) => {
    if (!file || busy) return;
    if (hasContent(data)) setPending(file); else void run(file);
  };
  const btn = 'rounded border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-paper';

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]); }}
        className={`rounded-lg border-2 border-dashed p-4 text-center ${over ? 'border-crimson bg-[#FBEFF1]' : 'border-line bg-surface'}`}
      >
        <p className="font-serif text-lg font-semibold">¿Ya tienes un CV? Arrástralo aquí</p>
        <p className="mb-2 text-xs text-muted">PDF, Word (.docx), TXT o JSON. Se adapta a “{TEMPLATES[kind].label}” sin salir de tu navegador.</p>
        <button type="button" className={btn} disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Leyendo tu CV…' : 'Elegir archivo'}</button>
        <input ref={input} type="file" hidden accept=".pdf,.docx,.txt,.json" aria-label="Importar CV existente" onChange={(e) => choose(e.target.files?.[0])} />
      </div>
      {pending && (
        <div role="alertdialog" className="flex flex-wrap items-center gap-2 text-sm">
          Esto reemplazará lo que ya escribiste.
          <button type="button" className={btn} onClick={() => run(pending)}>Reemplazar</button>
          <button type="button" className={btn} onClick={() => { setPending(null); if (input.current) input.current.value = ''; }}>Cancelar</button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-crimson">{error}</p>}
      {result && (
        <div role="status" className="space-y-2 rounded-lg border border-line bg-surface p-3 text-sm">
          <p className="font-medium">CV importado. Revisa cada sección antes de descargar: la lectura automática puede equivocarse.</p>
          {result.warnings.length > 0 && <ul className="list-disc pl-5 text-crimson">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          {result.unassigned.length > 0 && (
            <details>
              <summary className="cursor-pointer">Texto que no se ubicó ({result.unassigned.length})</summary>
              <pre className="mt-1 whitespace-pre-wrap font-sans text-xs text-muted">{result.unassigned.join('\n')}</pre>
            </details>
          )}
          <div className="flex gap-2">
            <button type="button" className={btn} onClick={() => { onImport(result.previous); setResult(null); }}>Deshacer</button>
            <button type="button" className={btn} onClick={() => setResult(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}
