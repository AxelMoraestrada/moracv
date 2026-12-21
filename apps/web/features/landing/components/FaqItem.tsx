/** Acordeón nativo: funciona sin JavaScript, con teclado y con lectores de pantalla. */
export function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 font-serif text-xl font-semibold [&::-webkit-details-marker]:hidden">
        {q}
        <span aria-hidden className="mt-1 shrink-0 text-2xl leading-none text-crimson transition-transform group-open:rotate-45">+</span>
      </summary>
      <p className="max-w-prose pb-6 leading-relaxed text-muted">{a}</p>
    </details>
  );
}
