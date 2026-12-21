import { describe, expect, it } from 'vitest';
import {
  LIMITS, buildCvBlocks, blocksToPlainText, cvFileName, detectCareerArea, emptyResume, expandBullet, expandSummary,
  isResumeData, sanitizeForExport, startsWithPastVerb, validateAts, ResumeData,
} from '../src';

const good = (): ResumeData => {
  const d = emptyResume();
  d.header = { fullName: 'Axel Mora', targetRole: 'Practicante de Desarrollo Frontend', academicStatus: 'Estudiante de Ingeniería de Sistemas', city: 'Lima', country: 'Perú', email: 'a@b.com', phone: '+51 999 999 999', github: 'github.com/axel' };
  d.summary = 'Estudiante de Ingeniería de Sistemas con experiencia en proyectos personales. Conocimientos en React y CSS. Busco incorporarme como Practicante de Desarrollo Frontend para aportar al equipo y seguir creciendo profesionalmente.';
  d.education = [{ id: 'e', degree: 'Ingeniería de Sistemas', institution: 'UPN', range: { start: { month: 'marzo', year: 2022 }, end: 'en_curso' }, highlights: [], featuredCourses: [] }];
  d.experience = [{ id: 'x', kind: 'proyecto', organization: 'Tienda', role: 'Dev', range: { start: { month: 'enero', year: 2026 }, end: { month: 'marzo', year: 2026 } }, repoUrl: 'github.com/axel/tienda', bullets: [
    { id: 'b1', source: 'user', text: 'Desarrollé una tienda en línea con React y TypeScript, con diseño responsivo y carrito de compras para móvil y escritorio.' },
    { id: 'b2', source: 'user', text: 'Implementé la validación de formularios y la navegación, priorizando la experiencia de usuario en todos los flujos.' },
  ] }];
  d.competencies = { languages: [{ name: 'Inglés', level: 'B1' }], software: ['VS Code'], technicalKnowledge: ['React'], softSkills: ['Comunicación'] };
  return d;
};

describe('motor de expansión', () => {
  it('detecta el área profesional por prefijos del puesto', () => {
    expect(detectCareerArea('Practicante de Desarrollo Frontend')).toBe('software');
    expect(detectCareerArea('Practicante PMO')).toBe('pmo');
    expect(detectCareerArea('Analista funcional')).toBe('analysis');
    expect(detectCareerArea('Asistente de Recursos Humanos')).toBe('rrhh');
    expect(detectCareerArea('Otra cosa')).toBe('general');
  });

  it('reconoce verbos en pasado y no confunde sustantivos acentuados', () => {
    for (const t of ['Desarrollé una web', 'Coordiné al equipo', 'Hice una app', 'Participó en el proyecto']) expect(startsWithPastVerb(t)).toBe(true);
    for (const t of ['Café de la universidad', 'Encargado de ventas', 'Desarrollo de una web']) expect(startsWithPastVerb(t)).toBe(false);
  });

  it('expande las viñetas cortas a 2-3 líneas, es determinista y empieza con verbo en pasado', () => {
    const ctx = { area: 'software' as const, technologies: ['React', 'TypeScript'], seed: 'b1' };
    const r = expandBullet('Hice una tienda online', ctx);
    expect(r.expanded).toBe(true);
    expect(r.text.length).toBeGreaterThanOrEqual(LIMITS.bulletTargetChars[0]);
    expect(r.text.length).toBeLessThanOrEqual(LIMITS.bulletTargetChars[1]);
    expect(startsWithPastVerb(r.text)).toBe(true);
    expect(r.text).toContain('React');
    expect(expandBullet('Hice una tienda online', ctx).text).toBe(r.text);
  });

  it('convierte "Desarrollo de X" en "Desarrollé X"', () => {
    expect(expandBullet('Desarrollo de tienda online', { area: 'software' }).text).toMatch(/^Desarrollé tienda online/);
  });

  it('NUNCA inventa cifras: si el usuario no dio números, el resultado no tiene dígitos', () => {
    for (const area of ['software', 'data', 'pmo', 'analysis', 'marketing', 'rrhh', 'admin', 'general'] as const) {
      for (const seed of ['a', 'b', 'c', 'd']) {
        const out = expandBullet('Apoyé en tareas del área', { area, technologies: [], seed }).text;
        expect(out).not.toMatch(/\d/);
        expect(out).not.toMatch(/%/);
      }
    }
  });

  it('respeta una cifra que sí dio el usuario y no toca las viñetas largas', () => {
    expect(expandBullet('Reduje el tiempo de carga de 4 s a 2 s', { area: 'software' }).text).toMatch(/de 4 s a 2 s/);
    const long = 'Desarrollé una tienda en línea con React y TypeScript, con diseño responsivo y carrito de compras para móvil y escritorio.';
    const r = expandBullet(long, { area: 'software' });
    expect(r.expanded).toBe(false);
    expect(r.text).toBe(long);
  });

  it('el resumen solo usa datos ya ingresados', () => {
    const d = good();
    d.summary = 'Estudiante.';
    const { text, expanded } = expandSummary(d);
    expect(expanded).toBe(true);
    expect(text).toContain('React');
    expect(text).toContain('Practicante de Desarrollo Frontend');
    expect(text).not.toMatch(/\d/);
  });
});

