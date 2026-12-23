# MoraCV

Creador de CV en formato Harvard optimizado para ATS, con **dos plantillas**: *sin experiencia* (estudiantes y recién egresados) y *con experiencia* (profesionales). La persona escribe a la izquierda y su CV se completa en vivo a la derecha (hoja A4); descarga en **.docx** y **.pdf**.

**Qué ve cada quien**
- **Usuario:** solo la landing (`/`) y el creador de CV (`/builder`). No hay cuentas ni inicio de sesión: el borrador vive en su navegador y la exportación ocurre ahí mismo.
- **Varias personas a la vez:** cada persona arma su CV en su propio navegador, así que no hay datos compartidos entre usuarios ni carga en el servidor al editar o exportar (solo se suma un contador anónimo). Antes de descargar se **verifica** con la revisión ATS (puntaje de 0 a 100); el **PDF** es el botón principal y el Word el secundario. Si usan un equipo compartido (cabina, biblioteca), al descargar aparece "Estoy en un equipo compartido: borrar mis datos".
- **Administrador:** un panel (`/admin`), de solo lectura salvo **borrar un mes de actividad** y **limpiar palabras clave de un solo uso** (pestaña Mantenimiento: tamaño de la base y tope de palabras), con estadísticas anónimas: visitas, aperturas del editor, descargas por formato y por plantilla, puntaje ATS promedio, % con repositorio, rankings de puestos y tecnologías, y actividad por mes.

```
packages/shared   @moracv/shared: modelo ResumeData, plantillas, motor de auto-expansión, validador ATS, bloques de CV
apps/web          Next.js 14:  /  ·  /builder (selector) · /builder?tipo=sin-experiencia|con-experiencia  ·  /admin  ·  /login
apps/api          NestJS: POST /events (anónimo), POST /admin/login, GET /admin/stats, GET /admin/activity, DELETE /admin/activity/:mes, GET /admin/maintenance, DELETE /admin/keywords/low-use  +  db/001_schema.sql
docs/             ARQUITECTURA.md
```

## Importar un CV existente
En el editor, la persona arrastra su CV (**PDF, .docx, .txt o JSON**) y se reparte en los campos de la plantilla elegida. Se lee **en su navegador** (no se envía a ningún servidor). La lectura es por reglas: conviene revisar el resultado; lo que no se ubica se muestra aparte y las fechas que faltan quedan por completar. No lee fotos ni PDF escaneados, ni `.doc` antiguo.

## Probar todo en local (sin cuentas externas)

```bash
npm install
npm run dev:api            # Terminal 1: API con Postgres en memoria (los datos se pierden al detenerla)
cp apps/web/.env.example apps/web/.env.local     # Terminal 2: define ADMIN_JWT_SECRET (ver abajo) y las URLs
npm run dev                # http://localhost:3000
```

- **Solo el editor:** sin variables de entorno, `/builder` funciona 100% local (sin estadísticas ni panel).
- **Panel en desarrollo:** `npm run dev:api` crea un administrador de prueba, **solo fuera de producción**: correo `admin@moracv.local`, contraseña `moracv-admin-dev`. En `apps/web/.env.local` pon `ADMIN_JWT_SECRET=secreto-solo-para-desarrollo-local-0123456789` (es el que usa ese modo).

## Credenciales del administrador (producción)

No hay usuario ni contraseña predefinidos. Tú los defines:

1. Genera el hash de tu contraseña (mínimo 12 caracteres): `npm run admin:hash -w @moracv/api -- "tu-contraseña-larga"`
2. En el **API** define: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (la línea que imprimió el paso 1) y `ADMIN_JWT_SECRET` (32+ caracteres aleatorios).
3. En el **frontend** define el **mismo** `ADMIN_JWT_SECRET`, más `API_URL` y `NEXT_PUBLIC_API_URL`.
4. Entra a `/login`. Sin esas variables, el acceso queda **cerrado**.

## Variables de entorno

| Dónde | Variable | Para qué |
|---|---|---|
| web | `NEXT_PUBLIC_API_URL`, `API_URL` | URL del API (la primera la usa el navegador para las estadísticas; la segunda, el servidor de Next) |
| web | `ADMIN_JWT_SECRET` | Verifica la sesión del administrador (igual que en el API) |
| api | `DATABASE_URL` | PostgreSQL (Supabase/Neon, con pooler). Ejecuta antes `apps/api/db/001_schema.sql` |
| api | `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_JWT_SECRET` | Acceso del administrador |
| api | `WEB_ORIGIN` | Dominio del frontend (CORS) |
| api | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Opcional: límites de intentos y de eventos compartidos entre instancias |

## Seguridad y privacidad

- **Sesión del administrador:** cookie `HttpOnly` + `SameSite=Strict` (+ `Secure` en producción); el navegador nunca ve el token. Se verifica en el middleware, en el layout y otra vez en el API en cada lectura.
- **Contraseña:** solo se guarda un hash scrypt con sal. Login con límite de 6 intentos por IP cada 15 minutos, mensaje único para correo o contraseña incorrectos y cálculo de tiempo constante.
- **Panel de solo lectura:** el API no tiene rutas para modificar ni borrar nada.
- **Estadísticas anónimas:** solo se envía tipo de evento, plantilla, formato, puesto, palabras clave (tecnologías y habilidades), puntaje y si hay repositorio. **Nunca** nombre, correo, teléfono, enlaces ni el texto del CV; la base solo tiene contadores. Se respeta “No rastrear” y cada visita/apertura se cuenta una vez por sesión. La landing lo explica en el pie.
- **Limitación conocida:** el endpoint de eventos es público (no hay cuentas), así que alguien podría inflar las cifras; se mitiga con un límite de eventos por IP, pero las métricas son orientativas, no auditables.

## Pruebas

`npm test` ejecuta (incluye pruebas de varias personas a la vez: PDFs en paralelo sin mezclar datos y 80 eventos simultáneos que suman exactos) el paquete compartido, el frontend (editor de ambas plantillas, landing, DOCX, PDF, analítica, login, cookie, middleware, panel) y el API (con Postgres real vía PGlite). Las del PDF usan `pdftotext/pdfinfo/pdffonts` (`poppler-utils`).

## Estado

Hecho: modelo y motor, ambas plantillas, editor en vivo, DOCX y PDF, landing, API de estadísticas, acceso y panel de solo lectura.
**Sin verificar:** Postgres y Redis de producción y el despliegue (probado con sustitutos y simulaciones); revisión visual en navegadores reales; paginación real de la vista previa (hoy marca los saltos con una línea).
