import Link from 'next/link';
import { FOOTER, CONTACT_EMAIL } from '../content/footer';
import { NAV_LINKS } from '../content/nav';

export function Footer() {
  return (
    <footer className="bg-deep px-5 py-10 text-white sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:justify-between">
        <div className="max-w-sm">
          <p className="flex items-center gap-2 text-xl font-bold"><img src="/logo-marca.png" alt="" width={64} height={36} className="h-9 w-16" /><span>Mora<span className="text-brand-light">CV</span></span></p>
          <p className="mt-3 text-sm leading-relaxed text-white/70">{FOOTER.privacy}</p>
        </div>
        <nav aria-label="Pie de página" className="flex gap-12 text-sm">
          <ul className="space-y-2">{NAV_LINKS.map((l) => <li key={l.href}><a href={l.href} className="hover:text-brand-light">{l.label}</a></li>)}</ul>
          <ul className="space-y-2">
            <li><Link href="/privacidad" className="hover:text-brand-light">Privacidad</Link></li>
            <li><Link href="/terminos" className="hover:text-brand-light">Términos</Link></li>
            <li><a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-brand-light">{CONTACT_EMAIL}</a></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/60 md:flex-row md:justify-between">
        <p>© 2026 MoraCV. Todos los derechos reservados.</p>
        <p className="max-w-xl">MoraCV no está afiliado a la Universidad de Harvard; emplea el estándar de formato conocido como formato Harvard.</p>
        <p>Hecho en Perú</p>
      </div>
    </footer>
  );
}