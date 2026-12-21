'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/admin', label: 'Resumen' },
  { href: '/admin/actividad', label: 'Actividad diaria' },
];

export function Sidebar() {
  const pathname = usePathname();
  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/login');
  };
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="font-serif text-xl font-bold">MoraCV</p>
        <p className="text-sm text-muted">Panel administrativo</p>
      </div>
      <nav aria-label="Administración" className="flex-1 p-3">
        <ul className="space-y-1">
          {ITEMS.map((it) => {
            const active = it.href === '/admin' ? pathname === '/admin' : pathname.startsWith(it.href);
            return (
              <li key={it.href}>
                <Link href={it.href} aria-current={active ? 'page' : undefined}
                  className={`block rounded px-3 py-2 text-sm font-medium ${active ? 'bg-ink text-white' : 'text-ink hover:bg-paper'}`}>
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-1 border-t border-line p-3 text-sm">
        <Link href="/" className="block rounded px-3 py-2 text-muted hover:bg-paper">Volver al sitio</Link>
        <button type="button" onClick={logout} className="block w-full rounded px-3 py-2 text-left text-muted hover:bg-paper">Cerrar sesión</button>
      </div>
    </aside>
  );
}
