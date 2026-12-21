'use client';
import { useState } from 'react';
import { LIMITS } from '@moracv/shared';
import { ChipsInput, SectionCard, SmallButton } from '../components/fields';
import type { SectionProps } from './common';

const LEVELS = ['nativo', 'básico (A1–A2)', 'intermedio (B1–B2)', 'avanzado (C1–C2)'];

export function CompetenciesSection({ data, edit }: SectionProps) {
  const c = data.competencies;
  const [name, setName] = useState('');
  const [level, setLevel] = useState(LEVELS[2]);
  const addLang = () => {
    if (!name.trim()) return;
    edit((d) => { d.competencies.languages.push({ name: name.trim(), level }); });
    setName('');
  };

  return (
    <SectionCard title="Competencias" summary="Idiomas, herramientas y habilidades">
      <div>
        <p className="mb-1 text-sm font-medium">Idiomas</p>
        {c.languages.length > 0 && (
          <ul className="mb-2 space-y-1">
            {c.languages.map((l, i) => (
              <li key={`${l.name}-${i}`} className="flex items-center justify-between rounded border border-line px-3 py-1.5 text-sm">
                {l.name} – {l.level}
                <button type="button" aria-label={`Quitar ${l.name}`} onClick={() => edit((d) => { d.competencies.languages.splice(i, 1); })} className="text-muted hover:text-ink">×</button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Idioma" value={name} placeholder="Inglés" onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLang(); } }}
            className="min-w-0 flex-1 rounded border border-line bg-surface px-3 py-2 text-sm"
          />
          <select aria-label="Nivel" value={level} onChange={(e) => setLevel(e.target.value)} className="rounded border border-line bg-surface px-3 py-2 text-sm">
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <SmallButton onClick={addLang} disabled={!name.trim()}>Agregar</SmallButton>
        </div>
      </div>
      <ChipsInput label="Software y herramientas" items={c.software} placeholder="VS Code, Figma, Excel"
        onChange={(v) => edit((d) => { d.competencies.software = v; })} />
      <ChipsInput label="Conocimientos técnicos" items={c.technicalKnowledge} max={LIMITS.technicalKnowledge} placeholder="React"
        hint="Máximo 6. Elige los que pide la oferta."
        onChange={(v) => edit((d) => { d.competencies.technicalKnowledge = v; })} />
      <ChipsInput label="Habilidades blandas" items={c.softSkills} max={LIMITS.softSkills} placeholder="Trabajo en equipo"
        hint="Máximo 6."
        onChange={(v) => edit((d) => { d.competencies.softSkills = v; })} />
    </SectionCard>
  );
}
