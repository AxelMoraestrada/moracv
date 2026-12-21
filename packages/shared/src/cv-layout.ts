/**
 * MODELO DE DISEÑO DEL CV: ResumeData -> lista plana de bloques.
 * Es la FUENTE ÚNICA de contenido: la vista previa HTML, el DOCX y el PDF se dibujan desde estos bloques,
 * así que lo que ves en pantalla es lo que se exporta (qué secciones aparecen, orden, separadores, negritas).
 * Sirve a las dos plantillas (sin y con experiencia): cambian el orden, los títulos y el formato de cada cargo.
 */
import { HARVARD_TOKENS as T } from './template-tokens';
import { ResumeData, displayUrl, formatDate, formatRange, shouldRenderAchievements } from './resume.model';
import { SectionKey, TEMPLATES, templateKindOf } from './templates';

export interface Run { text: string; bold?: boolean }

export type Block =
  | { type: 'name'; text: string; placeholder?: boolean }
  | { type: 'subtitle'; text: string; placeholder?: boolean }
  | { type: 'contact'; text: string; placeholder?: boolean }
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; runs: Run[]; afterTw: number }
  | { type: 'bullet'; runs: Run[]; afterTw: number };

const join = (parts: (string | undefined | false)[], sep: string) =>
  parts.filter((p): p is string => !!p && !!p.trim()).join(sep);

const p = (runs: Run[]): Block => ({ type: 'paragraph', runs, afterTw: T.spacing.paragraph.after });

/** Convierte una lista de textos en viñetas; la última lleva el espacio mayor que separa bloques. */
const bullets = (items: string[]): Block[] =>
  items.map((t, i) => ({
    type: 'bullet',
    runs: [{ text: t }],
    afterTw: i === items.length - 1 ? T.spacing.bulletLastOfBlock.after : T.spacing.bulletInner.after,
  }));

/** "5" -> "5 años"; "1" -> "1 año"; cualquier otro texto ("8 meses") se respeta tal cual. */
export function yearsText(raw?: string): string {
  const v = (raw ?? '').trim();
  if (!v) return '';
  if (/^\d+$/.test(v)) return `${Number(v)} ${Number(v) === 1 ? 'año' : 'años'}`;
  return v;
}

/** Segunda parte del subtítulo de la plantilla con experiencia: "X años de experiencia en (área)". */
export function experienceLine(h: ResumeData['header']): string {
  const years = yearsText(h.experienceYears);
  const area = (h.experienceArea ?? '').trim();
  if (years && area) return `${years} de experiencia en ${area}`;
  if (years) return `${years} de experiencia`;
  if (area) return `Experiencia en ${area}`;
  return '';
}

