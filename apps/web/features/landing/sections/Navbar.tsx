'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CtaButton } from '../components/CtaButton';
import { NAV_LINKS } from '../content/nav';

/** Tres zonas: logo · enlaces centrados · botón. Sticky, con desenfoque más marcado al hacer scroll. */
export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={`sticky top-0 z-20 border-b border-white/10 text-white backdrop-blur-md transition-colors ${scrolled ? 'bg-deep/90 shadow-lg' : 'bg-deep/95'}`}>
      <nav aria-label="Principal" className="mx-auto grid h-16 max-w-6xl grid-cols-[auto_1fr] items-center gap-4 px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
        <Link href="#inicio" className="flex items-center gap-2 text-2xl font-bold tracking-tight"><img src="/logo-marca.png" alt="" width={64} height={36} className="h-9 w-16" /><span>Mora<span className="text-brand-light">CV</span></span></Link>
        <ul className="hidden items-center justify-center gap-7 md:flex">
          {NAV_LINKS.map((l) => <li key={l.href}><a href={l.href} className="text-sm font-medium hover:text-brand-light">{l.label}</a></li>)}
        </ul>
        <div className="flex items-center justify-self-end gap-3">
          <CtaButton size="sm" variant="inverted">Crear mi CV</CtaButton>
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded border border-white/30 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">Menú</summary>
            <ul className="absolute right-0 mt-2 w-56 rounded border border-line bg-surface p-2 text-ink shadow-lg">
              {NAV_LINKS.map((l) => <li key={l.href}><a href={l.href} className="block rounded px-3 py-2 text-sm hover:bg-paper">{l.label}</a></li>)}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}