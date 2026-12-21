/**
 * IMPORTADOR: texto de un CV cualquiera -> ResumeData de la plantilla elegida.
 * Es heurístico y NO inventa datos: lo que falta queda vacío (o con año 0) y se avisa;
 * lo que no se logra ubicar se devuelve en `unassigned` para que la persona no lo pierda.
 */
import { detectCareerArea } from './expansion-engine';
import { DateRange, DateText, emptyResume, ExperienceEntry, ExperienceKind, LIMITS, MONTHS_ES, ResumeData } from './resume.model';
import { TemplateKind } from './templates';

export interface ImportResult { data: ResumeData; warnings: string[]; unassigned: string[] }

type Section = 'summary' | 'education' | 'training' | 'experience' | 'projects' | 'volunteer' | 'competencies'
  | 'languages' | 'software' | 'technical' | 'soft' | 'achievements' | 'contact' | 'other';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const HEADINGS: [Section, RegExp][] = [
  ['summary', /^(resumen( profesional| ejecutivo)?|perfil( profesional| personal)?|sobre mi|acerca de mi|extracto|objetivo( profesional| laboral)?|summary|professional summary|profile|about me)$/],
  ['experience', /^(experiencia( profesional| laboral)?( \(.*\))?|historial laboral|trayectoria( profesional| laboral)?|practicas( preprofesionales| pre profesionales| profesionales)?|(work |professional )?experience|employment( history)?)$/],
  ['projects', /^(proyectos( personales| academicos| destacados)?|(personal |academic )?projects)$/],
  ['volunteer', /^(voluntariado|experiencia de voluntariado|volunteering|volunteer experience)$/],
  ['training', /^(formacion complementaria( y certificaciones)?|cursos( y certificaciones| complementarios)?|certificaciones( y cursos)?|certificados|capacitaciones|diplomados|courses|certifications|training)$/],
  ['education', /^(educacion|formacion( academica| profesional)?|estudios( realizados| superiores)?|education|academic background)$/],
  ['languages', /^(idiomas|lenguajes|languages)$/],
  ['software', /^(software( y herramientas)?|herramientas( digitales| informaticas)?|informatica|ofimatica|tools)$/],
  ['technical', /^(conocimientos( tecnicos)?|habilidades tecnicas|aptitudes tecnicas|competencias tecnicas|tecnologias|technical skills|hard skills)$/],
  ['soft', /^(habilidades blandas|habilidades interpersonales|competencias personales|soft skills)$/],
  ['competencies', /^(competencias|habilidades|aptitudes|skills|core skills)$/],
  ['achievements', /^(logros( y reconocimientos| destacados)?|reconocimientos|premios|awards|achievements)$/],
  ['contact', /^(contacto|datos personales|informacion de contacto|informacion personal|contact)$/],
  ['other', /^(referencias( personales| laborales)?|intereses|hobbies|pasatiempos|publicaciones|references|interests)$/],
];

const headingOf = (line: string): Section | null => {
  const t = plain(line).replace(/[:.]+$/, '').replace(/\s+/g, ' ');
  return t.length > 60 ? null : HEADINGS.find(([, re]) => re.test(t))?.[0] ?? null;
};

