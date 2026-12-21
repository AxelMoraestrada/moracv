'use client';
import { SectionCard, Field } from '../components/fields';
import { templateKindOf } from '@moracv/shared';
import type { SectionProps } from './common';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s-]{7,16}$/;

export function HeaderSection({ data, edit }: SectionProps) {
  const h = data.header;
  const con = templateKindOf(data) === 'con-experiencia';
  const set = (k: keyof typeof h) => (v: string) => edit((d) => { d.header[k] = v; });
  return (
    <SectionCard title="Datos personales y contacto" summary={h.fullName || 'Nombre, puesto, contacto y enlaces'} defaultOpen>
      <Field label="Nombre completo" value={h.fullName} onChange={set('fullName')} placeholder="Nombre Apellido Apellido" autoComplete="name" />
      <Field label={con ? 'Título profesional u objetivo' : 'Puesto al que postulas'} value={h.targetRole} onChange={set('targetRole')}
        placeholder={con ? 'Analista de Marketing Digital' : 'Practicante de Desarrollo Frontend'}
        hint="Usa el nombre exacto del puesto de la oferta: ayuda a los filtros ATS." />
      {con ? (
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <Field label="Años de experiencia" value={h.experienceYears ?? ''} onChange={set('experienceYears')} placeholder="5"
            hint='Un número ("5") o un texto ("8 meses").' />
          <Field label="Área o industria" value={h.experienceArea ?? ''} onChange={set('experienceArea')} placeholder="marketing digital"
            hint='Se muestra como "5 años de experiencia en marketing digital".' />
        </div>
      ) : (
        <Field label="Carrera o formación" value={h.academicStatus} onChange={set('academicStatus')} placeholder="Estudiante de Ingeniería de Sistemas (VIII ciclo)" />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ciudad" value={h.city} onChange={set('city')} placeholder="Lima" />
        <Field label="País" value={h.country} onChange={set('country')} placeholder="Perú" />
        <Field label="Correo" type="email" value={h.email} onChange={set('email')} placeholder="correo@gmail.com" autoComplete="email"
          error={h.email && !EMAIL.test(h.email.trim()) ? 'Revisa el formato del correo.' : undefined} />
        <Field label="Teléfono" type="tel" value={h.phone} onChange={set('phone')} placeholder="+51 999 999 999" autoComplete="tel"
          error={h.phone && !PHONE.test(h.phone.trim()) ? 'Usa solo números, espacios y +.' : undefined} />
      </div>
      <Field label="LinkedIn (opcional)" value={h.linkedin ?? ''} onChange={set('linkedin')} placeholder="linkedin.com/in/tu-usuario" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={con ? 'GitHub (opcional)' : 'GitHub (repositorios)'} value={h.github ?? ''} onChange={set('github')} placeholder="github.com/tu-usuario" />
        <Field label="Portafolio (opcional)" value={h.portfolio ?? ''} onChange={set('portfolio')} placeholder="tuportafolio.com" />
      </div>
    </SectionCard>
  );
}
