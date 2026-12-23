import { adminGet } from '@/lib/admin-api';
import { Maintenance, type MaintenanceData } from '@/features/admin/components/Maintenance';

export default async function MaintenancePage() {
  const { data, error } = await adminGet<MaintenanceData>('/admin/maintenance');
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Mantenimiento</h1>
      <p className="mb-6 mt-1 text-muted">Cuánto ocupa la base de datos y cómo liberar espacio sin perder tus estadísticas.</p>
      {error || !data ? <div role="alert" className="rounded border border-danger/30 bg-[#FDEEEC] p-4 text-danger">{error}</div> : <Maintenance data={data} />}
    </>
  );
}
