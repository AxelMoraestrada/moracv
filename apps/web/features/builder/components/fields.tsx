'use client';

import { useId, useState } from 'react';
import { DateRange, DateText, EndDate, MONTHS_ES, MonthEs } from '@moracv/shared';

const input =
  'w-full rounded border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-crimson';

export function Field({
  label, value, onChange, placeholder, type = 'text', hint, error, autoComplete,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  type?: string; hint?: string; error?: string; autoComplete?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input
        id={id} type={type} value={value} placeholder={placeholder} autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error} aria-describedby={error || hint ? `${id}-d` : undefined}
        className={input}
      />
      {(error || hint) && <p id={`${id}-d`} className={`mt-1 text-xs ${error ? 'text-crimson' : 'text-muted'}`}>{error ?? hint}</p>}
    </div>
  );
}

export function TextArea({
  label, value, onChange, placeholder, rows = 4, hint, footer,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  rows?: number; hint?: string; footer?: React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <textarea
        id={id} rows={rows} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? `${id}-d` : undefined}
        className={`${input} resize-y leading-relaxed`}
      />
      {hint && <p id={`${id}-d`} className="mt-1 text-xs text-muted">{hint}</p>}
      {footer}
    </div>
  );
}

const YEARS = (() => {
  const max = new Date().getFullYear() + 2;
  return Array.from({ length: max - 1990 + 1 }, (_, i) => max - i);
})();

export function MonthYear({ label, value, onChange }: { label: string; value: DateText; onChange: (v: DateText) => void }) {
  const id = useId();
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        <select
          aria-label={`${label}: mes`} value={value.month} className={`${input} capitalize`}
          onChange={(e) => onChange({ ...value, month: e.target.value as MonthEs })}
        >
          {MONTHS_ES.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select
          id={id} aria-label={`${label}: año`} value={value.year} className={input}
          onChange={(e) => onChange({ ...value, year: Number(e.target.value) })}
        >
          {!YEARS.includes(value.year) && <option value={value.year}>{value.year || 'Año…'}</option>}
          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </fieldset>
  );
}

export function DateRangeField({
  value, onChange, ongoingText = 'en curso', checkboxLabel = 'En curso',
}: { value: DateRange; onChange: (v: DateRange) => void; ongoingText?: string; checkboxLabel?: string }) {
  const ongoing = value.end === 'en_curso';
  const toggleId = useId();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <MonthYear label="Inicio" value={value.start} onChange={(start) => onChange({ ...value, start })} />
      <div>
        {ongoing ? (
          <div>
            <p className="mb-1 text-sm font-medium">Fin</p>
            <p className="rounded border border-dashed border-line px-3 py-2 text-sm text-muted">{ongoingText}</p>
          </div>
        ) : (
          <MonthYear label="Fin" value={value.end as DateText} onChange={(end) => onChange({ ...value, end })} />
        )}
        <label htmlFor={toggleId} className="mt-2 flex items-center gap-2 text-sm">
          <input
            id={toggleId} type="checkbox" checked={ongoing} className="h-4 w-4 accent-crimson"
            onChange={(e) => {
              const end: EndDate = e.target.checked ? 'en_curso' : { ...value.start };
              onChange({ ...value, end });
            }}
          />
          {checkboxLabel}
        </label>
      </div>
    </div>
  );
}

/** Lista de etiquetas con límite (máx. 6 en conocimientos técnicos y habilidades blandas). */
export function ChipsInput({
  label, items, onChange, max, placeholder, hint,
}: {
  label: string; items: string[]; onChange: (v: string[]) => void; max?: number; placeholder?: string; hint?: string;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const full = max !== undefined && items.length >= max;

  const add = () => {
    const parts = text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...items];
    for (const p of parts) {
      if (max !== undefined && next.length >= max) break;
      if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    onChange(next);
    setText('');
  };

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {max !== undefined && <span className={`text-xs ${full ? 'font-semibold text-crimson' : 'text-muted'}`}>{items.length} de {max}</span>}
      </div>
      {items.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {items.map((it) => (
            <li key={it} className="flex items-center gap-1 rounded-full border border-line bg-paper py-0.5 pl-3 pr-1 text-sm">
              {it}
              <button
                type="button" aria-label={`Quitar ${it}`} onClick={() => onChange(items.filter((x) => x !== it))}
                className="flex h-5 w-5 items-center justify-center rounded-full text-muted hover:bg-line hover:text-ink"
              >×</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id} value={text} disabled={full} placeholder={full ? `Máximo ${max} alcanzado` : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }}
          className={`${input} disabled:bg-paper`}
        />
        <button type="button" onClick={add} disabled={full || !text.trim()} className="rounded border border-line bg-surface px-3 text-sm font-medium hover:bg-paper disabled:opacity-40">
          Agregar
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">{hint ?? 'Escribe y presiona Enter. Puedes separar varios con comas.'}</p>
    </div>
  );
}

/** Tarjeta plegable (acordeón nativo), como en el editor de referencia. */
export function SectionCard({
  title, summary, defaultOpen = false, children,
}: { title: string; summary?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className="group rounded-lg border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-serif text-lg font-semibold">{title}</span>
          {summary && <span className="block text-xs text-muted">{summary}</span>}
        </span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-4 border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}

export function SmallButton({
  children, onClick, tone = 'default', disabled, type = 'button',
}: { children: React.ReactNode; onClick?: () => void; tone?: 'default' | 'danger' | 'primary'; disabled?: boolean; type?: 'button' }) {
  const tones = {
    default: 'border-line bg-surface hover:bg-paper',
    danger: 'border-line bg-surface text-crimson hover:bg-paper',
    primary: 'border-crimson bg-crimson text-white hover:bg-crimson-dark',
  } as const;
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`rounded border px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${tones[tone]}`}>
      {children}
    </button>
  );
}
