/**
 * Genera el hash de la contraseña del administrador (nunca se guarda la contraseña en texto).
 *   npm run admin:hash -w @moracv/api -- "tu-contraseña-larga"
 * Copia la línea resultante a la variable ADMIN_PASSWORD_HASH del servidor.
 */
import { hashPassword } from '../src/common/admin-auth';

const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Uso: npm run admin:hash -w @moracv/api -- "contraseña de al menos 12 caracteres"');
  process.exit(1);
}
hashPassword(pw).then((h) => console.log(`ADMIN_PASSWORD_HASH='${h}'`));
