import { describe, expect, it } from 'vitest';
import {
  TEMPLATES, TEMPLATE_IDS, blocksToPlainText, buildCvBlocks, emptyResume, expandSummary, experienceLine,
  isResumeData, templateKindOf, validateAts, yearsText, ResumeData,
} from '../src';

const pro = (): ResumeData => {
  const d = emptyResume('con-experiencia');
  d.header = {
    fullName: 'María Quispe Rojas', targetRole: 'Analista de Marketing Digital', academicStatus: '', experienceYears: '5', experienceArea: 'marketing digital',
    city: 'Lima', country: 'Perú', email: 'maria@correo.com', phone: '+51 987 654 321', linkedin: 'linkedin.com/in/maria',
  };
  d.summary = 'Analista de Marketing Digital con 5 años de experiencia en marketing digital. Lideré campañas en Google y Meta Ads que aumentaron las ventas en línea en un 35% y optimicé el presupuesto mensual reduciendo el costo por adquisición. Destaco por mi liderazgo y comunicación. Busco aportar mi experiencia como Analista de Marketing Digital en una empresa de e-commerce.';
  d.experience = [
    {
      id: 'x1', kind: 'laboral', organization: 'Agencia Pixel', location: 'Lima, Perú', role: 'Analista de Marketing Digital',
      range: { start: { month: 'marzo', year: 2023 }, end: 'en_curso' },
      bullets: [
        { id: 'a', source: 'user', text: 'Lideré campañas en Google y Meta Ads para 12 clientes de distintos rubros, aumentando las ventas en línea en un 35% en seis meses de trabajo.' },
        { id: 'b', source: 'user', text: 'Optimicé el presupuesto mensual de S/ 40,000 reduciendo el costo por adquisición en un 22% mediante pruebas A/B semanales en cada canal.' },
        { id: 'c', source: 'user', text: 'Coordiné un equipo de 4 personas y presenté reportes quincenales de resultados a la gerencia comercial, alineando metas trimestrales.' },
      ],
    },
    {
      id: 'x2', kind: 'laboral', organization: 'Tienda Sol', location: 'Arequipa, Perú', role: 'Asistente de Marketing',
      range: { start: { month: 'enero', year: 2021 }, end: { month: 'febrero', year: 2023 } },
      bullets: [
        { id: 'd', source: 'user', text: 'Gestioné las redes sociales de la marca y aumenté los seguidores de 2,000 a 9,500 en dos años de trabajo constante y planificado.' },
        { id: 'e', source: 'user', text: 'Elaboré el calendario de contenidos mensual y coordiné la producción de 30 piezas gráficas con el equipo creativo y los proveedores.' },
        { id: 'f', source: 'user', text: 'Analicé métricas semanales de alcance e interacción para ajustar la estrategia y reportar resultados a la jefatura en 4 reuniones al mes.' },
      ],
    },
  ];
  d.education = [{ id: 'e1', degree: 'Licenciada en Administración', institution: 'Universidad Nacional', range: { start: { month: 'marzo', year: 2016 }, end: { month: 'diciembre', year: 2020 } }, highlights: ['Tesis destacada en marketing digital'], featuredCourses: ['no debe salir'] }];
  d.training = [{ id: 't1', institution: 'Google', name: 'Certificación en Google Ads', date: { month: 'junio', year: 2024 } }];
  d.competencies = { languages: [{ name: 'Inglés', level: 'avanzado (C1)' }], software: ['Google Analytics', 'Meta Business'], technicalKnowledge: ['SEO', 'SEM', 'Analítica web'], softSkills: ['Liderazgo', 'Comunicación'] };
  return d;
};

