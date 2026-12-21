import { STEPS } from '../content/steps';
import { SectionContainer } from '../components/SectionContainer';

export function HowItWorks() {
  return (
    <SectionContainer id="como-funciona" labelledBy="como-title" className="bg-surface">
      <h2 id="como-title" className="font-serif text-4xl font-semibold">¿Cómo funciona?</h2>
      <p className="mt-3 max-w-xl text-muted">Tres pasos, de las preguntas al archivo listo para postular.</p>

      {/* Es una secuencia real, por eso va numerada */}
      <ol className="mt-12 grid gap-10 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="border-t-2 border-ink pt-5">
            <p className="font-serif text-5xl font-semibold text-crimson" aria-hidden>{i + 1}</p>
            <h3 className="mt-3 font-serif text-xl font-semibold">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
