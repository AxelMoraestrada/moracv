'use client';
import { motion } from 'framer-motion';
import { Download, FileCheck2, Sparkles } from 'lucide-react';
import { HERO } from '../content/hero';

const ICONS = [FileCheck2, Sparkles, Download];

export function BenefitCards() {
  return (
    <ul className="mt-12 grid gap-3 sm:grid-cols-3">
      {HERO.benefits.map((b, i) => {
        const Icon = ICONS[i];
        return (
          <motion.li key={b.title} whileHover={{ y: -2 }} className="rounded-lg border border-white/20 bg-white/10 p-4">
            <Icon aria-hidden className="h-5 w-5 text-brand-light" />
            <p className="mt-3 font-serif text-base font-semibold leading-snug text-white">{b.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-white/90">{b.text}</p>
          </motion.li>
        );
      })}
    </ul>
  );
}
