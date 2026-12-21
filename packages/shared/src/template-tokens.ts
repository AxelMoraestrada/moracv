/**
 * TOKENS DE LA PLANTILLA "CV_Harvard_Sin_Experiencia.docx" (adaptada a A4 para MoraCV)
 * Extraídos del XML real (document.xml / styles.xml / numbering.xml).
 * Fuente única de verdad: tanto el exportador DOCX como el PDF los consumen.
 *
 * Unidades: twips (1/20 pt), half-points (1/2 pt) y eighth-points (1/8 pt)
 * tal como aparecen en el OOXML, para evitar errores de conversión.
 */
export const HARVARD_TOKENS = {
  templateId: 'harvard-ats-es-v1',
  lang: 'es-PE',

  page: {
    // A4 210 x 297 mm (decisión de MoraCV; la plantilla original estaba en Carta 12240 x 15840)
    widthTw: 11906,
    heightTw: 16838,
    marginTopTw: 720, // 0.50"
    marginBottomTw: 720, // 0.50"
    marginLeftTw: 900, // 0.625"
    marginRightTw: 900, // 0.625"
    headerFooter: false, // NUNCA encabezado/pie (regla ATS)
  },

  font: {
    family: 'Calibri',
    pdfEmbedFamily: 'Carlito', // métrica idéntica a Calibri y licencia libre (OFL)
  },

  // half-points: 21 = 10.5 pt
  sizeHp: { body: 21, name: 34, contact: 20, heading: 22 },

  color: { text: '000000', contact: '333333' },

  // Espaciado en twips (w:spacing)
  spacing: {
    name: { after: 60 },
    subtitle: { after: 40 },
    contact: { after: 200 },
    sectionHeading: { before: 220, after: 90 },
    paragraph: { after: 60 }, // resumen, línea de grado, org/rol, competencias
    bulletInner: { after: 40 }, // viñetas intermedias
    bulletLastOfBlock: { after: 100 }, // última viñeta de cada bloque (separa entradas)
  },

  // Línea inferior del título de sección: w:bottom single sz=6 space=2
  headingBorder: { style: 'single', sizeEighthPt: 6, spacePt: 2, color: '000000' },

  // Viñeta de numbering.xml (abstractNum 0, estilo "Párrafo de lista")
  bullet: { char: '•', leftTw: 360, hangingTw: 215 },

  // Separadores textuales (caracteres reales, no tabulaciones ni tablas)
  sep: {
    contact: '  ·  ', // entre ciudad · correo · teléfono · enlaces
    subtitle: ' · ', // puesto · formación
    dateBar: '  |  ', // "Universidad  |  marzo 2022 – en curso"
    list: ' | ', // "Java | SQL | Git"
    dateRange: ' – ', // guion largo (en dash)
    dash: '  —  ', // "Empresa  —  Ciudad, País" (plantilla con experiencia)
  },

  // Orden y títulos EXACTOS de secciones
  sections: {
    summary: 'RESUMEN PROFESIONAL',
    education: 'EDUCACIÓN',
    training: 'FORMACIÓN COMPLEMENTARIA',
    experience: 'EXPERIENCIA (PRÁCTICAS, VOLUNTARIADO O PROYECTOS)',
    competencies: 'COMPETENCIAS',
    achievements: 'LOGROS Y RECONOCIMIENTOS', // se quita el "(OPCIONAL)" al exportar
  },

  competencyLabels: {
    languages: 'Idiomas: ',
    software: 'Software y herramientas: ',
    technical: 'Conocimientos técnicos: ',
    soft: 'Habilidades blandas: ',
  },

  /**
   * Elementos de la plantilla que el exportador NO debe emitir
   * (instrucciones, guías azules y consejos finales).
   */
  stripped: {
    instructionBox: true, // los 7 primeros párrafos (gris, cursiva 9.5 pt)
    blueGuides: true, // cursiva color 2E5597 / 666666 bajo cada sección
    atsTipsSection: true, // "CONSEJOS ATS ANTES DE ENVIAR"
  },

  // Layout aproximado para el motor de auto-expansión
  layout: {
    // Ancho útil A4 ≈ 7.02" - sangría de viñeta 0.25" ≈ 6.8"; Calibri 10.5 pt ≈ 97 caracteres por línea
    charsPerBulletLine: 97,
  },
} as const;

export type HarvardTokens = typeof HARVARD_TOKENS;
