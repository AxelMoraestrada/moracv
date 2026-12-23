# MoraCV — Arquitectura

## Alcance
- **Usuario (público):** landing `/` y creador `/builder`. Sin cuentas. Todo el armado y la exportación (DOCX/PDF) ocurren en el navegador; el borrador vive en `localStorage`, uno por plantilla.
- **Administrador:** `/admin` de solo lectura (salvo dos borrados: un mes de actividad y las palabras clave de un solo uso), con su propio layout y barra lateral (Resumen, Actividad mensual, Mantenimiento), protegido por credenciales.
- Costo operativo cero: Vercel (web), Render/Fly/Koyeb (API), Supabase o Neon (PostgreSQL), Upstash (opcional).

## Rutas
| Ruta | Vista | Acceso |
|---|---|---|
| `/` | Landing de 6 secciones; dos botones: *sin* y *con experiencia* | Público (estática) |
| `/builder` | Selector de plantilla | Público |
| `/builder?tipo=sin-experiencia` · `?tipo=con-experiencia` | Editor en vivo + hoja A4 + descargas | Público |
| `/login` | Acceso del administrador | Público |
| `/admin`, `/admin/actividad` | Panel de solo lectura | Administrador |
| `/api/admin/login`, `/api/admin/logout` | Fijan/borran la cookie de sesión (HttpOnly) | — |

Cada vista tiene su propio layout raíz (`(landing)`, `(builder)`, `(admin)`, `(auth)`), sin código compartido entre ellas.

## Plantillas
Definidas en `packages/shared/src/templates.ts` (orden, títulos, "en curso/Actualidad", límites de viñetas). Misma página A4, márgenes, Calibri y espaciados (`template-tokens.ts`).
- **Sin experiencia:** Resumen → Educación → Formación → Experiencia (prácticas/proyectos) → Competencias → Logros.
- **Con experiencia:** Resumen → Experiencia profesional (Empresa — Ciudad / Cargo | fechas, 3 a 5 viñetas cuantificables) → Educación → Formación y certificaciones → Competencias → Logros destacados.

`buildCvBlocks()` genera una lista de bloques que dibujan la vista previa HTML, el DOCX (`docx`) y el PDF (`pdfmake` + Carlito, texto vectorial): lo que ves es lo que se exporta. El motor de expansión nunca inventa cifras. El validador ATS (0–100) es consciente de la plantilla.

## Estadísticas anónimas
```
navegador ── POST /events {visit | builder | download} ──► API ──► record_event() ──► contadores
                                                                    system_metrics · monthly_metrics · keyword_stats
```
- Solo contadores atómicos (sin `COUNT(*)`, sin usuarios, sin CVs): `system_metrics`, `monthly_metrics` (mes de Lima, borrable desde el panel) y `keyword_stats` (puestos y tecnologías).
- El evento de descarga lleva: formato, plantilla, puesto, palabras clave, puntaje y si hay repositorio. Nunca datos personales. Se respeta "No rastrear".

## Acceso del administrador
1. `/login` → `POST /api/admin/login` (Next) → `POST /admin/login` (API): verifica correo + contraseña (hash scrypt, tiempo constante, 6 intentos/15 min por IP) y devuelve un JWT HS256 de 8 h.
2. Next guarda el JWT en una cookie `HttpOnly; SameSite=Strict; Secure` (en producción).
3. Barreras: `middleware.ts` → layout del servidor → el API verifica el token en cada `GET /admin/*`. Las páginas del panel son componentes de servidor: el token nunca llega al JavaScript del navegador.
4. Sin `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` y `ADMIN_JWT_SECRET` (32+ caracteres) el acceso queda cerrado.

## Estructura
```
packages/shared/src   resume.model · templates · template-tokens · cv-layout · expansion-engine · ats-validator · resume-guard
apps/web              app/(landing|builder|admin|auth)/…  app/api/admin/{login,logout}  middleware.ts
                      features/{landing,builder,admin,auth}  shared-ui/HarvardSheet  lib/{auth,admin-api,analytics}
apps/api              src/{common,infra,modules/{events,admin,health}}  db/001_schema.sql  scripts/{dev-memory,hash-password}
```
`features/*` no se importan entre sí; el builder carga `docx` y `pdfmake` solo al descargar.

## Decisiones
- **Spacing:** Word/LibreOffice/CSS usan `max(después, antes)`; el PDF replica la regla (diferencia medida contra el DOCX ≈ 4 pt por hoja).
- **PDF sin títulos huérfanos:** cada título viaja agrupado con el bloque siguiente.
- **Sin cuentas:** elimina datos personales almacenados, el login de usuarios y el rol en base de datos; el panel es un único administrador definido por variables de entorno.
- **Riesgo conocido:** `/events` es público; las cifras son orientativas.
