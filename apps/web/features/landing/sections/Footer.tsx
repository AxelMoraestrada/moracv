import Link from 'next/link';
import { ADMIN_HREF, NAV_LINKS } from '../content/nav';
import { FOOTER } from '../content/footer';

export function Footer() {
  return (
    <footer className="border-t border-line px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:justify-between">
        <div className="max-w-sm">
          <p className="font-serif text-xl font-bold">MoraCV</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{FOOTER.privacy}</p>
        </div>
        <nav aria-label="Pie de página">
          <ul className="space-y-2 text-sm">
            {NAV_LINKS.map((l) => <li key={l.href}><a href={l.href} className="hover:text-crimson">{l.label}</a></li>)}
            <li><Link href={ADMIN_HREF} className="text-xs text-muted hover:text-ink">Acceso Admin</Link></li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-xs text-muted">© {new Date().getFullYear()} MoraCV</p>
    </footer>
  );
}
