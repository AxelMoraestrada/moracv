import type { Metadata } from 'next';
import { LegalPage } from '@/features/landing/components/LegalPage';

export const metadata: Metadata = { title: 'Privacidad | MoraCV' };

export default function Privacidad() {
  return (
    <LegalPage title="Política de privacidad" updated="diciembre de 2026" sections={[
      { h: 'Tu CV se queda en tu navegador', p: ['Lo que escribes, o importas desde un PDF o Word, se guarda solo en tu navegador. No tenemos cuentas ni almacenamos tu CV en nuestros servidores, y los archivos .pdf y .docx se generan en tu dispositivo.'] },
      { h: 'Qué contamos', p: ['Solo medimos de forma anónima las visitas, las aperturas del editor y las descargas (formato, plantilla y puntaje ATS), junto con el puesto, las tecnologías y las habilidades blandas que eliges, para saber qué se usa más.', 'Nunca guardamos tu nombre, correo, teléfono ni el texto de tu CV. No usamos cookies de seguimiento y respetamos la opción «No rastrear» de tu navegador.', 'Por seguridad, el servidor puede usar tu dirección IP de forma temporal para limitar abusos, sin asociarla a esos datos.'] },
      { h: 'Cómo borrar tus datos', p: ['Usa «Limpiar todo» en el editor o borra los datos del sitio desde tu navegador. Si cambias de navegador o de dispositivo, tu borrador no se traslada: descarga o guarda un JSON.'] },
      { h: 'Contacto', p: ['Escríbenos a moraaxel16ing@gmail.com.'] },
    ]} />
  );
}
