import { emptyResume, ResumeData } from '@moracv/shared';

/** CV ficticio para el Hero de la landing. */
export const SAMPLE_CV: ResumeData = {
  ...emptyResume(),
  header: {
    fullName: 'Camila Rojas Vega',
    targetRole: 'Practicante de Desarrollo Frontend',
    academicStatus: 'Estudiante de Ingeniería de Sistemas',
    city: 'Lima',
    country: 'Perú',
    email: 'camila.rojas@correo.com',
    phone: '+51 999 999 999',
    github: 'github.com/camilarojas',
  },
  summary:
    'Estudiante de Ingeniería de Sistemas con experiencia en proyectos académicos y personales. Conocimientos en React, TypeScript y CSS. Destaco por mis habilidades de comunicación y trabajo en equipo. Busco incorporarme como Practicante de Desarrollo Frontend para aportar al equipo y seguir desarrollándome profesionalmente.',
  education: [
    {
      id: 'e1',
      degree: 'Ingeniería de Sistemas Computacionales',
      institution: 'Universidad Ejemplo',
      range: { start: { month: 'marzo', year: 2022 }, end: 'en_curso' },
      highlights: [],
      featuredCourses: ['Programación Web', 'Bases de Datos', 'Ingeniería de Software'],
    },
  ],
  experience: [
    {
      id: 'x1',
      kind: 'academico',
      organization: 'Tienda Andina (proyecto académico)',
      role: 'Desarrolladora Frontend',
      range: { start: { month: 'enero', year: 2026 }, end: { month: 'marzo', year: 2026 } },
      repoUrl: 'github.com/camilarojas/tienda-andina',
      bullets: [
        { id: 'b1', source: 'user', text: 'Desarrollé el catálogo y el carrito de una tienda web con React y TypeScript, aplicando diseño responsivo para móvil y escritorio.' },
        { id: 'b2', source: 'user', text: 'Implementé la validación de formularios y la navegación entre páginas, priorizando la experiencia de usuario.' },
      ],
    },
  ],
  competencies: {
    languages: [{ name: 'Español', level: 'nativo' }, { name: 'Inglés', level: 'intermedio (B1)' }],
    software: [],
    technicalKnowledge: ['React', 'TypeScript', 'CSS', 'Git'],
    softSkills: ['Comunicación', 'Trabajo en equipo'],
  },
};

/** CV ficticio de la plantilla "con experiencia" para el Hero. */
export const SAMPLE_CV_EXP: ResumeData = {
  ...emptyResume('con-experiencia'),
  header: {
    fullName: 'Mateo Salazar Ruiz',
    targetRole: 'Analista de Marketing Digital',
    academicStatus: '',
    experienceYears: '5',
    experienceArea: 'marketing digital',
    city: 'Lima',
    country: 'Perú',
    email: 'mateo.salazar@correo.com',
    phone: '+51 999 999 999',
    linkedin: 'linkedin.com/in/mateosalazar',
  },
  summary:
    'Analista de Marketing Digital con 5 años de experiencia en marketing digital. Lideré campañas que aumentaron las ventas en línea en un 35% y optimicé el presupuesto mensual reduciendo el costo por adquisición. Destaco por mi liderazgo y comunicación. Busco aportar mi experiencia en una empresa de e-commerce.',
  experience: [
    {
      id: 'p1',
      kind: 'laboral',
      organization: 'Agencia Pixel',
      location: 'Lima, Perú',
      role: 'Analista de Marketing Digital',
      range: { start: { month: 'marzo', year: 2023 }, end: 'en_curso' },
      bullets: [
        { id: 'pb1', source: 'user', text: 'Lideré campañas en Google y Meta Ads para 12 clientes, aumentando las ventas en línea en un 35% en seis meses.' },
        { id: 'pb2', source: 'user', text: 'Optimicé un presupuesto mensual de S/ 40,000 y reduje el costo por adquisición en un 22% con pruebas A/B semanales.' },
        { id: 'pb3', source: 'user', text: 'Coordiné un equipo de 4 personas y presenté reportes quincenales de resultados a la gerencia.' },
      ],
    },
    {
      id: 'p2',
      kind: 'laboral',
      organization: 'Tienda Sol',
      location: 'Arequipa, Perú',
      role: 'Asistente de Marketing',
      range: { start: { month: 'enero', year: 2021 }, end: { month: 'febrero', year: 2023 } },
      bullets: [
        { id: 'pb4', source: 'user', text: 'Gestioné las redes sociales de la marca y aumenté los seguidores de 2,000 a 9,500 en dos años.' },
        { id: 'pb5', source: 'user', text: 'Elaboré el calendario mensual de contenidos y coordiné la producción de 30 piezas gráficas.' },
      ],
    },
  ],
  education: [
    {
      id: 'pe1',
      degree: 'Licenciatura en Administración',
      institution: 'Universidad Nacional',
      range: { start: { month: 'marzo', year: 2016 }, end: { month: 'diciembre', year: 2020 } },
      highlights: [],
      featuredCourses: [],
    },
  ],
  training: [{ id: 'pt1', institution: 'Google', name: 'Certificación en Google Ads', date: { month: 'junio', year: 2024 } }],
  competencies: {
    languages: [{ name: 'Inglés', level: 'avanzado (C1)' }],
    software: ['Google Analytics', 'Meta Business Suite'],
    technicalKnowledge: ['SEO', 'SEM', 'Analítica web'],
    softSkills: ['Liderazgo', 'Comunicación'],
  },
};
