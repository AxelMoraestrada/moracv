/**
 * VALIDADOR DE REGLAS ATS (consciente de la plantilla: sin experiencia / con experiencia)
 * Se ejecuta en el cliente (feedback en vivo) y se REPITE en el backend al guardar,
 * porque el puntaje que alimenta el panel admin no debe confiar en el cliente.
 *
 * - severity 'error'   -> bloquea la exportación.
 * - severity 'warning' -> resta puntaje pero deja exportar.
 */
import {
  DateRange,
  DateText,
  LIMITS,
  MONTHS_ES,
  ResumeData,
  hasRepository,
  shouldRenderAchievements,
} from './resume.model';
import { startsWithPastVerb } from './expansion-engine';
import { TEMPLATES, templateKindOf } from './templates';

export type Severity = 'error' | 'warning';

export interface AtsIssue {
  code: string;
  severity: Severity;
  path: string; // ej. "experience[0].bullets[1]"
  message: string;
}

export interface AtsReport {
  score: number; // 0-100
  canExport: boolean;
  issues: AtsIssue[];
  breakdown: Record<string, { got: number; max: number }>;
  hasRepo: boolean;
  renderAchievements: boolean;
}

/* ------------------------------ patrones ------------------------------ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s-]{7,16}$/;
const URL_RE = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i;
const PLACEHOLDER_RE = /\[[^\]]*\]/; // "[Puesto al que postulas]" que el usuario no reemplazó
const GUIDE_RE = /(Redacta 3–4 líneas|Verbo de acción en pasado\]|Verbo de acción\] \+|INSTRUCCIONES DE USO)/i;
const NUMERIC_DATE_RE = /\b\d{1,2}[/-]\d{1,4}\b/; // 03/2025, 3-25 => prohibido (solo texto)
const HAS_NUMBER_RE = /\d/;

const strings = (v: unknown): string[] =>
  typeof v === 'string'
    ? [v]
    : Array.isArray(v)
      ? v.flatMap(strings)
      : v && typeof v === 'object'
        ? Object.values(v).flatMap(strings)
        : [];

/* ------------------------------ fechas ------------------------------ */

const monthIndex = (d: DateText) => MONTHS_ES.indexOf(d.month);
const validDateText = (d?: DateText): boolean =>
  !!d && monthIndex(d) >= 0 && Number.isInteger(d.year) && d.year >= 1990 && d.year <= new Date().getFullYear() + 2;
const toNum = (d: DateText) => d.year * 12 + monthIndex(d);

const rangeOk = (r?: DateRange): boolean => {
  if (!r || !validDateText(r.start)) return false;
  if (r.end === 'en_curso') return true;
  return validDateText(r.end) && toNum(r.end) >= toNum(r.start);
};

/* ------------------------------ validación ------------------------------ */

