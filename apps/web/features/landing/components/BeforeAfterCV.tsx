import { CheckCircle2, XCircle } from 'lucide-react';

const Line = ({ w, dark }: { w: string; dark?: boolean }) => <div className={`h-1.5 rounded-sm ${dark ? 'bg-ink/80' : 'bg-ink/20'}`} style={{ width: w }} />;

/** Dos miniaturas hechas solo con HTML/CSS: lo que bloquea un ATS frente al formato Harvard. */
export function BeforeAfterCV() {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <figure>
        <div aria-hidden className="flex h-64 overflow-hidden rounded border border-line bg-white shadow-md">
          <div className="w-2/5 space-y-2 bg-brand/80 p-3">
            <div className="mx-auto h-12 w-12 rounded-full bg-white/80" />
            {['90%', '70%', '85%', '55%'].map((w) => <div key={w} className="h-2 rounded-full bg-white/30"><div className="h-2 rounded-full bg-white" style={{ width: w }} /></div>)}
            <div className="h-8 rounded bg-white/25" />
          </div>
          <div className="flex-1 space-y-2 p-3">
            <div className="h-4 w-3/4 rounded bg-brand/30" />
            <div className="grid grid-cols-2 gap-2"><div className="h-14 rounded bg-brand/15" /><div className="h-14 rounded bg-ink/10" /></div>
            <Line w="100%" /><Line w="80%" /><div className="h-10 rounded bg-brand/20" /><Line w="90%" /><Line w="60%" />
          </div>
        </div>
        <figcaption className="mt-3 flex items-center gap-2 text-sm font-semibold"><XCircle aria-hidden className="h-5 w-5 text-danger/80" />No recomendado: bloqueado por ATS</figcaption>
        <p className="text-sm text-muted">Dos columnas, foto, barras de nivel y bloques de color.</p>
      </figure>
      <figure>
        <div aria-hidden className="h-64 space-y-2 overflow-hidden rounded border border-line bg-white p-4 shadow-md">
          <div className="mx-auto h-2.5 w-1/2 rounded-sm bg-ink" />
          <div className="mx-auto"><Line w="55%" /></div>
          {[['RESUMEN', ['100%', '85%']], ['EXPERIENCIA', ['95%', '100%', '70%']], ['EDUCACIÓN', ['90%', '60%']]].map(([t, ls]) => (
            <div key={t as string} className="pt-1">
              <div className="h-2 w-1/4 rounded-sm bg-ink/80" /><div className="my-1 border-t border-ink/60" />
              <div className="space-y-1">{(ls as string[]).map((w, i) => <Line key={i} w={w} />)}</div>
            </div>
          ))}
        </div>
        <figcaption className="mt-3 flex items-center gap-2 text-sm font-semibold"><CheckCircle2 aria-hidden className="h-5 w-5 text-ok" />Optimizado: formato Harvard</figcaption>
        <p className="text-sm text-muted">Una sola columna, líneas divisorias finas y jerarquía clara.</p>
      </figure>
    </div>
  );
}