describe('validador ATS', () => {
  it('un CV completo puede exportarse y tiene buen puntaje', () => {
    const r = validateAts(good());
    expect(r.canExport).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(80);
    expect(r.hasRepo).toBe(true);
  });

  it('un CV vacío no puede exportarse y el puntaje es bajo', () => {
    const r = validateAts(emptyResume());
    expect(r.canExport).toBe(false);
    expect(r.score).toBeLessThan(40);
  });

  it('aplica el máximo de 6 técnicos y 6 blandas', () => {
    const d = good();
    d.competencies.technicalKnowledge = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    d.competencies.softSkills = ['1', '2', '3', '4', '5', '6', '7'];
    const codes = validateAts(d).issues.map((i) => i.code);
    expect(codes).toContain('TECH_LIMIT');
    expect(codes).toContain('SOFT_LIMIT');
    expect(validateAts(d).canExport).toBe(false);
  });

  it('detecta fechas inválidas (fin antes del inicio) y restos de la plantilla entre corchetes', () => {
    const d = good();
    d.experience[0].range = { start: { month: 'junio', year: 2026 }, end: { month: 'enero', year: 2026 } };
    expect(validateAts(d).issues.map((i) => i.code)).toContain('DATE_INVALID');
    const e = good();
    e.summary = '[Redacta 3–4 líneas] texto';
    expect(validateAts(e).issues.map((i) => i.code)).toContain('PLACEHOLDER_LEFT');
  });

  it('valida correo, teléfono y enlaces', () => {
    const d = good();
    d.header.email = 'no-es-correo';
    d.header.phone = 'abc';
    d.header.github = 'esto no es url';
    const codes = validateAts(d).issues.map((i) => i.code);
    expect(codes).toContain('HEADER_INVALID');
    expect(codes).toContain('URL_INVALID');
    expect(validateAts(d).canExport).toBe(false);
  });

  it('pide verbo en pasado y longitud correcta como recomendación (no bloquea)', () => {
    const d = good();
    d.experience[0].bullets[0].text = 'Tienda web';
    const r = validateAts(d);
    expect(r.issues.some((i) => i.code === 'BULLET_VERB' && i.severity === 'warning')).toBe(true);
    expect(r.canExport).toBe(true);
  });

  it('sanitizeForExport quita vacíos y duplicados sin inventar nada', () => {
    const d = good();
    d.competencies.softSkills = ['Comunicación', ' comunicación ', ''];
    d.achievements = ['', '  '];
    const s = sanitizeForExport(d);
    expect(s.competencies.softSkills).toEqual(['Comunicación']);
    expect(s.achievements).toEqual([]);
  });
});

describe('bloques de CV y utilidades', () => {
  it('Logros se oculta si está vacío y aparece si hay contenido', () => {
    const d = good();
    expect(blocksToPlainText(buildCvBlocks(d))).not.toContain('LOGROS Y RECONOCIMIENTOS');
    d.achievements = ['Primer puesto'];
    expect(blocksToPlainText(buildCvBlocks(d))).toContain('LOGROS Y RECONOCIMIENTOS');
  });

  it('repositorio y demo salen como viñetas con el enlace sin protocolo', () => {
    const d = good();
    d.experience[0].repoUrl = 'https://www.github.com/axel/tienda/';
    const lines = blocksToPlainText(buildCvBlocks(d));
    expect(lines).toContain('Repositorio: github.com/axel/tienda');
  });

  it('el nombre de archivo es seguro', () => {
    expect(cvFileName(good(), 'pdf')).toBe('Axel_Mora_CV.pdf');
    expect(cvFileName({ ...good(), header: { ...good().header, fullName: '../../etc/passwd' } }, 'docx')).toBe('etcpasswd_CV.docx');
    expect(cvFileName(emptyResume(), 'pdf')).toBe('MoraCV_CV.pdf');
  });

  it('isResumeData rechaza basura y acepta un CV válido', () => {
    expect(isResumeData(good())).toBe(true);
    for (const bad of [null, 1, 'x', {}, { ...good(), education: 'no' }, { ...good(), meta: { templateId: 'otro', schemaVersion: 1 } }, { ...good(), competencies: { languages: [] } }]) {
      expect(isResumeData(bad)).toBe(false);
    }
  });
});
