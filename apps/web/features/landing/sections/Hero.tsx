import { HERO } from '../content/hero';
import { BUILDER_CON_HREF, BUILDER_SIN_HREF } from '../content/nav';
import { CtaButton } from '../components/CtaButton';
import { CvExampleSheet } from '../components/CvExampleSheet';

const tab = 'inline-block cursor-pointer rounded-t border border-b-0 border-line bg-paper px-4 py-2 text-sm font-medium text-muted hover:text-ink';

export function Hero() {
  return (
    <section id="inicio" aria-labelledby="hero-title" className="px-5 pb-20 pt-14 sm:px-8 sm:pt-20">
      <div className="mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h1 id="hero-title" className="font-serif text-6xl font-bold tracking-tight sm:text-7xl lg:text-8xl">{HERO.title}</h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink/90">{HERO.description}</p>

          {/* Dos caminos: la misma dinámica de editor en vivo, con la plantilla que corresponde a cada persona */}
          <div className="mt-9 grid gap-5 sm:grid-cols-2">
            {HERO.ctas.map((c) => (
              <div key={c.kind}>
                <CtaButton variant={c.kind === 'sin' ? 'primary' : 'secondary'} href={c.kind === 'sin' ? BUILDER_SIN_HREF : BUILDER_CON_HREF}>
                  <span className="block w-full">{c.label}</span>
                </CtaButton>
                <p className="mt-2 text-sm leading-snug text-muted">{c.hint}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">{HERO.note}</p>

          <ul className="mt-14 grid gap-px overflow-hidden rounded border border-line bg-line sm:grid-cols-3">
            {HERO.benefits.map((b) => (
              <li key={b.title} className="bg-surface p-4">
                <p className="font-serif text-base font-semibold leading-snug">{b.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.text}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* Pestañas sin JavaScript: dos radios nativos y estilos con peer */}
        <figure className="mx-auto w-full max-w-[520px]">
          <input type="radio" name="ejemplo" id="ejemplo-sin" defaultChecked className="peer/sin sr-only" />
          <input type="radio" name="ejemplo" id="ejemplo-con" className="peer/con sr-only" />
          <label htmlFor="ejemplo-sin" className={`${tab} peer-checked/sin:bg-ink peer-checked/sin:text-white peer-focus-visible/sin:outline peer-focus-visible/sin:outline-2 peer-focus-visible/sin:outline-crimson`}>Sin experiencia</label>
          <label htmlFor="ejemplo-con" className={`${tab} ml-1 peer-checked/con:bg-ink peer-checked/con:text-white peer-focus-visible/con:outline peer-focus-visible/con:outline-2 peer-focus-visible/con:outline-crimson`}>Con experiencia</label>

          <div className="hidden border border-line shadow-[0_28px_44px_-28px_rgba(20,33,61,.45)] peer-checked/sin:block">
            <CvExampleSheet kind="sin" />
          </div>
          <div className="hidden border border-line shadow-[0_28px_44px_-28px_rgba(20,33,61,.45)] peer-checked/con:block">
            <CvExampleSheet kind="con" />
          </div>

          {/* Hermanos directos de los radios: el selector peer solo alcanza a hermanos, no a descendientes */}
          <p className="mt-4 text-sm text-muted">{HERO.exampleCaption}</p>
          <ul className="mt-2 hidden space-y-1 text-sm peer-checked/sin:block">
            {HERO.exampleNotes.sin.map((n) => <li key={n} className="flex gap-2"><span aria-hidden className="text-ok">✓</span>{n}</li>)}
          </ul>
          <ul className="mt-2 hidden space-y-1 text-sm peer-checked/con:block">
            {HERO.exampleNotes.con.map((n) => <li key={n} className="flex gap-2"><span aria-hidden className="text-ok">✓</span>{n}</li>)}
          </ul>
        </figure>
      </div>
    </section>
  );
}
