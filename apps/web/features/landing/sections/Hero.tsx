import { HERO } from '../content/hero';
import { CvExampleSheet } from '../components/CvExampleSheet';

const tab = 'inline-block cursor-pointer rounded-t border border-b-0 border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white/80 hover:text-white';

export function Hero() {
  return (
    <section id="inicio" aria-labelledby="hero-title" className="bg-gradient-to-br from-deep via-[#1E0B5E] to-[#3A10B0] px-5 pb-20 pt-14 text-white sm:px-8 sm:pt-20">
      <div className="mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h1 id="hero-title" className="text-6xl font-extrabold tracking-tight sm:text-7xl lg:text-8xl">Mora<span className="text-brand-light">CV</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/90">{HERO.description}</p>

          <p className="mt-6 text-sm text-white/70">{HERO.note}</p>

          <ul className="mt-14 grid gap-px overflow-hidden rounded border border-white/15 bg-white/15 sm:grid-cols-3">
            {HERO.benefits.map((b) => (
              <li key={b.title} className="bg-white/10 p-4">
                <p className="font-serif text-base font-semibold leading-snug">{b.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{b.text}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* Pestañas sin JavaScript: dos radios nativos y estilos con peer */}
        <figure className="mx-auto w-full max-w-[520px]">
          <input type="radio" name="ejemplo" id="ejemplo-sin" defaultChecked className="peer/sin sr-only" />
          <input type="radio" name="ejemplo" id="ejemplo-con" className="peer/con sr-only" />
          <label htmlFor="ejemplo-sin" className={`${tab} peer-checked/sin:bg-white peer-checked/sin:text-ink peer-focus-visible/sin:outline peer-focus-visible/sin:outline-2 peer-focus-visible/sin:outline-brand-light`}>Sin experiencia</label>
          <label htmlFor="ejemplo-con" className={`${tab} ml-1 peer-checked/con:bg-white peer-checked/con:text-ink peer-focus-visible/con:outline peer-focus-visible/con:outline-2 peer-focus-visible/con:outline-brand-light`}>Con experiencia</label>

          <div className="hidden border border-white/20 shadow-[0_28px_60px_-24px_rgba(0,0,0,.6)] peer-checked/sin:block">
            <CvExampleSheet kind="sin" />
          </div>
          <div className="hidden border border-white/20 shadow-[0_28px_60px_-24px_rgba(0,0,0,.6)] peer-checked/con:block">
            <CvExampleSheet kind="con" />
          </div>

          {/* Hermanos directos de los radios: el selector peer solo alcanza a hermanos, no a descendientes */}
          <p className="mt-4 text-sm text-white/70">{HERO.exampleCaption}</p>
          <ul className="mt-2 hidden space-y-1 text-sm peer-checked/sin:block">
            {HERO.exampleNotes.sin.map((n) => <li key={n} className="flex gap-2"><span aria-hidden className="text-[#7FE3A8]">✓</span>{n}</li>)}
          </ul>
          <ul className="mt-2 hidden space-y-1 text-sm peer-checked/con:block">
            {HERO.exampleNotes.con.map((n) => <li key={n} className="flex gap-2"><span aria-hidden className="text-[#7FE3A8]">✓</span>{n}</li>)}
          </ul>
        </figure>
      </div>
    </section>
  );
}