export function buildCvBlocks(d: ResumeData, opts: { placeholders?: boolean } = {}): Block[] {
  const kind = templateKindOf(d);
  const tpl = TEMPLATES[kind];
  const con = kind === 'con-experiencia';
  const h = d.header;
  const sep = T.sep;
  const out: Block[] = [];

  /* ---------- Encabezado ---------- */
  const name = h.fullName.trim().toUpperCase();
  const subtitle = join([h.targetRole, con ? experienceLine(h) : h.academicStatus], sep.subtitle);
  const contact = join(
    [
      join([h.city, h.country], ', '),
      h.email,
      h.phone,
      h.linkedin && displayUrl(h.linkedin),
      h.github && displayUrl(h.github),
      h.portfolio && displayUrl(h.portfolio),
    ],
    sep.contact,
  );
  if (name) out.push({ type: 'name', text: name });
  else if (opts.placeholders) out.push({ type: 'name', text: 'TU NOMBRE APELLIDO', placeholder: true });
  if (subtitle) out.push({ type: 'subtitle', text: subtitle });
  else if (opts.placeholders) {
    out.push({ type: 'subtitle', placeholder: true, text: con ? 'Título profesional · X años de experiencia en tu área' : 'Puesto al que postulas · Carrera' });
  }
  if (contact) out.push({ type: 'contact', text: contact });
  else if (opts.placeholders) out.push({ type: 'contact', text: 'Ciudad, País · correo · teléfono · enlaces', placeholder: true });

  /* ---------- Secciones (cada una devuelve sus bloques o nada si está vacía) ---------- */
  const sections: Record<SectionKey, () => Block[]> = {
    summary: () => (d.summary.trim() ? [{ type: 'heading', text: tpl.titles.summary }, p([{ text: d.summary.trim() }])] : []),

    education: () => {
      const edu = d.education.filter((e) => e.degree.trim() || e.institution.trim());
      if (!edu.length) return [];
      const b: Block[] = [{ type: 'heading', text: tpl.titles.education }];
      for (const e of edu) {
        if (e.degree.trim()) b.push(p([{ text: e.degree.trim(), bold: true }]));
        b.push(p([{ text: e.institution.trim(), bold: true }, { text: `${sep.dateBar}${formatRange(e.range, tpl.educationOngoing)}` }]));
        const items = [
          ...e.highlights.map((x) => x.trim()).filter(Boolean),
          // "Cursos destacados" existe solo en la plantilla sin experiencia
          ...(!con && e.featuredCourses.some((x) => x.trim())
            ? [`Cursos destacados: ${e.featuredCourses.map((x) => x.trim()).filter(Boolean).join(sep.list)}`]
            : []),
        ];
        b.push(...bullets(items));
      }
      return b;
    },

    // Cada fila es una viñeta "Institución | Curso o certificación | mes año"
    training: () => {
      const training = d.training.filter((t) => t.institution.trim() || t.name.trim());
      if (!training.length) return [];
      return [
        { type: 'heading', text: tpl.titles.training },
        ...bullets(training.map((t) => join([t.institution.trim(), t.name.trim(), formatDate(t.date)], sep.list))),
      ];
    },

    experience: () => {
      const exp = d.experience.filter((e) => e.organization.trim() || e.role.trim() || e.bullets.some((b) => b.text.trim()));
      if (!exp.length) return [];
      const b: Block[] = [{ type: 'heading', text: tpl.titles.experience }];
      for (const e of exp) {
        const org = e.organization.trim();
        const role = e.role.trim();
        const range = formatRange(e.range, tpl.experienceOngoing);
        if (con) {
          // **Empresa**  —  Ciudad, País   /   **Cargo**  |  mes año – mes año / Actualidad
          const loc = (e.location ?? '').trim();
          if (org) b.push(p([{ text: org, bold: true }, ...(loc ? [{ text: `${sep.dash}${loc}` }] : [])]));
          b.push(p([...(role ? [{ text: role, bold: true }] : []), { text: `${role ? sep.dateBar : ''}${range}` }]));
        } else {
          if (org) b.push(p([{ text: org, bold: true }]));
          b.push(p([...(role ? [{ text: role, bold: true }] : []), { text: `${role ? sep.dateBar : ''}${range}` }]));
        }
        const items = e.bullets.map((x) => x.text.trim()).filter(Boolean);
        if (e.repoUrl?.trim()) items.push(`Repositorio: ${displayUrl(e.repoUrl)}`);
        if (e.demoUrl?.trim()) items.push(`Demo: ${displayUrl(e.demoUrl)}`);
        b.push(...bullets(items));
      }
      return b;
    },

    competencies: () => {
      const c = d.competencies;
      const langs = c.languages.filter((l) => l.name.trim()).map((l) => (l.level.trim() ? `${l.name.trim()} – ${l.level.trim()}` : l.name.trim()));
      const rows: [string, string[]][] = [
        [T.competencyLabels.languages, langs],
        [T.competencyLabels.software, c.software],
        [T.competencyLabels.technical, c.technicalKnowledge],
        [T.competencyLabels.soft, c.softSkills],
      ];
      if (!rows.some(([, v]) => v.length)) return [];
      const b: Block[] = [{ type: 'heading', text: tpl.titles.competencies }];
      for (const [label, vals] of rows) if (vals.length) b.push(p([{ text: label, bold: true }, { text: vals.join(sep.list) }]));
      return b;
    },

    // La sección se omite por completo si está vacía
    achievements: () =>
      shouldRenderAchievements(d)
        ? [{ type: 'heading', text: tpl.titles.achievements }, ...bullets(d.achievements.map((a) => a.trim()).filter(Boolean))]
        : [],
  };

  for (const key of tpl.order) out.push(...sections[key]());
  return out;
}

/** Texto plano de los bloques (una línea por bloque); útil para pruebas y para comparar exportaciones. */
export const blocksToPlainText = (blocks: Block[]): string[] =>
  blocks.map((b) => (b.type === 'paragraph' || b.type === 'bullet' ? b.runs.map((r) => r.text).join('') : b.text));

/** Nombre de archivo sugerido por la plantilla: Nombre_Apellido_CV.ext (sin tildes ni espacios). */
export function cvFileName(d: ResumeData, ext: 'docx' | 'pdf'): string {
  const base = d.header.fullName
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean).slice(0, 3).join('_');
  return `${base || 'MoraCV'}_CV.${ext}`;
}
