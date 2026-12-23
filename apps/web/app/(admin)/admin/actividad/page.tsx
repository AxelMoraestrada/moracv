import { adminGet } from '@/lib/admin-api';
import { ActivityChart, type ActivityMonth } from '@/features/admin/components/ActivityChart';

export default async function ActivityPage() {
  const { data, error } = await adminGet<{ months: ActivityMonth[] }>('/admin/activity');
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Actividad mensual</h1>
      <p className="mb-6 mt-1 text-muted">Cuántas personas entran cada mes, abren el editor y descargan su CV.</p>
      {error || !data ? <div role="alert" className="rounded border border-danger/30 bg-[#FDEEEC] p-4 text-danger">{error}</div> : <ActivityChart months={data.months} />}
    </>
  );
}
