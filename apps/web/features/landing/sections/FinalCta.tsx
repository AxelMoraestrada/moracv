import { CtaButton } from '../components/CtaButton';
import { BUILDER_CON_HREF, BUILDER_SIN_HREF } from '../content/nav';
import { FOOTER } from '../content/footer';
import { HERO } from '../content/hero';

export function FinalCta() {
  return (
    <section id="empezar" aria-labelledby="final-title" className="bg-gradient-to-br from-brand-dark via-brand to-[#8B4DFF] px-5 py-20 text-white sm:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h2 id="final-title" className="font-serif text-4xl font-semibold leading-tight">{FOOTER.final.title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">{FOOTER.final.text}</p>
        {/* Misma jerarquía visual para las dos plantillas */}
        <div className="mt-9 flex flex-col items-stretch justify-center gap-4 sm:flex-row">
          <CtaButton variant="inverted" href={BUILDER_SIN_HREF}>{HERO.ctas[0].label}</CtaButton>
          <CtaButton variant="inverted" href={BUILDER_CON_HREF}>{HERO.ctas[1].label}</CtaButton>
        </div>
        <ul aria-label="Formatos de descarga" className="mt-6 flex justify-center gap-3">
          {['.DOCX', '.PDF'].map((f) => <li key={f} className="rounded-full border border-white/40 px-3 py-1 text-xs font-semibold tracking-wide">{f}</li>)}
        </ul>
      </div>
    </section>
  );
}
