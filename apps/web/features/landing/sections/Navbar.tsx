import Link from 'next/link';
import { NAV_LINKS } from '../content/nav';

/** Sin JavaScript: el menú móvil es un <details> nativo. */
export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-deep/95 text-white backdrop-blur">
      <nav aria-label="Principal" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="#inicio" className="flex items-center gap-2 text-2xl font-bold tracking-tight"><img src="/logo-marca.png" alt="" width={64} height={36} className="h-9 w-16" /><span>Mora<span className="text-brand-light">CV</span></span></Link>

        <ul className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}><a href={l.href} className="text-sm font-medium hover:text-brand-light">{l.label}</a></li>
          ))}
        </ul>

        <div className="flex items-center gap-4">
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded border border-white/30 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">Menú</summary>
            <ul className="absolute right-0 mt-2 w-56 rounded border border-line bg-surface p-2 text-ink shadow-lg">
              {NAV_LINKS.map((l) => (
                <li key={l.href}><a href={l.href} className="block rounded px-3 py-2 text-sm hover:bg-paper">{l.label}</a></li>
              ))}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}