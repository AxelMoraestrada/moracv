'use client';
import { ChipsInput, DateRangeField, Field, SectionCard, SmallButton, TextArea } from '../components/fields';
import { newId } from '../state/useResumeDraft';
import { templateKindOf } from '@moracv/shared';
import { lines, newRange, type SectionProps } from './common';

export function EducationSection({ data, edit }: SectionProps) {
  const con = templateKindOf(data) === 'con-experiencia';
  return (
    <SectionCard title="Educación" summary={`${data.education.length} registro(s)`}>
      {data.education.map((e, i) => (
        <div key={e.id} className="space-y-4 rounded border border-line p-4">
          <Field label="Carrera o grado académico" value={e.degree} placeholder="Ingeniería de Sistemas Computacionales"
            onChange={(v) => edit((d) => { d.education[i].degree = v; })} />
          <Field label="Universidad o instituto" value={e.institution} placeholder="Universidad Privada del Norte"
            onChange={(v) => edit((d) => { d.education[i].institution = v; })} />
          <DateRangeField value={e.range} onChange={(r) => edit((d) => { d.education[i].range = r; })} checkboxLabel="Aún estudio" />
          <TextArea
            label={con ? 'Mención, tesis o distinción (opcional, una por línea)' : 'Logros académicos (uno por línea)'} rows={3} value={e.highlights.join('\n')}
            placeholder={con ? 'Tesis destacada en marketing digital' : 'Quinto superior\nBeca de excelencia académica'}
            hint={con ? 'Solo si es relevante para el puesto.' : 'Incluye solo datos favorables: promedio, mención, becas, orden de mérito.'}
            onChange={(v) => edit((d) => { d.education[i].highlights = lines(v); })}
          />
          {!con && <ChipsInput label="Cursos destacados" items={e.featuredCourses} placeholder="Programación Web"
            onChange={(v) => edit((d) => { d.education[i].featuredCourses = v; })} />}
          <SmallButton tone="danger" onClick={() => edit((d) => { d.education.splice(i, 1); })}>Quitar esta formación</SmallButton>
        </div>
      ))}
      <SmallButton onClick={() => edit((d) => { d.education.push({ id: newId(), degree: '', institution: '', range: newRange(), highlights: [], featuredCourses: [] }); })}>
        + Agregar educación
      </SmallButton>
    </SectionCard>
  );
}
