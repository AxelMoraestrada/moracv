import { AutoExpandDemo } from '../components/AutoExpandDemo';
import { BenefitCards } from '../components/BenefitCards';
import { CtaButton } from '../components/CtaButton';
import { CVPreviewCard } from '../components/CVPreviewCard';
import { HERO } from '../content/hero';

export function Hero() {
  return (
    <section id="inicio" aria-labelledby="hero-title" className="bg-gradient-to-br from-deep via-[#1E0B5E] to-[#3A10B0] px-5 pb-20 pt-14 text-white sm:px-8 sm:pt-20">
      <div className="mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h1 id="hero-title" className="text-6xl font-extrabold tracking-tight sm:text-7xl lg:text-8xl">Mora<span className="text-brand-light">CV</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/90">{HERO.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <CtaButton variant="inverted">Crear mi CV gratis</CtaButton>
            <a href="#formato-harvard" className="text-sm font-medium text-white/80 underline-offset-4 hover:text-white hover:underline">Ver reglas ATS</a>
          </div>
          <p className="mt-4 text-sm text-white/70">{HERO.note}</p>
          <BenefitCards />
          <AutoExpandDemo />
        </div>
        <CVPreviewCard />
      </div>
    </section>
  );
}