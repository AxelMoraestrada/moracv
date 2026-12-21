'use client';
import { ExperienceKind, LIMITS, TEMPLATES, detectCareerArea, expandBullet, templateKindOf } from '@moracv/shared';
import { ChipsInput, DateRangeField, Field, SectionCard, SmallButton } from '../components/fields';
import { newId } from '../state/useResumeDraft';
import { newRange, type SectionProps } from './common';

const KINDS: [ExperienceKind, string][] = [
  ['proyecto', 'Proyecto personal'],
  ['academico', 'Proyecto académico'],
  ['practica', 'Práctica preprofesional'],
  ['voluntariado', 'Voluntariado'],
  ['freelance', 'Trabajo freelance'],
  ['laboral', 'Experiencia laboral'],
];

export function ExperienceSection({ data, edit }: SectionProps) {
  const area = detectCareerArea(data.header.targetRole, data.header.academicStatus);
  const [minLen] = LIMITS.bulletTargetChars;
  const kind = templateKindOf(data);
  const con = kind === 'con-experiencia';
  const [bMin, bMax] = TEMPLATES[kind].bulletsPerEntry;
  return (
    <SectionCard title={con ? 'Experiencia profesional' : 'Experiencia, prácticas y proyectos'} summary={`${data.experience.length} ${con ? 'cargo(s)' : 'registro(s)'}`}>
      {data.experience.map((e, i) => (
        <div key={e.id} className="space-y-4 rounded border border-line p-4">
          {!con && <div>
            <label htmlFor={`kind-${e.id}`} className="mb-1 block text-sm font-medium">Tipo</label>
            <select
              id={`kind-${e.id}`} value={e.kind}
              onChange={(ev) => edit((d) => { d.experience[i].kind = ev.target.value as ExperienceKind; })}
              className="w-full rounded border border-line bg-surface px-3 py-2 text-sm"
            >
              {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>}
          {con ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre de la empresa" value={e.organization} placeholder="Agencia Pixel"
                onChange={(v) => edit((d) => { d.experience[i].organization = v; })} />
              <Field label="Ciudad, País" value={e.location ?? ''} placeholder="Lima, Perú"
                onChange={(v) => edit((d) => { d.experience[i].location = v; })} />
            </div>
          ) : (
            <Field label="Organización, empresa o nombre del proyecto" value={e.organization} placeholder="Tienda Andina"
              onChange={(v) => edit((d) => { d.experience[i].organization = v; })} />
          )}
          <Field label={con ? 'Cargo' : 'Rol o cargo'} value={e.role} placeholder={con ? 'Analista de Marketing Digital' : 'Desarrollador Frontend'}
            onChange={(v) => edit((d) => { d.experience[i].role = v; })} />
          <DateRangeField value={e.range} onChange={(r) => edit((d) => { d.experience[i].range = r; })}
            {...(con ? { ongoingText: 'Actualidad', checkboxLabel: 'Trabajo aquí actualmente' } : {})} />
          <ChipsInput label={con ? 'Herramientas o tecnologías usadas (opcional)' : 'Tecnologías o herramientas usadas'} items={e.technologies ?? []} placeholder="React"
            hint="Ayudan a completar tus viñetas cortas. No se imprimen solas en el CV."
            onChange={(v) => edit((d) => { d.experience[i].technologies = v; })} />

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Viñetas</legend>
            <p className="text-xs text-muted">
              {con
                ? `Verbo de acción + responsabilidad + resultado cuantificable (%, S/, tiempo, personas o proyectos). Usa de ${bMin} a ${bMax} viñetas por cargo, de la más importante a la menos. “Expandir” completa el texto pero nunca inventa cifras: los números los pones tú.`
                : 'Verbo en pasado + qué hiciste + resultado. Si escribes poco, usa “Expandir” para completarla y luego revísala.'}
            </p>
            {e.bullets.map((b, j) => {
              const len = b.text.trim().length;
              return (
                <div key={b.id} className="rounded border border-line bg-paper/50 p-3">
                  <label htmlFor={`b-${b.id}`} className="sr-only">Viñeta {j + 1}</label>
                  <textarea
                    id={`b-${b.id}`} rows={3} value={b.text} placeholder={con ? 'Lideré … logrando … (resultado con número)' : 'Desarrollé … utilizando … para …'}
                    onChange={(ev) => edit((d) => { const x = d.experience[i].bullets[j]; x.text = ev.target.value; x.source = 'user'; })}
                    className="w-full resize-y rounded border border-line bg-surface px-3 py-2 text-sm leading-relaxed"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <SmallButton
                      disabled={!len}
                      onClick={() => edit((d) => {
                        const x = d.experience[i].bullets[j];
                        const r = expandBullet(x.text, { area, technologies: d.experience[i].technologies, seed: x.id });
                        if (r.text) { x.text = r.text; x.source = 'auto'; }
                      })}
                    >Expandir</SmallButton>
                    <SmallButton tone="danger" onClick={() => edit((d) => { d.experience[i].bullets.splice(j, 1); })}>Quitar</SmallButton>
                    <span className="ml-auto text-xs text-muted">{len} caracteres{len > 0 && len < minLen ? ' (corta)' : ''}</span>
                  </div>
                  {con && len > 0 && !/\d/.test(b.text) && <p className="mt-2 text-xs text-muted">Tip: agrega un resultado con número (%, S/, tiempo o personas) si lo conoces.</p>}
                  {b.source === 'auto' && <p className="mt-2 text-xs text-crimson">Texto generado automáticamente: revísalo y ajústalo a lo que realmente hiciste.</p>}
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2">
              <SmallButton onClick={() => edit((d) => { d.experience[i].bullets.push({ id: newId(), text: '', source: 'user' }); })}>+ Agregar viñeta</SmallButton>
              <SmallButton
                disabled={!e.bullets.some((b) => b.text.trim().length > 0 && b.text.trim().length < LIMITS.bulletMinCharsBeforeExpansion)}
                onClick={() => edit((d) => {
                  for (const x of d.experience[i].bullets) {
                    if (x.text.trim().length > 0 && x.text.trim().length < LIMITS.bulletMinCharsBeforeExpansion) {
                      const r = expandBullet(x.text, { area, technologies: d.experience[i].technologies, seed: x.id });
                      if (r.text) { x.text = r.text; x.source = 'auto'; }
                    }
                  }
                })}
              >Expandir las viñetas cortas</SmallButton>
            </div>
          </fieldset>

          {!con && <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Repositorio (GitHub)" value={e.repoUrl ?? ''} placeholder="github.com/usuario/proyecto"
              onChange={(v) => edit((d) => { d.experience[i].repoUrl = v; })} />
            <Field label="Demo en línea (opcional)" value={e.demoUrl ?? ''} placeholder="mi-proyecto.vercel.app"
              onChange={(v) => edit((d) => { d.experience[i].demoUrl = v; })} />
          </div>}
          <SmallButton tone="danger" onClick={() => edit((d) => { d.experience.splice(i, 1); })}>{con ? 'Quitar este cargo' : 'Quitar esta experiencia'}</SmallButton>
        </div>
      ))}
      <SmallButton
        onClick={() => edit((d) => {
          d.experience.push({
            id: newId(), kind: con ? 'laboral' : 'proyecto', organization: '', role: '', range: newRange(),
            bullets: Array.from({ length: bMin }, () => ({ id: newId(), text: '', source: 'user' as const })),
            technologies: [],
          });
        })}
      >{con ? '+ Agregar cargo' : '+ Agregar experiencia'}</SmallButton>
    </SectionCard>
  );
}
