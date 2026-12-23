'use client';
import { motion } from 'framer-motion';

/** Aparece suavemente al entrar en pantalla (una sola vez). `delay` escalona varios elementos. */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay }}>
      {children}
    </motion.div>
  );
}
