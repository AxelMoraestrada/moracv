import type { Metadata } from 'next';
import '../fonts';
import '../globals.css';

export const metadata: Metadata = { title: 'MoraCV', robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>
        <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">{children}</main>
      </body>
    </html>
  );
}
