/**
 * MOTOR DE AUTO-EXPANSIÓN DE TEXTO (100% en el navegador, costo S/ 0)
 *
 * Reglas de diseño:
 *  1. Determinista: mismo input => mismo output (semilla por hash). Evita "saltos" al re-renderizar.
 *  2. NUNCA inventa cifras, empresas, herramientas ni logros. Solo combina:
 *       - lo que escribió el usuario,
 *       - las tecnologías que declaró en esa entrada,
 *       - frases de contexto/impacto CUALITATIVAS propias del área.
 *  3. Todo texto generado queda marcado `source: 'auto'` para que la UI pida revisión.
 *  4. Fórmula de la plantilla: [Verbo en pasado] + [tarea] + [resultado o impacto].
 */
import { experienceLine, yearsText } from './cv-layout';
import { templateKindOf } from './templates';
import {
  CareerArea,
  LIMITS,
  ResumeBullet,
  ResumeData,
  ExperienceEntry,
} from './resume.model';

/* ------------------------------ utilidades ------------------------------ */

const hash = (s: string): number => {
  let h = 2166136261; // FNV-1a
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const pick = <T>(arr: readonly T[], seed: string, salt = ''): T =>
  arr[hash(seed + salt) % arr.length];

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/[.\s]+$/g, '').trim();
const upperFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const lowerFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

