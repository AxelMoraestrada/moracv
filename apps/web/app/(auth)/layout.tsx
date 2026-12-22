import type { Metadata } from 'next';
import '../fonts';
import '../globals.css';

export const metadata: Metadata = { title: 'MoraCV', robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body className="bg-gradient-to-br from-deep via-[#1E0B5E] to-[#3A10B0]">
        <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
          <img src="/logo-marca.png" alt="MoraCV" width={160} height={90} className="mx-auto mb-6 h-[90px] w-40" />
          <div className="rounded-xl bg-surface p-8 shadow-2xl">{children}</div>
        </main>
      </body>
    </html>
  );
}
