import type { Metadata } from 'next';
import '../../fonts';
import '../../globals.css';

export const metadata: Metadata = {
  title: 'Constructor de CV | MoraCV',
  description: 'Arma tu CV en formato Harvard con vista previa en vivo en hoja A4.',
};

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>
        <div className="h-screen">{children}</div>
      </body>
    </html>
  );
}