/* ------------------------------ fechas ------------------------------ */
const MONTH = '(?:ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:tiembre|t)?|set(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?|jan(?:uary)?|february|march|apr(?:il)?|june|july|aug(?:ust)?|september|october|november|dec(?:ember)?)';
const DATE = `(?:${MONTH}\\.?\\s*(?:de\\s+|del\\s+)?(?:19|20)\\d{2}|(?:0?[1-9]|1[0-2])[/-](?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const NOW = '(?:actualidad|actualmente|presente|a la fecha|hoy|en curso|present|current)';
const RANGE_RE = new RegExp(`(?<![\\p{L}\\d])(?:desde\\s+)?(${DATE}|${MONTH})\\s*(?:-|–|—|\\ba\\b|\\bhasta\\b|\\bal\\b|\\bto\\b)\\s*(${DATE}|${NOW})(?![\\p{L}\\d])`, 'iu');
const SINGLE_RE = new RegExp(`(?<![\\p{L}\\d/])(${DATE})(?![\\p{L}\\d])`, 'iu');

const PREFIX: Record<string, number> = { ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11, dec: 11 };
const UNKNOWN: DateText = { month: 'enero', year: 0 };

type Found = { range: DateRange; rest: string; approx: boolean; single: boolean };

function toDate(raw: string, fallbackYear = 0): { date: DateText; approx: boolean } {
  const t = plain(raw);
  const year = Number(t.match(/(19|20)\d{2}/)?.[0] ?? fallbackYear);
  const numeric = t.match(/^(\d{1,2})[/-]/);
  const month = numeric ? Number(numeric[1]) - 1 : PREFIX[t.slice(0, 3)];
  return { date: { month: MONTHS_ES[month ?? 0], year }, approx: month === undefined };
}

function findDates(line: string): Found | null {
  const m = line.match(RANGE_RE) ?? line.match(SINGLE_RE);
  if (!m || m.index === undefined) return null;
  const rest = (line.slice(0, m.index) + line.slice(m.index + m[0].length))
    .replace(/\(\s*\)/g, '').replace(/^[\s|·,;:–—-]+|[\s|·,;:(–—-]+$/g, '').trim();
  if (!m[2]) {
    const d = toDate(m[1]);
    return { range: { start: d.date, end: d.date }, rest, approx: d.approx, single: true };
  }
  const open = new RegExp(`^${NOW}$`, 'i').test(m[2]);
  const end = open ? null : toDate(m[2]);
  const start = toDate(m[1], end?.date.year);
  return { range: { start: start.date, end: end ? end.date : 'en_curso' }, rest, approx: start.approx || !!end?.approx, single: false };
}

/* ------------------------------ utilidades ------------------------------ */
const BULLET_RE = /^\s*(?:[•●▪■◦‣∙·*»➢➤✓✔]|[-–—]\s|o\s(?=\p{Lu})|\d{1,2}[.)]\s)\s*/u;
const isBullet = (l: string) => BULLET_RE.test(l);
const unbullet = (l: string) => l.replace(BULLET_RE, '').trim();
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const PHONE = /(?<![\w/])(?:\+\d{1,3}[\s-]?)?(?:\(\d{1,4}\)[\s-]?)?\d{2,4}(?:[\s-]?\d{2,4}){1,3}(?![\w/])/;
const URL = /(?:https?:\/\/)?(?:www\.)?[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|io|dev|app|pe|me|co|es|mx|ar|cl)(?:\/[^\s|,;]*)?/i;
const PLACE = /(per[uú]|m[eé]xico|colombia|chile|argentina|ecuador|bolivia|espa[nñ]a|venezuela|uruguay|paraguay|estados unidos|usa|lima|arequipa|trujillo|cusco|piura|chiclayo|bogot[aá]|santiago|quito)\b/i;
const ROLE = /\b(analista|asistente|auxiliar|practicante|desarrollador|programador|ingenier[oa]|gerente|jefe|jefa|coordinador|supervisor|director|diseñador|consultor|especialista|ejecutivo|vendedor|asesor|administrador|contador|docente|profesor|t[eé]cnico|voluntari[oa]|l[ií]der|encargad[oa]|representante|operari[oa]|cajer[oa]|developer|engineer|manager|intern|analyst|designer)/i;
const SCHOOL = /\b(universidad|university|instituto|institute|colegio|escuela|school|academia|academy|senati|sencico|tecsup|cibertec|idat|isil|pucp|unmsm|upc|upn|utp|usil)\b/i;
const splitList = (s: string) => s.split(/\s*(?:[|,;•·]|\/(?=\s))\s*/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
const splitHead = (s: string) => s.split(/\s*(?:\||·|—|–|\s-\s|\t)\s*/).map((x) => x.trim()).filter(Boolean);
const isPlace = (s: string) => s.length <= 40 && PLACE.test(s) && !SCHOOL.test(s) && !ROLE.test(s);

/** Une las líneas partidas de una viñeta o párrafo (típico al leer un PDF). */
function unwrap(lines: string[]): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    const continues = prev !== undefined && !isBullet(line) && !findDates(line) &&
      (/^[\p{Ll}(%]/u.test(line) || /(,|(?<![\p{L}])(de|del|la|el|y|e|con|para|en|a|que|los|las|un|una|por))$/iu.test(prev));
    if (continues) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  return out;
}

/** Agrupa las líneas de una sección en entradas: cabecera (con fecha) + detalle. */
function entries(lines: string[]) {
  type Entry = { head: string[]; items: string[]; dates: Found | null };
  const out: Entry[] = [];
  let cur: Entry | null = null;
  const open = () => { cur = { head: [], items: [], dates: null }; out.push(cur); return cur; };
  for (const line of unwrap(lines)) {
    const found = isBullet(line) ? null : findDates(line);
    const sentence = !found && !isBullet(line) && (line.length > 110 || (line.length > 45 && /\.$/.test(line)));
    if (isBullet(line) || sentence) { (cur ?? open()).items.push(unbullet(line)); continue; }
    let e: Entry = cur ?? open();
    if (e.items.length || (found && e.dates) || e.head.length >= 3) e = open();
    if (found) { e.dates = found; if (found.rest) e.head.push(found.rest); }
    else e.head.push(line);
  }
  return out;
}

/* ------------------------------ importación ------------------------------ */
export function importCvText(text: string, kind: TemplateKind): ImportResult {
  const data = emptyResume(kind);
  const warnings: string[] = [];
  const unassigned: string[] = [];
  const approx = new Set<string>();
  const undated = new Set<string>();
  let n = 0;
  const id = () => `imp-${Date.now().toString(36)}-${n++}`;

  const lines = text.replace(/\r/g, '').replace(/[\u00a0\u200b]/g, ' ').split('\n').map((l) => l.replace(/ {2,}/g, ' ').trim()).filter(Boolean);
  const top: string[] = [];
  const sections: [Section, string[]][] = [];
  for (const line of lines) {
    const h = isBullet(line) ? null : headingOf(line);
    if (h) sections.push([h, []]);
    else (sections.length ? sections[sections.length - 1][1] : top).push(line);
  }

  /* ---------- Encabezado y contacto ---------- */
  const header = data.header;
  header.country = '';
  const contactLines = [...top, ...sections.filter(([s]) => s === 'contact').flatMap(([, l]) => l)];
  const texts: string[] = [];
  for (const line of contactLines) {
    for (let part of line.split(/\s*[|·•\t]\s*/)) {
      part = part.replace(/^(e-?mail|correo( electr[oó]nico)?|tel[eé]fono|celular|cel|m[oó]vil|direcci[oó]n|ubicaci[oó]n|linkedin|github|portafolio|web|nombre)\s*:\s*/i, '').trim();
      const email = part.match(EMAIL)?.[0];
      if (email) { header.email ||= email; part = part.replace(email, '').trim(); }
      const url = part.match(URL)?.[0];
      if (url) {
        if (/linkedin\./i.test(url)) header.linkedin ||= url;
        else if (/github\./i.test(url)) header.github ||= url;
        else header.portfolio ||= url;
        part = part.replace(url, '').trim();
      }
      const phone = part.match(PHONE)?.[0];
      if (phone && phone.replace(/\D/g, '').length >= 7) { header.phone ||= phone.trim(); part = part.replace(phone, '').trim(); }
      if (!part) continue;
      if (!header.city && isPlace(part)) {
        const [city, ...rest] = part.split(',').map((x) => x.trim());
        header.city = city; header.country = rest.pop() ?? '';
      } else texts.push(part);
    }
  }
  const nameAt = texts.findIndex((t) => /^[\p{L}.'’ -]+$/u.test(t) && t.split(' ').length >= 2 && t.split(' ').length <= 6 && !/curr[ií]cul|vitae|hoja de vida/i.test(t));
  if (nameAt >= 0) header.fullName = texts.splice(nameAt, 1)[0];
  const intro: string[] = [];
  for (const t of texts) {
    if (/curr[ií]cul|vitae|hoja de vida/i.test(t)) continue;
    const years = t.match(/(\d+\s*(?:años?|meses))\s+de\s+experiencia(?:\s+en\s+(.+))?/i);
    if (years && t.length < 90) {
      header.experienceYears = years[1].replace(/\s*años?/i, '');
      header.experienceArea = years[2]?.replace(/\.$/, '') ?? '';
    } else if (t.length <= 90 && !header.targetRole) header.targetRole = t;
    else if (t.length <= 90 && !header.academicStatus) header.academicStatus = t;
    else intro.push(t);
  }

  /* ---------- Secciones ---------- */
  const c = data.competencies;
  const addLanguages = (s: string) => splitList(s).forEach((x) => {
    const [name, ...level] = x.split(/\s*(?:[–—:(]|\s-\s|\s(?=(?:b[aá]sico|intermedio|avanzado|nativo)))\s*/i);
    const lv = level.join(' ').trim();
    c.languages.push({ name: name.trim(), level: x.includes('(') && lv.includes(')') && !lv.includes('(') ? lv.replace(/\s*(\S+)\)$/, ' ($1)').trim() : lv.replace(/\)$/, '') });
  });
  const SOFT = /comunicaci|liderazgo|equipo|proactiv|responsab|adaptab|empat|organizaci|creativ|puntual|negociaci|resoluci|pensamiento|aprendizaje|gesti[oó]n del tiempo/i;
  const addSkill = (value: string, hint: Section) => {
    if (hint === 'software') c.software.push(value);
    else if (hint === 'soft' || (hint === 'competencies' && SOFT.test(value))) c.softSkills.push(value);
    else c.technicalKnowledge.push(value);
  };
  const dated = (d: Found | null, label: string): DateRange => {
    if (!d) { undated.add(label); return { start: UNKNOWN, end: UNKNOWN }; }
    if (d.approx) approx.add(label);
    return d.range;
  };

  for (const [section, body] of sections) {
    switch (section) {
      case 'summary':
        data.summary = [data.summary, ...body.map(unbullet)].filter(Boolean).join(' ');
        break;
      case 'education':
        for (const e of entries(body)) {
          const parts = e.head.flatMap(splitHead).filter((x) => !isPlace(x));
          if (!parts.length && !e.items.length) continue;
          const school = parts.findIndex((x) => SCHOOL.test(x));
          const institution = school >= 0 ? parts.splice(school, 1)[0] : parts.splice(1, 1)[0] ?? '';
          const degree = parts.shift() ?? '';
          const courses = e.items.concat(parts).filter((x) => /^cursos destacados\s*:/i.test(x));
          let range = dated(e.dates, institution || degree);
          // Una sola fecha en estudios es la de egreso: el inicio queda por completar.
          if (e.dates?.single) { range = { start: UNKNOWN, end: range.end }; undated.add(institution || degree); }
          data.education.push({
            id: id(), degree, institution, range,
            highlights: [...parts, ...e.items].filter((x) => !courses.includes(x)),
            featuredCourses: courses.flatMap((x) => splitList(x.replace(/^[^:]*:/, ''))),
          });
        }
        break;
      case 'training':
        for (const line of unwrap(body)) {
          const found = findDates(unbullet(line));
          const parts = splitHead(found ? found.rest : unbullet(line));
          if (!parts.length) continue;
          const [institution, name] = parts.length > 1 ? [parts[0], parts.slice(1).join(' – ')] : ['', parts[0]];
          const end = found ? (found.range.end === 'en_curso' ? found.range.start : found.range.end) : UNKNOWN;
          if (!found) undated.add(name); else if (found.approx) approx.add(name);
          data.training.push({ id: id(), institution, name, date: end });
        }
        break;
      case 'experience':
      case 'projects':
      case 'volunteer':
        for (const e of entries(body)) {
          let parts = e.head.flatMap(splitHead);
          if (parts.length === 1) parts = parts[0].split(/\s+(?:en|at)\s+(?=\p{Lu})/u);
          const location = parts.find(isPlace);
          parts = parts.filter((x) => x !== location);
          const roleAt = parts.findIndex((x) => ROLE.test(x));
          const role = roleAt >= 0 ? parts.splice(roleAt, 1)[0] : parts.splice(1, 1)[0] ?? '';
          const organization = parts.shift() ?? '';
          const items = [...parts, ...e.items];
          const link = (re: RegExp) => items.find((x) => re.test(x))?.match(URL)?.[0];
          const all = `${role} ${organization}`;
          const type: ExperienceKind = section === 'projects' ? 'proyecto' : section === 'volunteer' || /voluntari/i.test(all) ? 'voluntariado'
            : /practicante|pr[aá]ctica|intern/i.test(all) ? 'practica' : /freelance|independiente/i.test(all) ? 'freelance' : 'laboral';
          const entry: ExperienceEntry = {
            id: id(), kind: type, organization, role, location, technologies: [], range: dated(e.dates, organization || role),
            repoUrl: link(/^repositorio\s*:/i), demoUrl: link(/^demo\s*:/i),
            bullets: items.filter((x) => !/^(repositorio|demo)\s*:/i.test(x)).map((x) => ({ id: id(), text: x, source: 'user' as const })),
          };
          data.experience.push(entry);
        }
        break;
      case 'languages':
        body.forEach((l) => addLanguages(unbullet(l)));
        break;
      case 'software': case 'technical': case 'soft': case 'competencies':
        for (const raw of unwrap(body)) {
          const line = unbullet(raw);
          const label = line.match(/^([^:]{3,45}):\s*(.+)$/);
          if (!label) { splitList(line).forEach((x) => addSkill(x, section)); continue; }
          const key = plain(label[1]);
          if (/idioma|language/.test(key)) addLanguages(label[2]);
          else splitList(label[2]).forEach((x) => addSkill(x, /software|herramienta|ofimatica/.test(key) ? 'software' : /blanda|interpersonal|soft/.test(key) ? 'soft' : 'technical'));
        }
        break;
      case 'achievements':
        data.achievements.push(...unwrap(body).map(unbullet));
        break;
      case 'other':
        unassigned.push(...body);
        break;
    }
  }

  /* ---------- Ajustes a la plantilla y avisos ---------- */
  if (!data.summary && intro.length) data.summary = intro.join(' ');
  else unassigned.push(...intro);
  const years = data.summary.match(/(\d+)\s*años?\s+de\s+experiencia(?:\s+en\s+([^.,;]+))?/i);
  if (kind === 'con-experiencia') {
    header.experienceYears ||= years?.[1] ?? '';
    header.experienceArea ||= years?.[2]?.trim() ?? '';
  } else header.academicStatus ||= data.education[0]?.degree ?? '';

  const uniq = (a: string[]) => a.filter((x, i) => a.findIndex((y) => plain(y) === plain(x)) === i);
  c.software = uniq(c.software);
  const tech = uniq(c.technicalKnowledge);
  const soft = uniq(c.softSkills);
  c.technicalKnowledge = tech.slice(0, LIMITS.technicalKnowledge);
  c.software = uniq([...c.software, ...tech.slice(LIMITS.technicalKnowledge)]);
  c.softSkills = soft.slice(0, LIMITS.softSkills);
  if (tech.length > LIMITS.technicalKnowledge) warnings.push(`La plantilla admite ${LIMITS.technicalKnowledge} conocimientos técnicos; el resto pasó a “Software y herramientas”.`);
  if (soft.length > LIMITS.softSkills) unassigned.push(`Habilidades blandas fuera del límite: ${soft.slice(LIMITS.softSkills).join(', ')}`);
  data.meta.careerArea = detectCareerArea(header.targetRole, header.academicStatus);

  if (undated.size) warnings.push(`Completa las fechas de: ${[...undated].filter(Boolean).join(', ') || 'algunos registros'}.`);
  if (approx.size) warnings.push(`Tu CV no indicaba el mes (se puso “enero”). Corrígelo en: ${[...approx].filter(Boolean).join(', ')}.`);
  if (!header.fullName) warnings.push('No se reconoció tu nombre: escríbelo en los datos personales.');
  if (!data.education.length && !data.experience.length) warnings.push('No se reconocieron secciones de educación ni experiencia. Revisa el texto sin ubicar.');
  return { data, warnings, unassigned };
}
