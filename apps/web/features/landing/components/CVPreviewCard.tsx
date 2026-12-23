'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { HERO } from '../content/hero';
import { CvExampleSheet } from './CvExampleSheet';

const OPTIONS = [{ kind: 'sin', label: 'Sin experiencia' }, { kind: 'con', label: 'Con experiencia' }] as const;

/** Hoja A4 de ejemplo (HTML real) con selector tipo píldora. */
export function CVPreviewCard() {
  const [kind, setKind] = useState<'sin' | 'con'>('sin');
  const dir = kind === 'sin' ? -16 : 16;
  return (
    <figure className="mx-auto w-full max-w-[520px]">
      <div role="radiogroup" aria-label="Tipo de ejemplo" className="relative mb-4 inline-flex rounded-full border border-white/20 bg-white/10 p-1">
        {OPTIONS.map((o) => (
          <button key={o.kind} type="button" role="radio" aria-checked={kind === o.kind} onClick={() => setKind(o.kind)}
            className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-light ${kind === o.kind ? 'text-ink' : 'text-white/80 hover:text-white'}`}>
            {kind === o.kind && <motion.span layoutId="pildora-ejemplo" className="absolute inset-0 rounded-full bg-white" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="relative">{o.label}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={kind} initial={{ opacity: 0, x: dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -dir }} transition={{ duration: 0.25 }}>
          <div className="overflow-hidden rounded-sm bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,.65),0_8px_16px_-8px_rgba(0,0,0,.4)]">
            <CvExampleSheet kind={kind} />
          </div>
          <ul className="mt-4 space-y-1 text-sm text-white/90">
            {HERO.exampleNotes[kind].map((n) => <li key={n} className="flex gap-2"><span aria-hidden className="text-[#7FE3A8]">✓</span>{n}</li>)}
          </ul>
        </motion.div>
      </AnimatePresence>
      <figcaption className="mt-3 text-sm text-white/70">{HERO.exampleCaption}</figcaption>
    </figure>
  );
}