export const joinEs = (items: string[]): string => {
  const l = items.map((x) => x.trim()).filter(Boolean);
  if (l.length <= 1) return l[0] ?? '';
  return `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
};

/* ------------------------ detección de área profesional ------------------------ */

// Prefijos con \b inicial (sin \b final) para aceptar "desarrollo", "desarrollador", "frontend", etc.
const AREA_PATTERNS: ReadonlyArray<[CareerArea, RegExp]> = [
  ['pmo', /\b(?:pmo|scrum|agile|gesti[oó]n de proyectos|coordinaci[oó]n|project)/i],
  ['analysis', /\b(?:an[aá]lisis funcional|analista funcional|requerimientos|procesos|negocio)/i],
  ['data', /\b(?:data\b|datos|bi\b|anal[ií]tica|machine learning|ciencia de datos)/i],
  ['software', /\b(?:front|back|full\s?stack|desarroll|program|web|software|sistemas|qa\b|devops|ti\b)/i],
  ['marketing', /\b(?:marketing|ventas|comercial|community|contenido|publicidad)/i],
  ['rrhh', /\b(?:rr\.?\s?hh|recursos humanos|talento|selecci[oó]n)/i],
  ['admin', /\b(?:administraci[oó]n|contab|finanzas|log[ií]stica|asistente)/i],
];

export const detectCareerArea = (targetRole: string, academicStatus = ''): CareerArea => {
  const text = `${targetRole} ${academicStatus}`;
  for (const [area, re] of AREA_PATTERNS) if (re.test(text)) return area;
  return 'general';
};

/* ------------------------------ bancos de texto ------------------------------ */

/** Verbos en 1.ª persona del pasado (como en la plantilla: Diseñé, Coordiné, Elaboré...). */
const VERBS: Record<CareerArea, readonly string[]> = {
  software: ['Desarrollé', 'Implementé', 'Diseñé', 'Construí', 'Optimicé', 'Integré'],
  data: ['Analicé', 'Procesé', 'Modelé', 'Visualicé', 'Depuré', 'Automaticé'],
  pmo: ['Coordiné', 'Planifiqué', 'Di seguimiento a', 'Organicé', 'Documenté', 'Gestioné'],
  analysis: ['Levanté', 'Documenté', 'Modelé', 'Analicé', 'Validé', 'Elaboré'],
  marketing: ['Diseñé', 'Gestioné', 'Elaboré', 'Analicé', 'Promocioné', 'Organicé'],
  rrhh: ['Apoyé', 'Coordiné', 'Organicé', 'Elaboré', 'Gestioné', 'Participé en'],
  admin: ['Gestioné', 'Organicé', 'Registré', 'Elaboré', 'Coordiné', 'Apoyé'],
  general: ['Realicé', 'Elaboré', 'Coordiné', 'Apoyé', 'Organicé', 'Participé en'],
};

/** Contexto de método (sin afirmar herramientas concretas que el usuario no declaró). */
const CONTEXT: Record<CareerArea, readonly string[]> = {
  software: [
    'aplicando buenas prácticas de desarrollo y diseño responsivo',
    'cuidando la legibilidad, la reutilización y el orden del código',
    'priorizando la experiencia de usuario y la compatibilidad entre dispositivos',
  ],
  data: [
    'aplicando criterios de calidad y consistencia de datos',
    'documentando el proceso para que pudiera replicarse',
  ],
  pmo: [
    'alineando entregables, plazos y responsables con el equipo',
    'manteniendo comunicación clara con los involucrados',
  ],
  analysis: [
    'alineando las necesidades del negocio con los requerimientos del equipo técnico',
    'estructurando la información para reducir ambigüedades',
  ],
  marketing: [
    'alineando el mensaje con el público objetivo',
    'revisando resultados para ajustar la estrategia',
  ],
  rrhh: [
    'cuidando la confidencialidad y el orden de la información',
    'manteniendo comunicación clara con candidatos y áreas internas',
  ],
  admin: [
    'cuidando la exactitud y el orden de la documentación',
    'cumpliendo los plazos establecidos por el área',
  ],
  general: [
    'cumpliendo los plazos y criterios de calidad establecidos',
    'trabajando de forma ordenada y colaborativa',
  ],
};

/** Impacto CUALITATIVO. Si el usuario no da una cifra, no se inventa ninguna. */
const IMPACT: Record<CareerArea, readonly string[]> = {
  software: [
    'contribuyendo a una interfaz más clara y fácil de mantener',
    'lo que facilitó la evolución futura del proyecto',
    'mejorando la experiencia de las personas usuarias',
  ],
  data: ['facilitando la toma de decisiones con información más confiable'],
  pmo: ['contribuyendo al cumplimiento de los objetivos del proyecto'],
  analysis: ['facilitando el entendimiento común entre las áreas involucradas'],
  marketing: ['aportando a una mayor visibilidad de la propuesta'],
  rrhh: ['contribuyendo a procesos más ordenados y oportunos'],
  admin: ['contribuyendo a una operación más ordenada y trazable'],
  general: ['contribuyendo a los objetivos del equipo'],
};

/* ------------------------- detección de verbo en pasado ------------------------- */

const IRREGULAR_PAST = new Set([
  'hice', 'fui', 'di', 'puse', 'tuve', 'pude', 'supe', 'vi', 'dije', 'traje',
  'conduje', 'propuse', 'establecí', 'dirigí', 'impartí',
]);
const NOT_VERBS = new Set(['café', 'comité', 'bebé', 'ají', 'menú', 'maní', 'sofá', 'además', 'también']);

export const startsWithPastVerb = (text: string): boolean => {
  const w = lowerFirst(text.trim().split(/\s+/)[0] ?? '').replace(/[^a-záéíóúñü]/gi, '');
  if (!w || NOT_VERBS.has(w)) return false;
  return IRREGULAR_PAST.has(w) || /^[a-záéíóúñü]{3,}(é|í|ó)$/.test(w);
};

/* ------------------------------ sustantivo -> verbo ------------------------------ */

/** "Desarrollo de tienda online" => "Desarrollé tienda online" (evita "Integré desarrollo de..."). */
const NOUN_TO_VERB: Record<string, string> = {
  desarrollo: 'Desarrollé', diseño: 'Diseñé', implementación: 'Implementé', creación: 'Creé',
  elaboración: 'Elaboré', análisis: 'Analicé', gestión: 'Gestioné', coordinación: 'Coordiné',
  apoyo: 'Apoyé', organización: 'Organicé', optimización: 'Optimicé', documentación: 'Documenté',
  migración: 'Migré', integración: 'Integré', automatización: 'Automaticé', redacción: 'Redacté',
  mantenimiento: 'Mantuve', participación: 'Participé en',
};

const nounToVerb = (text: string): string | null => {
  const m = text.match(/^(\S+)\s+(.*)$/);
  if (!m) return null;
  const verb = NOUN_TO_VERB[m[1].toLowerCase()];
  if (!verb) return null;
  return `${verb} ${m[2].replace(/^(de la|de los|de las|del|de)\s+/i, '')}`;
};

/* ------------------------------ expansión de viñeta ------------------------------ */

export interface ExpansionContext {
  area: CareerArea;
  technologies?: string[];
  seed?: string; // normalmente el id de la viñeta
}

export interface ExpansionResult {
  text: string;
  expanded: boolean;
  addedVerb: boolean;
  warnings: string[];
}

const hasMetric = (s: string) => /\d/.test(s);

export function expandBullet(raw: string, ctx: ExpansionContext): ExpansionResult {
  const warnings: string[] = [];
  let base = clean(raw);
  if (!base) return { text: '', expanded: false, addedVerb: false, warnings: ['Viñeta vacía'] };

  const [minChars, maxChars] = LIMITS.bulletTargetChars;
  const seed = `${ctx.seed ?? ''}|${base}`;

  // 1) Garantizar verbo de acción en pasado (se hace siempre, aunque el texto ya sea largo).
  let addedVerb = false;
  if (!startsWithPastVerb(base)) {
    const converted = nounToVerb(base);
    if (converted) {
      base = converted;
    } else {
      const verb = pick(VERBS[ctx.area], seed, 'verb');
      base = `${verb} ${lowerFirst(base)}`;
    }
    addedVerb = true;
  } else {
    base = upperFirst(base);
  }

  // 2) Si ya es suficientemente larga, no se toca más.
  if (base.length >= LIMITS.bulletMinCharsBeforeExpansion) {
    if (base.length < minChars) warnings.push('La viñeta podría ocupar 2 líneas completas.');
    return { text: `${base}.`, expanded: false, addedVerb, warnings };
  }

  // 3) Expansión: tarea + tecnologías declaradas + contexto + impacto.
  const parts: string[] = [base];
  const techs = (ctx.technologies ?? [])
    .map((t) => t.trim())
    .filter((t) => t && !base.toLowerCase().includes(t.toLowerCase()))
    .slice(0, 4);
  if (techs.length) {
    parts.push(`${pick(['utilizando', 'empleando', 'con apoyo de'], seed, 'tech')} ${joinEs(techs)}`);
  }

  const candidates = [
    pick(CONTEXT[ctx.area], seed, 'ctx'),
    hasMetric(base) ? '' : pick(IMPACT[ctx.area], seed, 'imp'),
  ].filter(Boolean);

  for (const c of candidates) {
    const next = `${parts.join(', ')}, ${c}`;
    if (next.length + 1 <= maxChars) parts.push(c);
    if (parts.join(', ').length >= minChars) break;
  }

  let text = `${parts.join(', ')}.`;
  if (text.length > maxChars) text = `${parts.slice(0, 2).join(', ')}.`;
  if (!hasMetric(text)) {
    warnings.push('Agrega un resultado medible si lo conoces (ej. cantidad de usuarios, tiempo ahorrado).');
  }
  return { text, expanded: true, addedVerb, warnings };
}

/** Aplica la expansión a todas las viñetas cortas de una entrada, sin pisar las que ya son largas. */
export function expandEntryBullets(entry: ExperienceEntry, area: CareerArea): ResumeBullet[] {
  return entry.bullets.map((b) => {
    if (b.source === 'ai') return b; // lo generado por IA no se reescribe
    const r = expandBullet(b.text, { area, technologies: entry.technologies, seed: b.id });
    if (!r.text) return b;
    return { ...b, text: r.text, source: r.expanded || r.addedVerb ? 'auto' : b.source };
  });
}

/* ------------------------------ expansión del resumen ------------------------------ */

const KIND_NOUN: Record<ExperienceEntry['kind'], string> = {
  practica: 'prácticas preprofesionales',
  voluntariado: 'voluntariados',
  proyecto: 'proyectos',
  freelance: 'trabajos freelance',
  academico: 'proyectos académicos',
  laboral: 'experiencia laboral',
};

/**
 * Fórmula de la plantilla:
 * Formación + experiencia/proyectos + 3 conocimientos técnicos + 2-3 habilidades blandas + objetivo laboral.
 * Solo usa datos que el usuario ya ingresó en otros pasos del wizard.
 */
export function expandSummary(d: ResumeData): { text: string; expanded: boolean } {
  const own = clean(d.summary);
  if (own.length >= LIMITS.summaryMinCharsBeforeExpansion) {
    return { text: own.endsWith('.') ? own : `${own}.`, expanded: false };
  }

  const sentences: string[] = [];
  if (own) sentences.push(own.endsWith('.') ? own : `${own}.`);

  const h = d.header;
  const tech = d.competencies.technicalKnowledge.slice(0, 3);
  const soft = d.competencies.softSkills.slice(0, 3);

  if (templateKindOf(d) === 'con-experiencia') {
    // Fórmula: Título profesional + años de experiencia + área + 3 competencias clave + objetivo laboral.
    // Los "logros cuantificables" NO se inventan: el usuario los agrega (el formulario se lo recuerda).
    const years = yearsText(h.experienceYears);
    const area = (h.experienceArea ?? '').trim();
    if (h.targetRole) {
      sentences.push(
        years && area ? `${upperFirst(h.targetRole)} con ${years} de experiencia en ${area}.`
          : years ? `${upperFirst(h.targetRole)} con ${years} de experiencia.`
            : area ? `${upperFirst(h.targetRole)} con experiencia en ${area}.`
              : `${upperFirst(h.targetRole)}.`,
      );
    } else if (experienceLine(h)) {
      sentences.push(`${upperFirst(experienceLine(h))}.`);
    }
    if (tech.length) sentences.push(`Competencias clave: ${joinEs(tech)}.`);
    if (soft.length >= 2) sentences.push(`Destaco por mis habilidades de ${joinEs(soft.map(lowerFirst))}.`);
    if (h.targetRole) sentences.push(`Busco aportar mi experiencia como ${h.targetRole} y contribuir a los objetivos del equipo.`);
    return { text: sentences.join(' '), expanded: true };
  }

  const kinds = [...new Set(d.experience.map((e) => KIND_NOUN[e.kind]))];
  if (h.academicStatus) {
    sentences.push(
      kinds.length
        ? `${upperFirst(h.academicStatus)} con experiencia en ${joinEs(kinds)}.`
        : `${upperFirst(h.academicStatus)}.`,
    );
  }
  if (tech.length) sentences.push(`Conocimientos en ${joinEs(tech)}.`);
  if (soft.length >= 2) {
    sentences.push(`Destaco por mis habilidades de ${joinEs(soft.map(lowerFirst))}.`);
  }
  if (h.targetRole) {
    sentences.push(
      `Busco incorporarme como ${h.targetRole} para aportar al equipo y seguir desarrollándome profesionalmente.`,
    );
  }
  return { text: sentences.join(' '), expanded: true };
}
