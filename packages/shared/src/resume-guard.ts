import { ResumeData, SCHEMA_VERSION } from './resume.model';
import { TEMPLATE_IDS } from './templates';

/**
 * Comprobación de forma de un ResumeData que llega de fuera (archivo JSON del usuario o cuerpo de una petición).
 * No confía en nada: se usa en el navegador (cargar JSON) y en el servidor (guardar CV).
 */
export function isResumeData(x: unknown): x is ResumeData {
  const r = x as ResumeData;
  const obj = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  const strs = (v: unknown) => Array.isArray(v) && v.every((s) => typeof s === 'string');
  return (
    obj(r) && obj(r.meta) && obj(r.header) && obj(r.competencies) &&
    (Object.values(TEMPLATE_IDS) as string[]).includes(r.meta.templateId) && r.meta.schemaVersion === SCHEMA_VERSION &&
    typeof r.summary === 'string' &&
    Object.values(r.header).every((v) => v === undefined || typeof v === 'string') &&
    ['fullName', 'targetRole', 'academicStatus', 'city', 'country', 'email', 'phone'].every((k) => typeof (r.header as unknown as Record<string, unknown>)[k] === 'string') &&
    Array.isArray(r.education) && r.education.every((e) => obj(e) && obj(e.range) && obj(e.range.start) && typeof e.degree === 'string' && typeof e.institution === 'string' && strs(e.highlights) && strs(e.featuredCourses)) &&
    Array.isArray(r.training) && r.training.every((t) => obj(t) && obj(t.date) && typeof t.name === 'string' && typeof t.institution === 'string') &&
    Array.isArray(r.experience) && r.experience.every((e) => obj(e) && obj(e.range) && obj(e.range.start) && typeof e.organization === 'string' && typeof e.role === 'string' && Array.isArray(e.bullets) && e.bullets.every((b) => obj(b) && typeof b.text === 'string')) &&
    strs(r.achievements) &&
    Array.isArray(r.competencies.languages) && r.competencies.languages.every((l) => obj(l) && typeof l.name === 'string' && typeof l.level === 'string') &&
    strs(r.competencies.software) && strs(r.competencies.technicalKnowledge) && strs(r.competencies.softSkills)
  );
}
