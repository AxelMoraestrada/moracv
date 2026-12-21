'use client';
import { LIMITS, expandSummary, templateKindOf } from '@moracv/shared';
import { SectionCard, SmallButton, TextArea } from '../components/fields';
import type { SectionProps } from './common';

export function SummarySection({ data, edit }: SectionProps) {
  const con = templateKindOf(data) === 'con-experiencia';
  const len = data.summary.trim().length;
  const [min, max] = LIMITS.summaryTargetChars;
  const status = len === 0 ? '' : len < min ? 'Un poco corto: apunta a 3 o 4 líneas.' : len > max ? 'Muy largo: más de 4 líneas.' : 'Buen largo (3 a 4 líneas).';

  return (
    <SectionCard title="Resumen profesional" summary={len ? `${len} caracteres` : 'Un párrafo de 3 a 4 líneas'}>
      <TextArea
        label="Resumen" rows={6} value={data.summary} onChange={(v) => edit((d) => { d.summary = v; })}
        placeholder={con ? 'Analista de … con 5 años de experiencia en … Lideré … logrando … Busco …' : 'Estudiante de … con experiencia en proyectos de … Conocimientos en … Busco …'}
        hint={con
          ? 'Fórmula: título profesional + años de experiencia + área + 2 o 3 logros cuantificables + 3 competencias clave + objetivo laboral. Los logros con números los agregas tú.'
          : 'Fórmula: formación + experiencia o proyectos + 3 conocimientos técnicos + 2 o 3 habilidades blandas + objetivo laboral.'}
        footer={len > 0 && <p className="mt-1 text-xs text-muted">{status}</p>}
      />
      <div className="flex flex-wrap items-center gap-3">
        <SmallButton
          tone="primary"
          onClick={() => edit((d) => { d.summary = expandSummary(d).text; })}
        >
          Completar con mis datos
        </SmallButton>
        <p className="text-xs text-muted">Arma el resumen con lo que ya escribiste en otras secciones. Revísalo y ajústalo.</p>
      </div>
    </SectionCard>
  );
}
