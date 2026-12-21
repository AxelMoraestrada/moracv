'use client';
import { useEffect, useState } from 'react';
import { ResumeData, SectionKey, TEMPLATES, TemplateKind, templateKindOf, validateAts } from '@moracv/shared';
import { HarvardSheet } from '@/shared-ui/HarvardSheet';
import { trackBuilder, trackDownload } from '@/lib/analytics';
import { storeDraft, useResumeDraft } from './state/useResumeDraft';
import { ImportCv } from './components/ImportCv';
import { TopBar } from './components/TopBar';
import { HeaderSection } from './sections/HeaderSection';
import { SummarySection } from './sections/SummarySection';
import { EducationSection } from './sections/EducationSection';
import { TrainingSection } from './sections/TrainingSection';
import { ExperienceSection } from './sections/ExperienceSection';
import { CompetenciesSection } from './sections/CompetenciesSection';
import { AchievementsSection } from './sections/AchievementsSection';

/** Editor en vivo: escribes a la izquierda y la hoja Harvard A4 de la derecha se completa al instante. */
export function BuilderApp({ kind = 'sin-experiencia' }: { kind?: TemplateKind }) {
  return <Builder kind={kind} />;
}

function Builder({ kind }: { kind: TemplateKind }) {
  const tpl = TEMPLATES[kind];
  const { data, edit, replace, clear, hydrated, savedAt, storageError, isValidFile } = useResumeDraft(kind);
  const [tab, setTab] = useState<'form' | 'preview'>('form');
  useEffect(() => { trackBuilder(kind); }, [kind]); // una apertura anónima por sesión
  const [busy, setBusy] = useState<'docx' | 'pdf' | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string; items?: string[]; sharedDevice?: boolean } | null>(null);

  /** Abre un CV de OTRA plantilla: lo guarda como borrador de esa plantilla y cambia a ella. */
  const switchTemplate = (d: ResumeData) => {
    storeDraft(d);
    window.location.assign(`/builder?tipo=${templateKindOf(d)}`);
  };

  const loadJson = (text: string): string | null => {
    try {
      const parsed = JSON.parse(text);
      if (!isValidFile(parsed)) return 'El archivo no es un CV de MoraCV válido.';
      if (templateKindOf(parsed) !== kind) { switchTemplate(parsed); return null; }
      replace(parsed);
      return null;
    } catch {
      return 'No se pudo leer el archivo JSON.';
    }
  };

  const download = async (format: 'docx' | 'pdf') => {
    // Compuerta ATS: no se exporta con errores obligatorios (campos faltantes, límites, fechas inválidas...).
    const report = validateAts(data);
    if (!report.canExport) {
      const items = [...new Set(report.issues.filter((i) => i.severity === 'error').map((i) => i.message))];
      setNotice({ kind: 'error', text: 'Antes de descargar, corrige estos puntos obligatorios:', items });
      return;
    }
    setBusy(format);
    setNotice(null);
    try {
      const name = format === 'docx'
        ? await (await import('./export/docx/downloadDocx')).downloadDocx(data)
        : await (await import('./export/pdf/downloadPdf')).downloadPdf(data);
      trackDownload(data, format, kind, report.score); // solo estadísticas anónimas: puesto, palabras clave y puntaje
      const recommendations = new Set(report.issues.filter((i) => i.severity === 'warning').map((i) => i.message)).size;
      setNotice({
        kind: 'ok',
        text: `Listo: se descargó ${name}. Verificación ATS: ${report.score}/100.`,
        items: recommendations ? [`Tienes ${recommendations} recomendación(es) por mejorar: ábrelas en “Revisión ATS”.`] : undefined,
        sharedDevice: true,
      });
    } catch {
      setNotice({ kind: 'error', text: 'No se pudo generar el archivo. Inténtalo de nuevo.' });
    } finally {
      setBusy(null);
    }
  };

  const sectionProps = { data, edit };
  // Las tarjetas del formulario siguen el MISMO orden que las secciones de la plantilla elegida.
  const sections: Record<SectionKey, React.ReactNode> = {
    summary: <SummarySection {...sectionProps} />,
    education: <EducationSection {...sectionProps} />,
    training: <TrainingSection {...sectionProps} />,
    experience: <ExperienceSection {...sectionProps} />,
    competencies: <CompetenciesSection {...sectionProps} />,
    achievements: <AchievementsSection {...sectionProps} />,
  };
  const tabBtn = (id: 'form' | 'preview', label: string) => (
    <button
      type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
      className={`flex-1 py-2 text-sm font-medium ${tab === id ? 'border-b-2 border-crimson text-ink' : 'text-muted'}`}
    >{label}</button>
  );

  return (
    <div className="flex h-full flex-col">
      <TopBar data={data} savedAt={savedAt} storageError={storageError} onLoad={loadJson} onClear={clear} onDownload={download} busy={busy} kind={kind} />
      {notice && (
        <div role={notice.kind === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-4 border-b px-4 py-2 text-sm ${notice.kind === 'error' ? 'border-crimson/30 bg-[#FBEFF1] text-crimson' : 'border-ok/30 bg-[#EEF6F1] text-ok'}`}>
          <div>
            <p className="font-medium">{notice.text}</p>
            {notice.items && <ul className="mt-1 list-disc pl-5">{notice.items.map((m) => <li key={m}>{m}</li>)}</ul>}
          </div>
          {notice.sharedDevice && (
            <button type="button" onClick={() => { clear(); setNotice({ kind: 'ok', text: 'Listo: borramos tus datos de este equipo.' }); }}
              className="shrink-0 rounded border border-ok/40 bg-surface px-3 py-1 text-xs font-medium text-ok hover:bg-paper">
              Estoy en un equipo compartido: borrar mis datos
            </button>
          )}
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso" className="text-lg leading-none">×</button>
        </div>
      )}

      <div role="tablist" aria-label="Vista" className="flex border-b border-line bg-surface lg:hidden">
        {tabBtn('form', 'Formulario')}
        {tabBtn('preview', 'Vista previa')}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        <section aria-label="Formulario" className={`min-h-0 overflow-y-auto bg-paper p-4 lg:border-r lg:border-line ${tab === 'form' ? 'block' : 'hidden lg:block'}`}>
          {!hydrated ? (
            <p className="p-4 text-sm text-muted">Cargando tu borrador…</p>
          ) : (
            <div className="mx-auto max-w-2xl space-y-3 pb-16">
              <ImportCv data={data} kind={kind} onImport={replace} />
              <HeaderSection {...sectionProps} />
              {tpl.order.map((key) => <div key={key}>{sections[key]}</div>)}
            </div>
          )}
        </section>

        <section aria-label="Vista previa en hoja A4" className={`min-h-0 overflow-y-auto bg-[#E4E8F0] p-4 sm:p-8 ${tab === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <div className="mx-auto max-w-[680px] shadow-[0_24px_48px_-24px_rgba(20,33,61,.5)]">
            <HarvardSheet data={data} placeholders pageGuides />
          </div>
          <p className="mt-4 text-center text-xs text-muted">Hoja A4. La línea gris marca dónde termina cada página.</p>
        </section>
      </div>
    </div>
  );
}
