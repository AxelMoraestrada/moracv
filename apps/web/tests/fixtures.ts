import { emptyResume, ResumeData } from '@moracv/shared';

/** CV completo de prueba (datos ficticios, con tildes, ñ y todas las secciones). */
export const FULL_CV: ResumeData = {
  ...emptyResume(),
  header: {
    fullName: 'Axel Alfredo Mora Estrada', targetRole: 'Practicante de Desarrollo Frontend',
    academicStatus: 'Estudiante de Ingeniería de Sistemas (VIII ciclo)', city: 'Lima', country: 'Perú',
    email: 'axel@correo.com', phone: '+51 999 999 999', linkedin: 'https://www.linkedin.com/in/axel',
    github: 'https://github.com/AxelMoraestrada', portfolio: 'axel.dev',
  },
  summary: 'Estudiante de Ingeniería de Sistemas con experiencia en proyectos personales y académicos. Conocimientos en React, TypeScript y CSS. Destaco por mi comunicación y trabajo en equipo. Busco incorporarme como Practicante de Desarrollo Frontend para aportar al equipo.',
  education: [{
    id: 'e1', degree: 'Ingeniería de Sistemas Computacionales', institution: 'Universidad Privada del Norte',
    range: { start: { month: 'marzo', year: 2022 }, end: 'en_curso' },
    highlights: ['Quinto superior', ''], featuredCourses: ['Programación Web', 'Bases de Datos'],
  }],
  training: [{ id: 't1', institution: 'Coursera', name: 'React avanzado', date: { month: 'junio', year: 2025 } }],
  experience: [{
    id: 'x1', kind: 'proyecto', organization: 'Mich iStore', role: 'Desarrollador Frontend',
    range: { start: { month: 'enero', year: 2026 }, end: { month: 'marzo', year: 2026 } },
    repoUrl: 'github.com/axel/istore', demoUrl: 'istore.vercel.app', technologies: ['React'],
    bullets: [
      { id: 'b1', source: 'user', text: 'Desarrollé una tienda en línea con React y TypeScript, con diseño responsivo y carrito de compras.' },
      { id: 'b2', source: 'user', text: 'Implementé la validación de formularios y la navegación, priorizando la experiencia de usuario.' },
    ],
  }],
  competencies: {
    languages: [{ name: 'Inglés', level: 'intermedio (B1)' }],
    software: ['VS Code', 'Figma'], technicalKnowledge: ['React', 'TypeScript', 'CSS', 'Git'], softSkills: ['Comunicación', 'Trabajo en equipo'],
  },
  achievements: [],
};

/** CV completo de la plantilla "con experiencia" (datos ficticios). */
export const FULL_CV_CON: ResumeData = {
  ...emptyResume('con-experiencia'),
  header: {
    fullName: 'María Quispe Rojas', targetRole: 'Analista de Marketing Digital', academicStatus: '', experienceYears: '5', experienceArea: 'marketing digital',
    city: 'Lima', country: 'Perú', email: 'maria@correo.com', phone: '+51 987 654 321', linkedin: 'https://www.linkedin.com/in/maria',
  },
  summary: 'Analista de Marketing Digital con 5 años de experiencia en marketing digital. Lideré campañas en Google y Meta Ads que aumentaron las ventas en línea en un 35% y optimicé el presupuesto mensual. Destaco por mi liderazgo y comunicación. Busco aportar mi experiencia en una empresa de e-commerce.',
  experience: [
    {
      id: 'x1', kind: 'laboral', organization: 'Agencia Pixel', location: 'Lima, Perú', role: 'Analista de Marketing Digital',
      range: { start: { month: 'marzo', year: 2023 }, end: 'en_curso' }, technologies: ['Google Ads'],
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
  ],
  education: [{ id: 'e1', degree: 'Licenciada en Administración', institution: 'Universidad Nacional', range: { start: { month: 'marzo', year: 2016 }, end: { month: 'diciembre', year: 2020 } }, highlights: ['Tesis destacada en marketing digital'], featuredCourses: [] }],
  training: [{ id: 't1', institution: 'Google', name: 'Certificación en Google Ads', date: { month: 'junio', year: 2024 } }],
  competencies: { languages: [{ name: 'Inglés', level: 'avanzado (C1)' }], software: ['Google Analytics'], technicalKnowledge: ['SEO', 'SEM', 'Analítica web'], softSkills: ['Liderazgo', 'Comunicación'] },
  achievements: [],
};
