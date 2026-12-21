'use client';
import { useState } from 'react';
import Link from 'next/link';

/** Solo se permiten rutas internas de /admin como destino (evita redirecciones abiertas). */
export const safeNext = (n?: string) => (n && /^\/admin(\/[\w-]*)*$/.test(n) ? n : '/admin');

export function LoginForm({ next }: { next?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      if (res.ok) { window.location.assign(safeNext(next)); return; } // recarga completa: el servidor ya ve la cookie
      const j = (await res.json().catch(() => ({}))) as { message?: string };
      setError(j.message ?? 'No se pudo iniciar sesión.');
    } catch {
      setError('No se pudo conectar con el servidor.');
    }
    setBusy(false);
  };

  const input = 'w-full rounded border border-line bg-surface px-3 py-2 text-ink';
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Acceso de administrador</h1>
      <p className="mt-2 text-muted">Panel de estadísticas de MoraCV. Para crear tu CV no necesitas iniciar sesión.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">Correo</label>
          <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">Contraseña</label>
          <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </div>
        {error && <p role="alert" className="text-sm text-crimson">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded bg-crimson px-4 py-2.5 font-semibold text-white hover:bg-crimson-dark disabled:opacity-60">
          {busy ? 'Un momento…' : 'Entrar'}
        </button>
      </form>
      <Link href="/" className="mt-6 inline-block text-sm text-muted underline underline-offset-4">Volver al inicio</Link>
    </>
  );
}
