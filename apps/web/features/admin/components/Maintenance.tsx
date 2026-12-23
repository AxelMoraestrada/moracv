'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface MaintenanceData { dbSizeBytes: number; keywordCap: number; lowUseKeywords: number; tables: { name: string; rows: number }[] }

const TABLE_LABEL: Record<string, string> = {
  system_metrics: 'Totales (visitas, descargas…)',
  monthly_metrics: 'Actividad por mes',
  keyword_stats: 'Palabras clave (puestos, tecnologías, habilidades)',
};
const mb = (b: number) => `${(b / 1024 / 1024).toLocaleString('es-PE', { maximumFractionDigits: 1 })} MB`;

export function Maintenance({ data }: { data: MaintenanceData }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const kw = data.tables.find((t) => t.name === 'keyword_stats')?.rows ?? 0;
  const pct = Math.min(100, Math.round((kw / data.keywordCap) * 100));
  const near = pct >= 80;

  const clean = async () => {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/admin/keywords', { method: 'DELETE' });
      if (res.status === 401) { window.location.assign('/login?next=/admin/mantenimiento'); return; }
      if (!res.ok) throw new Error();
      const { deleted } = (await res.json()) as { deleted: number };
      setConfirm(false);
      setMsg({ ok: true, text: deleted ? `Se borraron ${deleted} palabras de un solo uso.` : 'No había palabras de un solo uso.' });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: 'No se pudo limpiar. Inténtalo de nuevo.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded border border-line bg-surface p-5">
        <h2 className="font-serif text-xl font-semibold">Tamaño de la base de datos</h2>
        <p className="mt-2 text-3xl font-semibold tabular-nums">{mb(data.dbSizeBytes)}</p>
        <p className="mt-1 text-xs text-muted">Incluye tablas del sistema, por eso nunca es cero. Compáralo con el límite de tu plan.</p>
      </section>

      <section className="overflow-x-auto rounded border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted"><tr><th scope="col" className="px-4 py-3 font-medium">Tabla</th><th scope="col" className="px-4 py-3 font-medium">Filas</th></tr></thead>
          <tbody>
            {data.tables.map((t) => (
              <tr key={t.name} className="border-b border-line last:border-0"><td className="px-4 py-2">{TABLE_LABEL[t.name] ?? t.name}</td><td className="px-4 py-2 tabular-nums">{t.rows}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded border border-line bg-surface p-5">
        <h2 className="font-serif text-xl font-semibold">Palabras clave</h2>
        <p className="mt-1 text-sm text-muted">Es lo único que puede crecer sin parar, porque cada persona escribe puestos y tecnologías distintos. Al llegar al tope ({data.keywordCap}), ya no se crean palabras nuevas; las existentes siguen sumando.</p>
        <div className="mt-4 h-2 rounded bg-line" role="progressbar" aria-label="Uso del tope de palabras clave" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-2 rounded ${near ? 'bg-danger' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted">{kw} de {data.keywordCap} ({pct} %){near ? ' · cerca del tope: conviene limpiar' : ''}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {confirm ? (
            <>
              <span className="text-sm">¿Borrar {data.lowUseKeywords} palabras de un solo uso? No se puede deshacer.</span>
              <button type="button" disabled={busy} onClick={clean} className="rounded bg-danger px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">Sí, borrar</button>
              <button type="button" disabled={busy} onClick={() => setConfirm(false)} className="rounded border border-line px-3 py-1.5 text-sm font-medium hover:bg-paper">Cancelar</button>
            </>
          ) : (
            <button type="button" disabled={data.lowUseKeywords === 0} onClick={() => setConfirm(true)} className="rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
              Limpiar palabras de un solo uso ({data.lowUseKeywords})
            </button>
          )}
        </div>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${msg.ok ? 'text-ok' : 'text-danger'}`}>{msg.text}</p>}
      </section>
    </div>
  );
}
