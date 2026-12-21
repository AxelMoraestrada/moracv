export const RULES = [
  {
    title: 'Una sola columna, sin tablas',
    why: 'Los ATS leen el documento de arriba abajo y de izquierda a derecha. Las tablas y columnas pueden mezclar el orden o perder texto.',
    avoid: 'Habilidades en una tabla de tres columnas con barras de nivel.',
    better: 'React | TypeScript | Git | SQL',
  },
  {
    title: 'Calibri en todo el documento',
    why: 'Una fuente estándar se lee igual en cualquier sistema. Mezclar tipografías decorativas puede desordenar la extracción del texto.',
    avoid: 'Títulos en una fuente decorativa y el cuerpo en otra.',
    better: 'Calibri en nombre, títulos y viñetas.',
  },
  {
    title: 'Verbos de acción en pasado',
    why: 'Cada viñeta cuenta algo que ya hiciste. Empezar con un verbo deja claro tu aporte y coincide con las palabras que buscan los reclutadores.',
    avoid: 'Encargado de la tienda web.',
    better: 'Desarrollé la tienda web con React y la publiqué en producción.',
  },
  {
    title: 'Fechas con el mes en texto',
    why: 'Los formatos numéricos se interpretan distinto según el país y el sistema. El mes escrito no deja dudas.',
    avoid: '03/25 – 06/25',
    better: 'marzo 2025 – junio 2025',
  },
  {
    title: 'Logros medibles cuando puedas',
    why: 'Un número vuelve concreto lo que hiciste. Si no lo conoces, no lo inventes: MoraCV te recuerda agregarlo, pero nunca lo escribe por ti.',
    avoid: 'Mejoré la página web.',
    better: 'Reduje el tiempo de carga de la página de 4 a 2 segundos.',
  },
] as const;
