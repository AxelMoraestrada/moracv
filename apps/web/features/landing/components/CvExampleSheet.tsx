import { HarvardSheet } from '@/shared-ui/HarvardSheet';
import { SAMPLE_CV, SAMPLE_CV_EXP } from '../content/sampleCv';

const ARIA = {
  sin: 'Ejemplo de CV Harvard sin experiencia de una estudiante ficticia: una sola columna, educación primero, proyecto con repositorio visible y fechas con el mes en texto.',
  con: 'Ejemplo de CV Harvard con experiencia de un profesional ficticio: experiencia profesional primero, empresa y ciudad, viñetas con resultados medibles y fechas con el mes en texto.',
};

XMLDocument

/** CV de ejemplo (datos ficticios) de una de las dos plantillas. Usa el mismo renderizador que el builder. */
export function CvExampleSheet({ kind = 'sin' }: { kind?: 'sin' | 'con' }) {
  return <HarvardSheet data={kind === 'sin' ? SAMPLE_CV : SAMPLE_CV_EXP} ariaLabel={ARIA[kind]} />;
}
