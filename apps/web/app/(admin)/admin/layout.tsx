import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import '../../fonts';
import '../../globals.css';
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/auth';
import { Sidebar } from '@/features/admin/components/Sidebar';

export const metadata: Metadata = { title: 'Panel | MoraCV', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Segunda barrera (la primera es middleware.ts). El API vuelve a verificar el token en cada lectura.
  if (!(await verifyAdminToken((await cookies()).get(ADMIN_COOKIE)?.value))) redirect('/login?next=/admin');
  return (
    <html lang="es-PE">
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="min-w-0 flex-1 p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
