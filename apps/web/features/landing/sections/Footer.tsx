import { NAV_LINKS } from '../content/nav';
import { FOOTER } from '../content/footer';

export function Footer() {
  return (
    <footer className="bg-deep text-white px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:justify-between">
        <div className="max-w-sm">
          <p className="flex items-center gap-2 text-xl font-bold"><img src="/logo-marca.png" alt="" width={64} height={36} className="h-9 w-16" /><span>Mora<span className="text-brand-light">CV</span></span></p>
          <p className="mt-2 text-sm leading-relaxed text-white/70">{FOOTER.privacy}</p>
        </div>
        <nav aria-label="Pie de página">
          <ul className="space-y-2 text-sm">
            {NAV_LINKS.map((l) => <li key={l.href}><a href={l.href} className="hover:text-brand-light">{l.label}</a></li>)}
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-xs text-white/60">© {new Date().getFullYear()} MoraCV</p>
    </footer>
  );
}