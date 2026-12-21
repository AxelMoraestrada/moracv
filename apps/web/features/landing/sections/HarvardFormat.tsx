import { RULES } from '../content/rules';
import { SectionContainer } from '../components/SectionContainer';

export function HarvardFormat() {
  return (
    <SectionContainer id="formato-harvard" labelledBy="harvard-title">
      <h2 id="harvard-title" className="max-w-2xl font-serif text-4xl font-semibold leading-tight">
        El formato Harvard y por qué pasa los filtros ATS
      </h2>
      <p className="mt-3 max-w-xl text-muted">
        Cinco reglas que hacen que tu CV se lea bien tanto para una persona como para un robot.
      </p>

      <div className="mt-12 border-t border-ink">
        {RULES.map((r) => (
          <article key={r.title} className="grid gap-6 border-b border-line py-8 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <h3 className="font-serif text-2xl font-semibold">{r.title}</h3>
              <p className="mt-2 max-w-md leading-relaxed text-muted">{r.why}</p>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded border border-line bg-surface p-4">
                <dt className="text-sm font-semibold text-muted">Evita</dt>
                <dd className="mt-1 text-muted line-through decoration-muted/50">{r.avoid}</dd>
              </div>
              <div className="rounded border border-ok/40 bg-surface p-4">
                <dt className="text-sm font-semibold text-ok">Mejor</dt>
                <dd className="mt-1">{r.better}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </SectionContainer>
  );
}
