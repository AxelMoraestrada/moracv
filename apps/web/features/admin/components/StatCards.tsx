export interface Stats {
  visits: number; builderOpens: number; builderOpensSin: number; builderOpensCon: number;
  downloadsDocx: number; downloadsPdf: number; downloadsTotal: number; downloadsSin: number; downloadsCon: number;
  avgAtsScore: number; repoRatePct: number; generatedAt: string;
  topRoles: Rank[]; topTech: Rank[]; topSoft: Rank[];
}
export interface Rank { display: string; uses: number }

const nf = new Intl.NumberFormat('es-PE');

export function StatCards({ s }: { s: Stats }) {
  const cards: [string, string, string?][] = [
    ['Visitas a la web', nf.format(s.visits), 'Sesiones que abrieron la página de inicio'],
    ['Abrieron el editor', nf.format(s.builderOpens), `${nf.format(s.builderOpensSin)} sin experiencia · ${nf.format(s.builderOpensCon)} con experiencia`],
    ['Descargas (CVs generados)', nf.format(s.downloadsTotal), `${nf.format(s.downloadsSin)} sin experiencia · ${nf.format(s.downloadsCon)} con experiencia`],
    ['Descargas .docx', nf.format(s.downloadsDocx)],
    ['Descargas .pdf', nf.format(s.downloadsPdf)],
    ['Puntaje ATS promedio', `${s.avgAtsScore} / 100`, 'Promedio de los CVs descargados'],
    ['CVs con repositorio', `${s.repoRatePct}%`, 'De los CVs descargados'],
  ];
  return (
    <dl className="grid gap-px overflow-hidden rounded border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
      {cards.map(([label, value, note]) => (
        <div key={label} className="bg-surface p-5">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-1 font-serif text-3xl font-semibold tabular-nums">{value}</dd>
          {note && <p className="mt-1 text-xs text-muted">{note}</p>}
        </div>
      ))}
    </dl>
  );
}

export function Ranking({ title, rows }: { title: string; rows: Rank[] }) {
  const max = Math.max(1, ...rows.map((r) => r.uses));
  return (
    <section>
      <h2 className="font-serif text-xl font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-2 text-sm text-muted">Sin datos todavía.</p> : (
        <ol className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.display} className="text-sm">
              <div className="flex justify-between gap-3"><span>{r.display}</span><span className="tabular-nums text-muted">{nf.format(r.uses)}</span></div>
              <div className="mt-1 h-1.5 rounded bg-line" aria-hidden><div className="h-1.5 rounded bg-crimson" style={{ width: `${(r.uses / max) * 100}%` }} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
