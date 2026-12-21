export interface ActivityDay { day: string; visits: number; builderOpens: number; downloads: number }

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', timeZone: 'UTC' });

/** Barras de visitas por día (SVG dibujado en el servidor) y una tabla con todos los datos. */
export function ActivityChart({ days }: { days: ActivityDay[] }) {
  const W = 720, H = 180, PAD = 8;
  const max = Math.max(1, ...days.map((d) => d.visits));
  const bw = (W - PAD * 2) / days.length;
  const total = days.reduce((a, d) => ({ v: a.v + d.visits, b: a.b + d.builderOpens, d: a.d + d.downloads }), { v: 0, b: 0, d: 0 });
  return (
    <>
      <p className="text-sm text-muted">Últimos {days.length} días: {total.v} visitas, {total.b} aperturas del editor y {total.d} descargas.</p>
      <figure className="mt-4 rounded border border-line bg-surface p-4">
        <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={`Visitas por día durante los últimos ${days.length} días`} className="w-full">
          {days.map((d, i) => {
            const h = (d.visits / max) * H;
            return <rect key={d.day} x={PAD + i * bw + 1} y={H - h} width={Math.max(1, bw - 2)} height={h} fill="#9B1B30" rx="1"><title>{`${fmt(d.day)}: ${d.visits} visitas`}</title></rect>;
          })}
          <line x1={PAD} x2={W - PAD} y1={H} y2={H} stroke="#D5DAE3" />
          <text x={PAD} y={H + 16} fontSize="11" fill="#566074">{fmt(days[0].day)}</text>
          <text x={W - PAD} y={H + 16} fontSize="11" fill="#566074" textAnchor="end">{fmt(days[days.length - 1].day)}</text>
        </svg>
        <figcaption className="mt-2 text-xs text-muted">Cada barra es un día (hora de Lima). Máximo: {max} visitas.</figcaption>
      </figure>
      <div className="mt-6 overflow-x-auto rounded border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{['Día', 'Visitas', 'Abrieron el editor', 'Descargas'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day} className="border-b border-line last:border-0">
                <td className="px-4 py-2">{fmt(d.day)}</td>
                <td className="px-4 py-2 tabular-nums">{d.visits}</td>
                <td className="px-4 py-2 tabular-nums">{d.builderOpens}</td>
                <td className="px-4 py-2 tabular-nums">{d.downloads}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
