'use client';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';

const PAIRS = [
  { short: 'hice una tienda web', long: 'Desarrollé una aplicación web de comercio electrónico con React y TypeScript, optimizando el flujo de compra.' },
  { short: 'ayudé con la base de datos', long: 'Diseñé y documenté la base de datos del proyecto en PostgreSQL, garantizando la integridad de la información.' },
];

/** Bucle: frase corta del usuario → viñeta estilo Harvard. Con «reducir movimiento» queda fijo en el resultado. */
export function AutoExpandDemo() {
  // El servidor no conoce la preferencia del sistema: el primer render es igual para todos y recién después se aplica.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduced = useReducedMotion() && mounted;
  const [step, setStep] = useState(0); // 0 frase · 1 redactando · 2 resultado
  const [pair, setPair] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => (step === 2 ? (setStep(0), setPair((p) => (p + 1) % PAIRS.length)) : setStep(step + 1)), step === 2 ? 3600 : 1400);
    return () => clearTimeout(t);
  }, [step, reduced]);
  const cur = PAIRS[reduced ? 0 : pair];
  const shown = reduced ? 2 : step;
  return (
    <div role="img" aria-label={`Ejemplo animado: «${PAIRS[0].short}» se convierte en «${PAIRS[0].long}»`} className="mt-8 rounded-lg border border-white/20 bg-white/10 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-white/70">Tú escribes</p>
      <AnimatePresence mode="wait">
        <motion.p key={cur.short} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-1 inline-block rounded bg-white/15 px-3 py-1.5 text-sm text-white">{cur.short}</motion.p>
      </AnimatePresence>
      <div className="my-2 flex items-center gap-2 text-brand-light" aria-hidden>
        <Wand2 className={`h-4 w-4 ${shown === 1 ? 'animate-pulse' : ''}`} />
        <span className="text-xs font-semibold uppercase tracking-wide text-white/70">MoraCV redacta</span>
      </div>
      <div className="min-h-[4.5rem] rounded bg-white p-3 text-sm leading-snug text-ink">
        <AnimatePresence mode="wait">
          {shown === 2 ? (
            <motion.p key={cur.long} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>• {cur.long}</motion.p>
          ) : (
            <motion.p key="espera" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-muted">{shown === 1 ? 'Agregando verbo de acción y contexto…' : '…'}</motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}