export function validateAts(d: ResumeData): AtsReport {
  const kind = templateKindOf(d);
  const tpl = TEMPLATES[kind];
  const con = kind === 'con-experiencia';
  const issues: AtsIssue[] = [];
  const add = (severity: Severity, code: string, path: string, message: string) =>
    issues.push({ code, severity, path, message });
  const bd: AtsReport['breakdown'] = {};
  const score = (key: string, max: number, fraction: number) => {
    bd[key] = { got: Math.round(max * Math.max(0, Math.min(1, fraction)) * 10) / 10, max };
  };

  /* 0. Restos de la plantilla (corchetes / guías) */
  strings(d).forEach((s) => {
    if (PLACEHOLDER_RE.test(s)) add('error', 'PLACEHOLDER_LEFT', '*', `Quedó texto entre corchetes: "${s.slice(0, 40)}"`);
    if (GUIDE_RE.test(s)) add('error', 'GUIDE_TEXT_LEFT', '*', 'Se detectó texto de instrucciones de la plantilla.');
  });

  /* 1. Encabezado (15) */
  const h = d.header;
  const headerChecks: [boolean, string, string][] = [
    [!!h.fullName.trim(), 'header.fullName', 'Falta el nombre completo.'],
    [!!h.targetRole.trim(), 'header.targetRole', con ? 'Falta tu título profesional u objetivo.' : 'Falta el puesto al que postulas.'],
    ...(con
      ? ([
          [!!(h.experienceYears ?? '').trim(), 'header.experienceYears', 'Falta tu tiempo de experiencia (ej. 5 años).'],
          [!!(h.experienceArea ?? '').trim(), 'header.experienceArea', 'Falta el área o industria de tu experiencia.'],
        ] as [boolean, string, string][])
      : ([[!!h.academicStatus.trim(), 'header.academicStatus', 'Falta la carrera / formación.']] as [boolean, string, string][])),
    [!!h.city.trim() && !!h.country.trim(), 'header.city', 'Falta ciudad y país.'],
    [EMAIL_RE.test(h.email.trim()), 'header.email', 'Correo inválido.'],
    [PHONE_RE.test(h.phone.trim()), 'header.phone', 'Teléfono inválido (ej. +51 999 999 999).'],
  ];
  headerChecks.forEach(([ok, path, msg]) => !ok && add('error', 'HEADER_INVALID', path, msg));
  (['linkedin', 'github', 'portfolio'] as const).forEach((k) => {
    const v = h[k]?.trim();
    if (v && !URL_RE.test(v)) add('error', 'URL_INVALID', `header.${k}`, `Enlace inválido en ${k}.`);
  });
  score('header', 15, headerChecks.filter(([ok]) => ok).length / headerChecks.length);

  /* 2. Resumen (10) + palabras clave (7) */
  const sum = d.summary.trim();
  const [sMin, sMax] = LIMITS.summaryTargetChars;
  if (!sum) add('error', 'SUMMARY_EMPTY', 'summary', 'El resumen profesional está vacío.');
  else if (sum.length < sMin) add('warning', 'SUMMARY_SHORT', 'summary', 'El resumen debería tener 3–4 líneas.');
  else if (sum.length > sMax) add('warning', 'SUMMARY_LONG', 'summary', 'El resumen supera las 4 líneas.');
  score('summary', 10, !sum ? 0 : sum.length >= sMin && sum.length <= sMax ? 1 : 0.5);

  const roleTokens = h.targetRole.toLowerCase().split(/\s+/).filter((t) => t.length > 3);
  const kwHit = roleTokens.length
    ? roleTokens.filter((t) => `${sum} ${con ? h.experienceArea ?? '' : h.academicStatus}`.toLowerCase().includes(t)).length / roleTokens.length
    : 0;
  if (roleTokens.length && kwHit < 0.5) {
    add('warning', 'KEYWORD_ROLE', 'summary', 'Usa el nombre exacto del puesto de la oferta en el resumen.');
  }
  score('keywords', 7, kwHit);

  /* 3. Educación (8) */
  if (!d.education.length) add('error', 'EDU_EMPTY', 'education', 'Agrega al menos una formación.');
  const eduOk = d.education.filter((e, i) => {
    const ok = !!e.degree.trim() && !!e.institution.trim() && rangeOk(e.range);
    if (!ok) add('error', 'EDU_INVALID', `education[${i}]`, 'Completa carrera, institución y fechas válidas.');
    return ok;
  }).length;
  score('education', 8, d.education.length ? eduOk / d.education.length : 0);

  /* 4. Formación complementaria: solo valida fechas si existe */
  d.training.forEach((t, i) => {
    if (!t.institution.trim() || !t.name.trim() || !validDateText(t.date)) {
      add('error', 'TRAINING_INVALID', `training[${i}]`, 'Completa institución, curso y fecha (mes año).');
    }
  });

  /* 5. Experiencia (22 / 20) + viñetas (15) + fechas (8) + resultados medibles (5, solo con experiencia) */
  if (!d.experience.length) {
    add('error', 'EXP_EMPTY', 'experience', con ? 'Agrega al menos un cargo en tu experiencia profesional.' : 'Agrega prácticas, voluntariado o proyectos.');
  }
  const [bMin, bMax] = tpl.bulletsPerEntry;
  const [cMin, cMax] = LIMITS.bulletTargetChars;
  let entryPts = 0;
  let bulletsTotal = 0;
  let bulletsGood = 0;
  let bulletsQuantified = 0;
  const datesTotal = d.education.length + d.experience.length + d.training.length;
  let datesOk = d.education.filter((e) => rangeOk(e.range)).length + d.training.filter((t) => validDateText(t.date)).length;

  d.experience.forEach((e, i) => {
    const base = `experience[${i}]`;
    const headOk = !!e.organization.trim() && !!e.role.trim();
    if (!headOk) add('error', 'EXP_HEAD', base, con ? 'Falta la empresa o el cargo.' : 'Falta la organización/proyecto o el rol.');
    if (con && headOk && !(e.location ?? '').trim()) add('warning', 'EXP_LOCATION', `${base}.location`, `Agrega la ciudad y el país de "${e.organization}".`);
    const rOk = rangeOk(e.range);
    if (rOk) datesOk++;
    else add('error', 'DATE_INVALID', `${base}.range`, 'Fechas inválidas: usa "marzo 2025" y que el fin no sea anterior al inicio.');

    const n = e.bullets.filter((b) => b.text.trim()).length;
    if (n < bMin) add('error', 'BULLETS_FEW', `${base}.bullets`, `Mínimo ${bMin} viñetas por ${con ? 'cargo' : 'experiencia'}.`);
    if (n > bMax) add('warning', 'BULLETS_MANY', `${base}.bullets`, `Más de ${bMax} viñetas diluye el impacto.`);

    e.bullets.forEach((b, j) => {
      const t = b.text.trim();
      if (!t) return;
      bulletsTotal++;
      const verbOk = startsWithPastVerb(t);
      const lenOk = t.length >= cMin && t.length <= cMax;
      if (!verbOk) add('warning', 'BULLET_VERB', `${base}.bullets[${j}]`, 'Empieza con verbo de acción en pasado (Diseñé, Coordiné...).');
      if (!lenOk) add('warning', 'BULLET_LENGTH', `${base}.bullets[${j}]`, 'Idealmente 2–3 líneas (≈140–300 caracteres).');
      if (NUMERIC_DATE_RE.test(t)) add('warning', 'BULLET_NUMERIC_DATE', `${base}.bullets[${j}]`, 'Escribe las fechas con el mes en texto.');
      if (HAS_NUMBER_RE.test(t)) bulletsQuantified++;
      else if (tpl.wantsMetrics) add('warning', 'BULLET_NO_METRIC', `${base}.bullets[${j}]`, 'Cuantifica el resultado (%, S/, tiempo, personas o proyectos) si lo conoces.');
      if (verbOk && lenOk) bulletsGood++;
    });

    if (e.repoUrl?.trim() && !URL_RE.test(e.repoUrl.trim())) add('error', 'URL_INVALID', `${base}.repoUrl`, 'Enlace de repositorio inválido.');
    if (e.demoUrl?.trim() && !URL_RE.test(e.demoUrl.trim())) add('error', 'URL_INVALID', `${base}.demoUrl`, 'Enlace de demo inválido.');
    if (headOk && rOk && n >= bMin) entryPts++;
  });
  score('experience', con ? 20 : 22, d.experience.length ? entryPts / d.experience.length : 0);
  score('bullets', 15, bulletsTotal ? bulletsGood / bulletsTotal : 0);
  score('dates', 8, datesTotal ? datesOk / datesTotal : 0);
  if (con) score('metrics', 5, bulletsTotal ? bulletsQuantified / bulletsTotal : 0);

  /* 6. Competencias (10) con límites de la plantilla */
  const c = d.competencies;
  const dup = (arr: string[]) => new Set(arr.map((x) => x.trim().toLowerCase())).size !== arr.length;
  if (c.technicalKnowledge.length > LIMITS.technicalKnowledge) {
    add('error', 'TECH_LIMIT', 'competencies.technicalKnowledge', `Máximo ${LIMITS.technicalKnowledge} conocimientos técnicos.`);
  }
  if (c.softSkills.length > LIMITS.softSkills) {
    add('error', 'SOFT_LIMIT', 'competencies.softSkills', `Máximo ${LIMITS.softSkills} habilidades blandas.`);
  }
  if (dup(c.technicalKnowledge) || dup(c.softSkills)) add('warning', 'SKILL_DUP', 'competencies', 'Hay elementos repetidos.');
  const compChecks = [
    c.languages.length > 0,
    c.technicalKnowledge.length > 0 && c.technicalKnowledge.length <= LIMITS.technicalKnowledge,
    c.softSkills.length > 0 && c.softSkills.length <= LIMITS.softSkills,
    c.software.length > 0,
  ];
  if (!c.languages.length) add('warning', 'LANG_EMPTY', 'competencies.languages', 'Agrega al menos un idioma.');
  score('competencies', 10, compChecks.filter(Boolean).length / compChecks.length);

  /* 7. Enlaces: 5 pts de repositorios en "sin experiencia"; 2 pts por enlaces profesionales en "con experiencia" */
  const repoAny = hasRepository(d);
  const isProject = (k: string) => k === 'proyecto' || k === 'academico' || k === 'freelance';
  const projects = d.experience.filter((e) => isProject(e.kind));
  const projWithRepo = projects.filter((x) => x.repoUrl?.trim()).length;
  if (!con) {
    if (!repoAny) add('warning', 'NO_REPO', 'header.github', 'Agrega tu GitHub o portafolio (muy valorado en perfiles técnicos).');
    d.experience.forEach((e, i) => {
      if (isProject(e.kind) && !e.repoUrl?.trim()) {
        add('warning', 'PROJECT_NO_REPO', `experience[${i}].repoUrl`, `Agrega el repositorio de "${e.organization}".`);
      }
    });
  }
  // 3 pts por tener GitHub/portafolio en algún lugar + 2 pts según la proporción de proyectos con repositorio
  const repoPts = (repoAny ? 3 : 0) + (projects.length ? (projWithRepo / projects.length) * 2 : repoAny ? 2 : 0);
  // Con experiencia no todos los perfiles son técnicos: cuenta cualquier enlace profesional (LinkedIn, GitHub o portafolio).
  const linkAny = !!(h.linkedin?.trim() || h.github?.trim() || h.portfolio?.trim());
  if (con) score('repos', 2, linkAny ? 1 : 0);
  else score('repos', 5, repoPts / 5);

  const total = Math.round(Object.values(bd).reduce((a, b) => a + b.got, 0));
  return {
    score: Math.min(100, total),
    canExport: !issues.some((i) => i.severity === 'error'),
    issues,
    breakdown: bd,
    hasRepo: repoAny,
    renderAchievements: shouldRenderAchievements(d),
  };
}

/**
 * Limpieza previa a exportar/guardar: recorta espacios, elimina vacíos y duplicados.
 * No inventa ni reescribe contenido.
 */
export function sanitizeForExport(d: ResumeData): ResumeData {
  const uniq = (a: string[]) => {
    const seen = new Set<string>();
    return a.map((x) => x.trim()).filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
  };
  return {
    ...d,
    summary: d.summary.trim(),
    education: d.education.map((e) => ({ ...e, highlights: uniq(e.highlights), featuredCourses: uniq(e.featuredCourses) })),
    experience: d.experience.map((e) => ({
      ...e,
      bullets: e.bullets.filter((b) => b.text.trim()),
      technologies: e.technologies ? uniq(e.technologies) : undefined,
    })),
    competencies: {
      ...d.competencies,
      software: uniq(d.competencies.software),
      technicalKnowledge: uniq(d.competencies.technicalKnowledge),
      softSkills: uniq(d.competencies.softSkills),
    },
    achievements: uniq(d.achievements), // vacío => la sección se oculta
  };
}
