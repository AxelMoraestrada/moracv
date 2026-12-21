export const HERO = {
  title: 'MoraCV',
  description:
    'Crea tu CV en formato Harvard optimizado para filtros ATS en minutos. Responde unas breves preguntas guiadas y deja que nuestro motor redacte, expanda y estructure tu experiencia profesional bajo los estándares que buscan los reclutadores.',
  cta: 'Armar mi CV ahora',
  ctas: [
    { kind: 'sin', label: 'Crear CV Harvard sin experiencia', hint: 'Para estudiantes y recién egresados: proyectos, prácticas y repositorios.' },
    { kind: 'con', label: 'Crear CV Harvard con experiencia', hint: 'Para profesionales: cargos, logros cuantificables y certificaciones.' },
  ],
  note: 'No hay cuentas ni registro: armas y descargas tu CV directamente.',
  benefits: [
    { title: 'Formato Harvard optimizado para ATS', text: 'Una sola columna, sin tablas ni íconos que confundan a los robots.' },
    { title: 'Auto-expansión inteligente de texto', text: 'Tus respuestas cortas se convierten en viñetas completas de 2 a 3 líneas.' },
    { title: 'Descarga gratis en .docx y .pdf', text: 'El mismo CV en Word y en PDF con texto seleccionable.' },
  ],
  exampleCaption: 'Ejemplos ilustrativos con datos ficticios.',
  exampleNotes: {
    sin: ['Una sola columna, sin tablas ni íconos.', 'Fechas escritas con el mes en texto.', 'Cada proyecto con su repositorio visible.'],
    con: ['Experiencia profesional primero, con empresa y ciudad.', 'Viñetas con resultados que se pueden medir.', 'Fechas con el mes en texto y “Actualidad”.'],
  },
} as const;
