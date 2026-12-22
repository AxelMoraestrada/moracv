import Link from 'next/link';
import { TEMPLATES, TemplateKind } from '@moracv/shared';
import { DraftHint } from './DraftHint';

const DETAILS: Record<TemplateKind, string[]> = {
  'sin-experiencia': [
    'Educación primero, luego formación, proyectos y prácticas.',
    'Cada proyecto con su enlace al repositorio.',
    'Ideal para estudiantes, egresados y cambio de carrera.',
  ],
  'con-experiencia': [
    'Experiencia profesional primero, con empresa, ciudad y cargo.',
    'De 3 a 5 viñetas por cargo con resultados cuantificables.',
    'Incluye certificaciones y logros destacados.',
  ],
};

/** Pantalla de /builder cuando todavía no se eligió plantilla. */
export function TemplateChooser() {
  return (
    <main className="mx-auto flex h-full max-w-4xl flex-col justify-center overflow-y-auto px-6 py-12">
      <Link href="/" className="flex items-center gap-2 text-xl font-bold"><img src="/logo-marca.png" alt="" width={64} height={36} className="h-9 w-16" /><span>Mora<span className="text-brand">CV</span></span></Link>
      <h1 className="mt-8 font-serif text-4xl font-semibold">¿Qué tipo de CV Harvard necesitas?</h1>
      <p className="mt-3 max-w-xl text-muted">Las dos plantillas usan el mismo editor: escribes a la izquierda y tu CV se completa en vivo a la derecha.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {(Object.keys(TEMPLATES) as TemplateKind[]).map((k) => (
          <Link
            key={k}
            href={`/builder?tipo=${k}`}
            className="group flex flex-col rounded-lg border border-line bg-surface p-6 transition-colors hover:border-brand"
          >
            <span className="font-serif text-2xl font-semibold">{TEMPLATES[k].label.replace('CV Harvard ', 'Crear CV Harvard ')}</span>
            <span className="mt-2 text-muted">{TEMPLATES[k].tagline}</span>
            <ul className="mt-4 space-y-1.5 text-sm">
              {DETAILS[k].map((t) => <li key={t} className="flex gap-2"><span aria-hidden className="text-ok">✓</span>{t}</li>)}
            </ul>
            <DraftHint kind={k} />
            <span className="mt-6 inline-block rounded bg-brand px-4 py-2 text-center font-semibold text-white group-hover:bg-brand-dark">Empezar</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
