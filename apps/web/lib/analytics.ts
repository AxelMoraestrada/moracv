import { hasRepository, ResumeData, TemplateKind } from '@moracv/shared';

/**
 * Estadísticas ANÓNIMAS de uso. Solo se envía: tipo de evento, plantilla, formato, puesto objetivo,
 * palabras clave (conocimientos y habilidades), puntaje ATS y si hay repositorio.
 * NUNCA se envía el nombre, correo, teléfono, enlaces ni el contenido del CV.
 * Se respeta "No rastrear" del navegador, y cada visita o apertura se cuenta una vez por sesión.
 */
const API = process.env.NEXT_PUBLIC_API_URL ?? '';

const doNotTrack = () =>
  typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || (window as unknown as { doNotTrack?: string }).doNotTrack === '1');

function send(body: Record<string, unknown>) {
  if (!API || doNotTrack()) return;
  void fetch(`${API}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => undefined);
}

function oncePerSession(key: string): boolean {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
  } catch { /* sin sessionStorage: se cuenta */ }
  return true;
}

export const trackVisit = () => { if (oncePerSession('moracv:visit')) send({ type: 'visit' }); };
export const trackBuilder = (template: TemplateKind) => { if (oncePerSession(`moracv:builder:${template}`)) send({ type: 'builder', template }); };

export function trackDownload(d: ResumeData, format: 'docx' | 'pdf', template: TemplateKind, score: number) {
  send({
    type: 'download', format, template, score,
    role: d.header.targetRole,
    techs: d.competencies.technicalKnowledge,
    softs: d.competencies.softSkills,
    hasRepo: hasRepository(d),
  });
}