describe('plantilla con experiencia', () => {
  it('usa su propio id y se reconoce; los CVs antiguos siguen siendo "sin experiencia"', () => {
    expect(pro().meta.templateId).toBe(TEMPLATE_IDS['con-experiencia']);
    expect(templateKindOf(pro())).toBe('con-experiencia');
    expect(templateKindOf(emptyResume())).toBe('sin-experiencia');
    expect(templateKindOf({ meta: { templateId: 'harvard-ats-es-v1' } })).toBe('sin-experiencia');
    expect(isResumeData(pro())).toBe(true);
    expect(isResumeData(emptyResume())).toBe(true);
    expect(isResumeData({ ...pro(), meta: { ...pro().meta, templateId: 'otra' } })).toBe(false);
  });

  it('respeta el ORDEN de secciones y los títulos exactos de la plantilla', () => {
    const lines = blocksToPlainText(buildCvBlocks(pro()));
    const t = TEMPLATES['con-experiencia'].titles;
    const order = [t.summary, t.experience, t.education, t.training, t.competencies];
    expect(order).toEqual(['RESUMEN PROFESIONAL', 'EXPERIENCIA PROFESIONAL', 'EDUCACIÓN', 'FORMACIÓN COMPLEMENTARIA Y CERTIFICACIONES', 'COMPETENCIAS']);
    const idx = order.map((s) => lines.indexOf(s));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(lines).not.toContain('LOGROS DESTACADOS'); // vacío => oculto
  });

  it('subtítulo: "Título · X años de experiencia en (área)"', () => {
    const lines = blocksToPlainText(buildCvBlocks(pro()));
    expect(lines[1]).toBe('Analista de Marketing Digital · 5 años de experiencia en marketing digital');
    expect(yearsText('1')).toBe('1 año');
    expect(yearsText('8 meses')).toBe('8 meses');
    expect(experienceLine({ ...pro().header, experienceArea: '' })).toBe('5 años de experiencia');
  });

  it('cada cargo: **Empresa**  —  Ciudad, País y **Cargo**  |  fechas con "Actualidad"', () => {
    const blocks = buildCvBlocks(pro());
    const lines = blocksToPlainText(blocks);
    expect(lines).toContain('Agencia Pixel  —  Lima, Perú');
    expect(lines).toContain('Analista de Marketing Digital  |  marzo 2023 – Actualidad');
    expect(lines).toContain('Asistente de Marketing  |  enero 2021 – febrero 2023');
    const company = blocks.find((b) => b.type === 'paragraph' && b.runs[0].text === 'Agencia Pixel');
    expect(company && company.type === 'paragraph' && company.runs.map((r) => !!r.bold)).toEqual([true, false]); // solo la empresa en negrita
    const role = blocks.find((b) => b.type === 'paragraph' && b.runs[0].text === 'Analista de Marketing Digital');
    expect(role && role.type === 'paragraph' && role.runs.map((r) => !!r.bold)).toEqual([true, false]);
  });

  it('educación sin "Cursos destacados" y con la mención como viñeta; la educación en curso dice "en curso"', () => {
    const lines = blocksToPlainText(buildCvBlocks(pro()));
    expect(lines.join('\n')).not.toContain('Cursos destacados');
    expect(lines).toContain('Tesis destacada en marketing digital');
    const d = pro();
    d.education[0].range.end = 'en_curso';
    expect(blocksToPlainText(buildCvBlocks(d))).toContain('Universidad Nacional  |  marzo 2016 – en curso');
  });

  it('un CV con experiencia completo se puede exportar y puntúa alto', () => {
    const r = validateAts(pro());
    expect(r.canExport).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(85);
    expect(r.breakdown.metrics.got).toBe(5);
  });

  it('exige años y área de experiencia (no la carrera) y 3 viñetas mínimo por cargo', () => {
    const d = pro();
    d.header.experienceYears = '';
    d.header.experienceArea = '';
    d.experience[0].bullets = d.experience[0].bullets.slice(0, 2);
    const r = validateAts(d);
    expect(r.canExport).toBe(false);
    const msgs = r.issues.map((i) => i.message).join(' | ');
    expect(msgs).toMatch(/tiempo de experiencia/);
    expect(msgs).toMatch(/área o industria/);
    expect(msgs).toMatch(/Mínimo 3 viñetas por cargo/);
    expect(msgs).not.toMatch(/carrera/);
  });

  it('avisa (sin bloquear) cuando una viñeta no tiene resultado cuantificable o falta la ciudad', () => {
    const d = pro();
    d.experience[0].bullets[0].text = 'Lideré campañas de publicidad digital en distintas plataformas para varios clientes de la agencia en Lima.';
    d.experience[1].location = '';
    const r = validateAts(d);
    expect(r.issues.some((i) => i.code === 'BULLET_NO_METRIC' && i.severity === 'warning')).toBe(true);
    expect(r.issues.some((i) => i.code === 'EXP_LOCATION' && i.severity === 'warning')).toBe(true);
    expect(r.canExport).toBe(true);
    expect(r.breakdown.metrics.got).toBeLessThan(5);
  });

  it('máximo de 5 viñetas por cargo es solo recomendación', () => {
    const d = pro();
    d.experience[0].bullets.push(...['g', 'h', 'i'].map((id) => ({ id, source: 'user' as const, text: 'Coordiné actividades del área con otros equipos durante 6 meses de trabajo conjunto y seguimiento semanal.' })));
    const r = validateAts(d);
    expect(r.issues.some((i) => i.code === 'BULLETS_MANY' && i.severity === 'warning')).toBe(true);
    expect(r.canExport).toBe(true);
  });

  it('el resumen automático usa título + años + área y no inventa logros ni cifras', () => {
    const d = pro();
    d.summary = 'Analista.';
    const { text } = expandSummary(d);
    expect(text).toContain('Analista de Marketing Digital con 5 años de experiencia en marketing digital.');
    expect(text).toContain('Competencias clave: SEO, SEM y Analítica web.');
    expect(text.replace('5 años', '')).not.toMatch(/\d/);
  });

  it('las dos plantillas suman exactamente 100 puntos posibles', () => {
    const maxOf = (d: ResumeData) => Object.values(validateAts(d).breakdown).reduce((a, b) => a + b.max, 0);
    expect(maxOf(pro())).toBe(100);
    const sin = emptyResume();
    expect(maxOf(sin)).toBe(100);
  });
});
