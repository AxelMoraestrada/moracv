'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/admin', label: 'Resumen' },
  { href: '/admin/actividad', label: 'Actividad mensual' },
  { href: '/admin/mantenimiento', label: 'Mantenimiento' },
];

export function Sidebar() {
  const pathname = usePathname();
  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/login');
  };
  return (
    <aside className="flex w-56 shrink-0 flex-col bg-deep text-white">
      <div className="border-b border-white/10 px-5 py-4">
        <img src="/logo-marca.png" alt="MoraCV" width={128} height={72} className="h-[72px] w-32" />
        <p className="mt-2 text-sm text-white/70">Panel administrativo</p>
      </div>
      <nav aria-label="Administración" className="flex-1 p-3">
        <ul className="space-y-1">
          {ITEMS.map((it) => {
            const active = it.href === '/admin' ? pathname === '/admin' : pathname.startsWith(it.href);
            return (
              <li key={it.href}>
                <Link href={it.href} aria-current={active ? 'page' : undefined}
                  className={`block rounded px-3 py-2 text-sm font-medium ${active ? 'bg-brand text-white' : 'text-white/85 hover:bg-white/10'}`}>
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3 text-sm">
        <Link href="/" className="block rounded px-3 py-2 text-white/70 hover:bg-white/10">Volver al sitio</Link>
        <button type="button" onClick={logout} className="block w-full rounded px-3 py-2 text-left text-white/70 hover:bg-white/10">Cerrar sesión</button>
      </div>
    </aside>
  );
}
