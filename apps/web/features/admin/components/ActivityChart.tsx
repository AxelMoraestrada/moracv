'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface ActivityMonth { month: string; visits: number; builderOpens: number; downloads: number }

const label = (m: string, style: 'long' | 'short' = 'long') => {
  const s = new Date(`${m}-15T12:00:00Z`).toLocaleDateString('es-PE', { month: style, year: style === 'long' ? 'numeric' : '2-digit', timeZone: 'UTC' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const hasData = (m: ActivityMonth) => m.visits + m.builderOpens + m.downloads > 0;

/** Visitas por mes (barras HTML) y una tabla por mes con la opción de borrar los datos de un mes. */
export function ActivityChart({ months }: { months: ActivityMonth[] }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const max = Math.max(1, ...months.map((m) => m.visits));
  const total = months.reduce((a, m) => ({ v: a.v + m.visits, b: a.b + m.builderOpens, d: a.d + m.downloads }), { v: 0, b: 0, d: 0 });

  const remove = async (month: string) => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/admin/activity/${month}`, { method: 'DELETE' });
      if (res.status === 401) { window.location.assign('/login?next=/admin/actividad'); return; }
      if (!res.ok) throw new Error();
      setConfirm(null);
      router.refresh();
    } catch {
      setError('No se pudo borrar el mes. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="text-sm text-muted">{months.length === 1 ? 'Este mes' : `Desde ${label(months[0].month)}`}: {total.v} visitas, {total.b} aperturas del editor y {total.d} descargas.</p>
      <figure className="mt-4 rounded border border-line bg-surface p-4">
        <div role="img" aria-label="Visitas por mes" className="flex h-44 items-end gap-3">
          {months.map((m) => (
            <div key={m.month} className="flex h-full min-w-0 max-w-20 flex-1 flex-col items-center justify-end gap-1" title={`${label(m.month)}: ${m.visits} visitas`}>
              <span className="text-xs tabular-nums text-muted">{m.visits || ''}</span>
              <div className="w-full rounded-t bg-brand" style={{ height: `${Math.max(m.visits ? 3 : 0, (m.visits / max) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-3 border-t border-line pt-1" aria-hidden>
          {months.map((m) => <span key={m.month} className="min-w-0 max-w-20 flex-1 truncate text-center text-xs text-muted">{label(m.month, 'short')}</span>)}
        </div>
        <figcaption className="mt-2 text-xs text-muted">Cada barra es un mes (hora de Lima): visitas a la web.</figcaption>
      </figure>

      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6 overflow-x-auto rounded border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{['Mes', 'Visitas', 'Abrieron el editor', 'Descargas', ''].map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-medium">{h || <span className="sr-only">Acciones</span>}</th>)}</tr>
          </thead>
          <tbody>
            {[...months].reverse().map((m) => (
              <tr key={m.month} className="border-b border-line last:border-0">
                <td className="px-4 py-2">{label(m.month)}</td>
                <td className="px-4 py-2 tabular-nums">{m.visits}</td>
                <td className="px-4 py-2 tabular-nums">{m.builderOpens}</td>
                <td className="px-4 py-2 tabular-nums">{m.downloads}</td>
                <td className="px-4 py-2 text-right">
                  {!hasData(m) ? <span className="text-xs text-muted">Sin datos</span> : confirm === m.month ? (
                    <span className="inline-flex flex-wrap items-center justify-end gap-2">
                      <span className="text-xs text-muted">¿Borrar {label(m.month)}?</span>
                      <button type="button" disabled={busy} onClick={() => remove(m.month)} className="rounded bg-danger px-2 py-1 text-xs font-medium text-white disabled:opacity-60">Sí, borrar</button>
                      <button type="button" disabled={busy} onClick={() => setConfirm(null)} className="rounded border border-line px-2 py-1 text-xs font-medium hover:bg-paper">Cancelar</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirm(m.month)} aria-label={`Borrar ${label(m.month)}`} className="rounded border border-line px-2 py-1 text-xs font-medium text-danger hover:bg-paper">Borrar mes</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Borrar un mes elimina solo su fila de actividad. Los totales del Resumen y los rankings no cambian.</p>
    </>
  );
}
