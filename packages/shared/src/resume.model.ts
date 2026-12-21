/**
 * ResumeData: modelo mapeado 1:1 a los campos de la plantilla Harvard.
 * Se guarda tal cual en la columna JSONB `resumes.data` y en localStorage.
 */

import { TEMPLATE_IDS, TemplateId, TemplateKind, TEMPLATES } from './templates';

/** Id de la plantilla "sin experiencia" (el original). Se conserva por compatibilidad. */
export const TEMPLATE_ID = TEMPLATE_IDS['sin-experiencia'];
export const SCHEMA_VERSION = 1 as const;

export const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;
export type MonthEs = (typeof MONTHS_ES)[number];

/** Fecha SIEMPRE en texto: "marzo 2025" (regla ATS de la plantilla). */
export interface DateText {
  month: MonthEs;
  year: number;
}
export type EndDate = DateText | 'en_curso';
export interface DateRange {
  start: DateText;
  end: EndDate;
}

export const LIMITS = {
  technicalKnowledge: 6, // "(máximo 6)" en la plantilla
  softSkills: 6, // "(máximo 6)" en la plantilla
  bulletMinCharsBeforeExpansion: 90,
  summaryMinCharsBeforeExpansion: 90,
  bulletTargetChars: [140, 300] as const, // 2 a 3 líneas
  summaryTargetChars: [260, 520] as const, // 3 a 4 líneas
  bulletsPerEntry: [2, 4] as const,
  aiCallsPerDay: 3,
} as const;

/** [NOMBRE] / [Puesto] · [Carrera] / [Ciudad, País] · [correo] · [teléfono] · [linkedin] */
export interface ResumeHeader {
  fullName: string;
  targetRole: string; // [Puesto al que postulas]
  academicStatus: string; // [Carrera / Formación en curso o egresado]
  city: string;
  country: string;
  email: string;
  phone: string;
  /** Solo plantilla "con experiencia": "5" (o "8 meses") y el área o industria. */
  experienceYears?: string;
  experienceArea?: string;
  linkedin?: string;
  github?: string; // NUEVO: enlace de repositorio en el encabezado
  portfolio?: string; // NUEVO: portafolio en el encabezado
}

/** EDUCACIÓN */
export interface EducationEntry {
  id: string;
  degree: string; // [Nombre de la carrera / grado académico]
  institution: string; // [Universidad o Instituto]
  range: DateRange; // [mes año] – [mes año / "en curso"]
  highlights: string[]; // promedio, mención, becas, quinto superior (viñetas)
  featuredCourses: string[]; // "Cursos destacados: A | B | C"
}

/** FORMACIÓN COMPLEMENTARIA */
export interface TrainingEntry {
  id: string;
  institution: string;
  name: string; // curso, diplomado o certificación
  date: DateText;
}

export type ExperienceKind =
  | 'practica'
  | 'voluntariado'
  | 'proyecto'
  | 'freelance'
  | 'academico'
  | 'laboral';

/** Origen de cada viñeta: permite mostrar "revisa este texto" en la UI. */
export type BulletSource = 'user' | 'auto' | 'ai';
export interface ResumeBullet {
  id: string;
  text: string; // texto final aceptado por el usuario
  source: BulletSource;
}

/** EXPERIENCIA (PRÁCTICAS, VOLUNTARIADO O PROYECTOS) */
export interface ExperienceEntry {
  id: string;
  kind: ExperienceKind;
  organization: string; // [Organización, empresa o nombre del proyecto]
  role: string; // [Rol o cargo]
  range: DateRange;
  bullets: ResumeBullet[]; // [Verbo pasado] + [tarea] + [resultado]
  technologies?: string[]; // contexto para el motor de expansión (no se imprime solo)
  /** Ciudad, País de la empresa (plantilla "con experiencia"). */
  location?: string;
  repoUrl?: string; // NUEVO: repositorio del proyecto -> se exporta como viñeta "Repositorio: ..."
  demoUrl?: string; // NUEVO: demo/despliegue -> viñeta "Demo: ..."
}

export interface LanguageSkill {
  name: string;
  level: string; // "Inglés – intermedio (B1)"
}

/** COMPETENCIAS */
export interface Competencies {
  languages: LanguageSkill[];
  software: string[]; // Software y herramientas
  technicalKnowledge: string[]; // máx. 6
  softSkills: string[]; // máx. 6
}

export type CareerArea =
  | 'software'
  | 'data'
  | 'pmo'
  | 'analysis'
  | 'marketing'
  | 'rrhh'
  | 'admin'
  | 'general';

export interface ResumeData {
  meta: {
    templateId: TemplateId;
    schemaVersion: typeof SCHEMA_VERSION;
    locale: 'es-PE';
    careerArea: CareerArea; // detectado del puesto objetivo; editable
    updatedAt: string; // ISO
  };
  header: ResumeHeader;
  summary: string; // RESUMEN PROFESIONAL (un párrafo de 3-4 líneas)
  education: EducationEntry[];
  training: TrainingEntry[];
  experience: ExperienceEntry[];
  competencies: Competencies;
  achievements: string[]; // LOGROS Y RECONOCIMIENTOS: si queda vacío, la sección NO se exporta
}

/** Borrador del wizard guardado en localStorage (local-first). */
export interface WizardDraft {
  step: number;
  data: ResumeData;
  savedAt: string;
}

export const emptyResume = (kind: TemplateKind = 'sin-experiencia'): ResumeData => ({
  meta: {
    templateId: TEMPLATES[kind].id,
    schemaVersion: SCHEMA_VERSION,
    locale: 'es-PE',
    careerArea: 'general',
    updatedAt: new Date().toISOString(),
  },
  header: {
    fullName: '', targetRole: '', academicStatus: '',
    city: '', country: 'Perú', email: '', phone: '',
  },
  summary: '',
  education: [],
  training: [],
  experience: [],
  competencies: { languages: [], software: [], technicalKnowledge: [], softSkills: [] },
  achievements: [],
});

/* ---------- Helpers de formato (compartidos por DOCX y PDF) ---------- */

/** año 0 = fecha desconocida (CV importado sin fecha): el validador ATS la marca como inválida. */
export const formatDate = (d: DateText): string => (d.year ? `${d.month} ${d.year}` : 'fecha por completar');

export const formatRange = (r: DateRange, ongoing = 'en curso'): string =>
  `${formatDate(r.start)} – ${r.end === 'en_curso' ? ongoing : formatDate(r.end)}`;

/** Quita protocolo y "www." como en la plantilla: "linkedin.com/in/usuario". */
export const displayUrl = (u: string): string =>
  u.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');

/** La sección de logros solo se emite si hay al menos un elemento real. */
export const shouldRenderAchievements = (d: ResumeData): boolean =>
  d.achievements.some((a) => a.trim().length > 0);

/** Hay repositorio si existe en el encabezado o en algún proyecto. */
export const hasRepository = (d: ResumeData): boolean =>
  Boolean(d.header.github?.trim() || d.header.portfolio?.trim()) ||
  d.experience.some((e) => Boolean(e.repoUrl?.trim()));
