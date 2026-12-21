import { adminGet } from '@/lib/admin-api';
import { ActivityChart, type ActivityDay } from '@/features/admin/components/ActivityChart';

export default async function ActivityPage() {
  const { data, error } = await adminGet<{ days: ActivityDay[] }>('/admin/activity?days=30');
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Actividad diaria</h1>
      <p className="mb-6 mt-1 text-muted">Cuántas personas entran cada día, abren el editor y descargan su CV.</p>
      {error || !data ? <div role="alert" className="rounded border border-crimson/30 bg-[#FBEFF1] p-4 text-crimson">{error}</div> : <ActivityChart days={data.days} />}
    </>
  );
}
