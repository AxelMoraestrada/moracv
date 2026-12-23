import type { Metadata } from 'next';
import { LegalPage } from '@/features/landing/components/LegalPage';

export const metadata: Metadata = { title: 'Términos | MoraCV' };

export default function Terminos() {
  return (
    <LegalPage title="Términos de uso" updated="diciembre de 2026" sections={[
      { h: 'El servicio', p: ['MoraCV es una herramienta gratuita para crear CVs en formato Harvard y descargarlos en Word y PDF. Se ofrece «tal cual», y puede cambiar o dejar de estar disponible.'] },
      { h: 'Tu contenido', p: ['Tu CV es tuyo y tú eres responsable de que sus datos sean verdaderos. Revisa siempre el resultado, sobre todo después de importar un CV: la lectura automática puede equivocarse, y los textos sugeridos son una ayuda, no un reemplazo de tu criterio.'] },
      { h: 'Sin garantías de resultado', p: ['Seguimos buenas prácticas para los filtros ATS, pero no podemos asegurar que un CV pase un filtro concreto ni que consigas una entrevista o un empleo.'] },
      { h: 'Respaldo de tu información', p: ['Como el borrador vive en tu navegador, puede perderse si borras los datos del sitio. Descarga tu CV con frecuencia.'] },
      { h: 'Sin afiliación', p: ['MoraCV no está afiliado a la Universidad de Harvard. «Formato Harvard» es el nombre con el que se conoce un estándar de presentación de CVs.'] },
      { h: 'Contacto', p: ['Escríbenos a moraaxel16ing@gmail.com.'] },
    ]} />
  );
}
