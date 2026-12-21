import Link from 'next/link';
import { ADMIN_HREF, NAV_LINKS } from '../content/nav';
import { CtaButton } from '../components/CtaButton';

/** Sin JavaScript: el menú móvil es un <details> nativo. */
export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
      <nav aria-label="Principal" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="#inicio" className="font-serif text-2xl font-bold tracking-tight">MoraCV</Link>

        <ul className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}><a href={l.href} className="text-sm font-medium hover:text-crimson">{l.label}</a></li>
          ))}
        </ul>

        <div className="flex items-center gap-4">
          <Link href={ADMIN_HREF} className="hidden text-xs text-muted hover:text-ink sm:inline">Acceso Admin</Link>
          <CtaButton size="sm">Armar mi CV</CtaButton>
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded border border-line px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">Menú</summary>
            <ul className="absolute right-0 mt-2 w-56 rounded border border-line bg-surface p-2 shadow-lg">
              {NAV_LINKS.map((l) => (
                <li key={l.href}><a href={l.href} className="block rounded px-3 py-2 text-sm hover:bg-paper">{l.label}</a></li>
              ))}
              <li><Link href={ADMIN_HREF} className="block rounded px-3 py-2 text-xs text-muted hover:bg-paper">Acceso Admin</Link></li>
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}
