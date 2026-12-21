/**
 * PLANTILLAS HARVARD DE MoraCV.
 * Ambas comparten página, márgenes, Calibri y espaciados (template-tokens.ts); cambian el ORDEN y los
 * TÍTULOS de las secciones y el formato de cada bloque. Extraído de:
 *  - CV_Harvard_Sin_Experiencia.docx
 *  - CV_Harvard_Con_Experiencia.docx
 */
export type TemplateKind = 'sin-experiencia' | 'con-experiencia';
export type SectionKey = 'summary' | 'education' | 'training' | 'experience' | 'competencies' | 'achievements';

/** Identificadores guardados dentro del CV. El de "sin experiencia" conserva el valor original para no romper borradores existentes. */
export const TEMPLATE_IDS = {
  'sin-experiencia': 'harvard-ats-es-v1',
  'con-experiencia': 'harvard-ats-es-exp-v1',
} as const;
export type TemplateId = (typeof TEMPLATE_IDS)[TemplateKind];
export const TEMPLATE_KINDS = Object.keys(TEMPLATE_IDS) as TemplateKind[];

export interface TemplateConfig {
  kind: TemplateKind;
  id: TemplateId;
  label: string;
  tagline: string;
  /** Orden de las secciones, tal como aparece en la plantilla. */
  order: SectionKey[];
  titles: Record<SectionKey, string>;
  /** Cómo se escribe "hasta hoy" en las fechas de experiencia y de educación. */
  experienceOngoing: string;
  educationOngoing: string;
  /** Viñetas por cargo/proyecto (mínimo, máximo). */
  bulletsPerEntry: readonly [number, number];
  /** La plantilla pide resultados cuantificables en cada viñeta. */
  wantsMetrics: boolean;
}

export const TEMPLATES: Record<TemplateKind, TemplateConfig> = {
  'sin-experiencia': {
    kind: 'sin-experiencia',
    id: TEMPLATE_IDS['sin-experiencia'],
    label: 'CV Harvard sin experiencia',
    tagline: 'Para estudiantes y recién egresados: proyectos, prácticas, voluntariados y repositorios.',
    order: ['summary', 'education', 'training', 'experience', 'competencies', 'achievements'],
    titles: {
      summary: 'RESUMEN PROFESIONAL',
      education: 'EDUCACIÓN',
      training: 'FORMACIÓN COMPLEMENTARIA',
      experience: 'EXPERIENCIA (PRÁCTICAS, VOLUNTARIADO O PROYECTOS)',
      competencies: 'COMPETENCIAS',
      achievements: 'LOGROS Y RECONOCIMIENTOS',
    },
    experienceOngoing: 'en curso',
    educationOngoing: 'en curso',
    bulletsPerEntry: [2, 4],
    wantsMetrics: false,
  },
  'con-experiencia': {
    kind: 'con-experiencia',
    id: TEMPLATE_IDS['con-experiencia'],
    label: 'CV Harvard con experiencia',
    tagline: 'Para profesionales con experiencia laboral: cargos, logros cuantificables y certificaciones.',
    order: ['summary', 'experience', 'education', 'training', 'competencies', 'achievements'],
    titles: {
      summary: 'RESUMEN PROFESIONAL',
      experience: 'EXPERIENCIA PROFESIONAL',
      education: 'EDUCACIÓN',
      training: 'FORMACIÓN COMPLEMENTARIA Y CERTIFICACIONES',
      competencies: 'COMPETENCIAS',
      achievements: 'LOGROS DESTACADOS',
    },
    experienceOngoing: 'Actualidad',
    educationOngoing: 'en curso',
    bulletsPerEntry: [3, 5],
    wantsMetrics: true,
  },
};

/** Tipo de plantilla de un CV (los CVs antiguos sin marca de plantilla nueva son "sin experiencia"). */
export const templateKindOf = (d: { meta: { templateId: string } }): TemplateKind =>
  d.meta.templateId === TEMPLATE_IDS['con-experiencia'] ? 'con-experiencia' : 'sin-experiencia';

export const isTemplateKind = (v: unknown): v is TemplateKind => v === 'sin-experiencia' || v === 'con-experiencia';
