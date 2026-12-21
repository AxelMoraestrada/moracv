'use client';
import { Field, MonthYear, SectionCard, SmallButton } from '../components/fields';
import { newId } from '../state/useResumeDraft';
import { templateKindOf } from '@moracv/shared';
import { today, type SectionProps } from './common';

export function TrainingSection({ data, edit }: SectionProps) {
  const con = templateKindOf(data) === 'con-experiencia';
  return (
    <SectionCard title={con ? 'Formación complementaria y certificaciones' : 'Formación complementaria'} summary={`${data.training.length} ${con ? 'registro(s)' : 'curso(s)'}`}>
      {data.training.map((t, i) => (
        <div key={t.id} className="space-y-4 rounded border border-line p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Institución" value={t.institution} placeholder="Coursera"
              onChange={(v) => edit((d) => { d.training[i].institution = v; })} />
            <Field label="Curso, diplomado o certificación" value={t.name} placeholder="React: de cero a experto"
              onChange={(v) => edit((d) => { d.training[i].name = v; })} />
          </div>
          <MonthYear label="Fecha" value={t.date} onChange={(v) => edit((d) => { d.training[i].date = v; })} />
          <SmallButton tone="danger" onClick={() => edit((d) => { d.training.splice(i, 1); })}>Quitar</SmallButton>
        </div>
      ))}
      <SmallButton onClick={() => edit((d) => { d.training.push({ id: newId(), institution: '', name: '', date: today() }); })}>
        {con ? '+ Agregar certificación o curso' : '+ Agregar curso'}
      </SmallButton>
    </SectionCard>
  );
}
