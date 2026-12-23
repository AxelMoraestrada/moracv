import Link from 'next/link';

/** Página de texto legal sencilla, con la misma identidad visual. */
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: { h: string; p: string[] }[] }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
      <Link href="/" className="text-sm font-medium text-brand hover:text-brand-dark">← Volver al inicio</Link>
      <h1 className="mt-6 font-serif text-4xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Última actualización: {updated}</p>
      {sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="font-serif text-2xl font-semibold">{s.h}</h2>
          {s.p.map((t) => <p key={t} className="mt-2 leading-relaxed text-muted">{t}</p>)}
        </section>
      ))}
    </main>
  );
}
