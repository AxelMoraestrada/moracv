import type { Metadata } from 'next';
import '../fonts';
import '../globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'MoraCV | CV en formato Harvard optimizado para ATS',
  description:
    'Crea tu CV en formato Harvard optimizado para filtros ATS en minutos. Responde preguntas guiadas y descarga gratis en Word y PDF.',
  openGraph: { title: 'MoraCV', description: 'CV en formato Harvard optimizado para filtros ATS. Gratis, en Word y PDF.', type: 'website', locale: 'es_PE' },
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-crimson focus:px-4 focus:py-2 focus:text-white">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
