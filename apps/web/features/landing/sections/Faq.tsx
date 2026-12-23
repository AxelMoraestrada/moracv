import { Mail } from 'lucide-react';
import { FaqItem } from '../components/FaqItem';
import { SectionContainer } from '../components/SectionContainer';
import { FAQ } from '../content/faq';
import { CONTACT_EMAIL } from '../content/footer';

export function Faq() {
  return (
    <SectionContainer id="faq" labelledBy="faq-title" className="bg-surface">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.4fr]">
        <div>
          <h2 id="faq-title" className="font-serif text-4xl font-semibold">Dudas frecuentes</h2>
          <p className="mt-3 max-w-sm text-muted">Lo que más nos preguntan antes de armar el primer CV.</p>
          <div className="mt-8 max-w-sm rounded-lg border border-line bg-paper p-5">
            <Mail aria-hidden className="h-5 w-5 text-brand" />
            <p className="mt-2 font-semibold">¿Tienes otra pregunta?</p>
            <p className="mt-1 text-sm text-muted">Escríbenos a <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand underline-offset-2 hover:underline">{CONTACT_EMAIL}</a></p>
          </div>
        </div>
        <div className="border-t border-ink">{FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}</div>
      </div>
    </SectionContainer>
  );
}
