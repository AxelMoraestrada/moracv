import { FAQ } from '../content/faq';
import { FaqItem } from '../components/FaqItem';
import { SectionContainer } from '../components/SectionContainer';

export function Faq() {
  return (
    <SectionContainer id="faq" labelledBy="faq-title" className="bg-surface">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.4fr]">
        <div>
          <h2 id="faq-title" className="font-serif text-4xl font-semibold">Dudas frecuentes</h2>
          <p className="mt-3 max-w-sm text-muted">Lo que más nos preguntan antes de armar el primer CV.</p>
        </div>
        <div className="border-t border-ink">
          {FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}
        </div>
      </div>
    </SectionContainer>
  );
}
