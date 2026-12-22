'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ResumeData, TEMPLATES, TemplateKind } from '@moracv/shared';
import { AtsPanel } from './AtsPanel';

type Props = {
  data: ResumeData;
  savedAt: string | null;
  storageError: boolean;
  onLoad: (text: string) => string | null; // devuelve un mensaje de error o null
  onClear: () => void;
  onDownload: (format: 'docx' | 'pdf') => void;
  busy: 'docx' | 'pdf' | null;
  kind: TemplateKind;
};

const btn = 'rounded border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-paper';

export function TopBar({ data, savedAt, storageError, onLoad, onClear, onDownload, busy, kind }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const saveJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moracv-cv.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadFile = async (file?: File) => {
    if (!file) return;
    const err = onLoad(await file.text());
    setMessage(err);
    if (fileRef.current) fileRef.current.value = '';
  };

  const time = savedAt ? new Date(savedAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-t-4 border-line border-t-brand bg-surface px-4 py-2">
      <Link href="/" className="flex items-center gap-2 text-xl font-bold"><img src="/logo-marca.png" alt="" width={64} height={36} className="h-9 w-16" /><span>Mora<span className="text-brand">CV</span></span></Link>
      <span className="flex items-center gap-2 text-sm">
        <span className="rounded-full border border-line bg-paper px-3 py-0.5 font-medium">{TEMPLATES[kind].label}</span>
        <Link href="/builder" className="text-xs text-muted underline underline-offset-2 hover:text-ink">Cambiar plantilla</Link>
      </span>
      <p className="hidden text-xs text-muted sm:block" role="status">
        {storageError ? 'No se pudo guardar en este navegador. Descarga tu JSON.' : time ? `Guardado en tu navegador a las ${time}` : 'Se guarda solo en tu navegador'}
      </p>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <AtsPanel data={data} />
        <button type="button" onClick={saveJson} className={btn}>Guardar JSON</button>
        <button type="button" onClick={() => fileRef.current?.click()} className={btn}>Cargar JSON</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => loadFile(e.target.files?.[0])} aria-label="Cargar archivo JSON" />
        {confirming ? (
          <span className="flex items-center gap-1 text-sm">
            ¿Borrar todo?
            <button type="button" onClick={() => { onClear(); setConfirming(false); setMessage(null); }} className="rounded bg-danger px-2 py-1 font-medium text-white">Sí, borrar</button>
            <button type="button" onClick={() => setConfirming(false)} className={btn}>Cancelar</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className={btn}>Limpiar todo</button>
        )}
        <button type="button" onClick={() => onDownload('pdf')} disabled={busy !== null} className="rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          {busy === 'pdf' ? 'Generando…' : 'Descargar .pdf'}
        </button>
        <button type="button" onClick={() => onDownload('docx')} disabled={busy !== null} className="rounded border border-brand bg-surface px-3 py-1.5 text-sm font-semibold text-brand hover:bg-paper disabled:opacity-60">
          {busy === 'docx' ? 'Generando…' : 'Descargar .docx'}
        </button>
      </div>
      {message && <p role="alert" className="w-full text-sm text-danger">{message}</p>}
    </header>
  );
}
