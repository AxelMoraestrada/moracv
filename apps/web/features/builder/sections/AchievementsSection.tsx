'use client';
import { SectionCard, TextArea } from '../components/fields';
import { templateKindOf } from '@moracv/shared';
import { lines, type SectionProps } from './common';

export function AchievementsSection({ data, edit }: SectionProps) {
  const con = templateKindOf(data) === 'con-experiencia';
  const count = data.achievements.filter((a) => a.trim()).length;
  return (
    <SectionCard title={con ? 'Logros destacados' : 'Logros y reconocimientos'} summary={count ? `${count} logro(s)` : 'Opcional'}>
      <TextArea
        label="Logros (uno por línea)" rows={4} value={data.achievements.join('\n')}
        placeholder={'Primer puesto en el hackathon de la universidad\nBeca de excelencia 2025'}
        hint="Si lo dejas vacío, esta sección no aparece en tu CV."
        onChange={(v) => edit((d) => { d.achievements = lines(v); })}
      />
    </SectionCard>
  );
}
