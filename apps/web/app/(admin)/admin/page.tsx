import { adminGet } from '@/lib/admin-api';
import { Ranking, StatCards, type Stats } from '@/features/admin/components/StatCards';

export default async function AdminHome() {
  const { data, error } = await adminGet<Stats>('/admin/stats');
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Resumen</h1>
      <p className="mb-8 mt-1 text-muted">Uso anónimo de MoraCV. Solo lectura: no se guardan nombres, correos ni el contenido de los CVs.</p>
      {error || !data ? (
        <div role="alert" className="rounded border border-crimson/30 bg-[#FBEFF1] p-4 text-crimson">{error}</div>
      ) : (
        <>
          <StatCards s={data} />
          <div className="mt-8 grid gap-10 lg:grid-cols-3">
            <Ranking title="Puestos más ingresados" rows={data.topRoles} />
            <Ranking title="Tecnologías más ingresadas" rows={data.topTech} />
            <Ranking title="Habilidades blandas" rows={data.topSoft} />
          </div>
          <p className="mt-8 text-xs text-muted">Actualizado {new Date(data.generatedAt).toLocaleTimeString('es-PE')}. Las métricas se guardan en caché 60 segundos.</p>
        </>
      )}
    </>
  );
}
