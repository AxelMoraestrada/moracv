import { FileDown, MessageSquareText, Wand2 } from 'lucide-react';
import { CtaButton } from '../components/CtaButton';
import { Reveal } from '../components/Reveal';
import { SectionContainer } from '../components/SectionContainer';
import { STEPS } from '../content/steps';

const ICONS = [MessageSquareText, Wand2, FileDown];

export function HowItWorks() {
  return (
    <SectionContainer id="como-funciona" labelledBy="como-title" className="bg-surface !py-14">
      <h2 id="como-title" className="font-serif text-4xl font-semibold">¿Cómo funciona?</h2>
      <p className="mt-3 max-w-xl text-muted">Tres pasos, de las preguntas al archivo listo para postular.</p>
      {/* Es una secuencia real, por eso va numerada */}
      <ol className="mt-10 grid gap-8 md:grid-cols-3">
        {STEPS.map((s, i) => {
          const Icon = ICONS[i];
          return (
            <li key={s.title}>
              <Reveal delay={i * 0.12} className="h-full rounded-lg border border-line border-t-2 border-t-brand bg-paper p-6">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="font-serif text-4xl font-semibold text-brand">{i + 1}</span>
                  <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full bg-brand/10 text-brand"><Icon className="h-5 w-5" /></span>
                </div>
                <h3 className="mt-3 font-serif text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.text}</p>
              </Reveal>
            </li>
          );
        })}
      </ol>
      <div className="mt-10"><CtaButton>Empezar ahora →</CtaButton></div>
    </SectionContainer>
  );
}
