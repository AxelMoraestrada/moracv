'use client';
import { useMemo } from 'react';
import { ResumeData, validateAts } from '@moracv/shared';

/** Puntaje ATS en vivo con la lista de observaciones. El mismo validador se repite en el servidor al guardar. */
export function AtsPanel({ data }: { data: ResumeData }) {
  const report = useMemo(() => validateAts(data), [data]);
  const errors = report.issues.filter((i) => i.severity === 'error');
  const warnings = report.issues.filter((i) => i.severity === 'warning');
  const tone = report.score >= 80 ? 'text-ok' : report.score >= 50 ? 'text-ink' : 'text-crimson';

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-paper [&::-webkit-details-marker]:hidden">
        Revisión ATS <span className={`font-serif text-base font-bold ${tone}`}>{report.score}</span><span className="text-muted">/100</span>
      </summary>
      <div className="absolute right-0 z-30 mt-2 max-h-[70vh] w-[min(26rem,90vw)] overflow-y-auto rounded-lg border border-line bg-surface p-4 shadow-xl">
        <p className="text-sm">
          {report.canExport ? 'Tu CV cumple las reglas obligatorias.' : `Faltan ${errors.length} punto(s) obligatorio(s) para poder exportar.`}
        </p>
        {errors.length > 0 && (
          <>
            <h3 className="mt-3 text-sm font-semibold text-crimson">Obligatorio</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {dedupe(errors).map((i) => <li key={i.code + i.path}>{i.message}</li>)}
            </ul>
          </>
        )}
        {warnings.length > 0 && (
          <>
            <h3 className="mt-3 text-sm font-semibold">Recomendado</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
              {dedupe(warnings).map((i) => <li key={i.code + i.path}>{i.message}</li>)}
            </ul>
          </>
        )}
      </div>
    </details>
  );
}

const dedupe = <T extends { message: string }>(a: T[]) => a.filter((x, i) => a.findIndex((y) => y.message === x.message) === i);
