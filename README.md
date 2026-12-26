# MoraCV

Aplicación web gratuita para crear currículums en **formato Harvard** optimizados para filtros **ATS**, pensada para el público peruano e hispanohablante. Sin cuentas ni registro: el CV se arma y se guarda en el navegador de la persona y se descarga en `.docx` y `.pdf`.

🌐 **Web en producción:** [https://moracv.vercel.app](https://moracv.vercel.app)

![CI]([URL_INSIGNIA_CI]) ![Licencia]([licencia])

> **Aviso:** MoraCV no está afiliado a la Universidad de Harvard. «Formato Harvard» es el nombre de un estándar de presentación profesional.

---

## Características principales

### Editor de CV
- **Formulario guiado por secciones** con vista previa en vivo en hoja A4.
- **Dos plantillas incluidas:**
  - *Sin experiencia* (estudiantes, prácticas, proyectos y voluntariado).
  - *Con experiencia*.
- **Motor de auto-expansión:** convierte respuestas cortas (por ejemplo, *«hice una tienda web»*) en viñetas estilo Harvard con verbo de acción y contexto, sin inventar cifras.
- **Validador ATS:** calcula un puntaje sobre 100, muestra una lista de observaciones y bloquea la descarga si faltan datos obligatorios.
- **Importación de un CV existente:** arrastra un archivo PDF, Word (`.docx`), TXT o JSON de MoraCV para repartirlo en la plantilla elegida. Funciona 100 % en el navegador (`pdfjs-dist` y `jszip`), soporta PDF de dos columnas, avisa de fechas incompletas, muestra el texto que no pudo ubicar, permite deshacer y no inventa datos.
- **Borrador automático local:** se guarda en el navegador, con opciones para exportar/importar JSON y botón *«Limpiar todo»*.
- **Exportación en `.docx` y `.pdf`:** texto seleccionable generado directamente en el navegador del usuario.

### Landing
- Diseño propio con la paleta morada del logo: cabecera *sticky* con desenfoque, *hero* con selector animado de ejemplos (sin/con experiencia), demostración animada de auto-expansión, tarjetas de beneficios, sección *«Cómo funciona»*, sección *«Formato Harvard»* con comparación visual antes/después y reglas *Evita / Mejor*, preguntas frecuentes con acordeón accesible, llamada a la acción final con las dos plantillas y pie de página con enlaces a `/privacidad` y `/terminos`.
- Animaciones con Framer Motion que respetan la preferencia de *«reducir movimiento»*.
- SEO integrado: metadatos, `robots`, `sitemap` y datos estructurados de las preguntas frecuentes.

### Panel de administración (`/login` y `/admin`)
Pensado para una sola persona administradora. Es de solo lectura salvo dos acciones de borrado:
- **Resumen:** visitas, aperturas del editor, descargas por formato y plantilla, puntaje ATS promedio, y rankings de puestos, tecnologías y habilidades.
- **Actividad mensual:** gráfica y tabla por mes, con opción de borrar un mes.
- **Mantenimiento:** tamaño de la base de datos, filas por tabla, tope de 5000 palabras clave y botón para limpiar las de un solo uso.

---

## Capturas

- Landing principal: `[capturas]`
- Editor con vista previa A4 y validador ATS: `[capturas]`
- Panel de administración: `[capturas]`

---

## Tecnologías

Monorepo gestionado con **npm workspaces** (`apps/web`, `apps/api`, `packages/shared`, `docs`):

- **Web (`apps/web`):** Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide React, `pdfmake` y `docx` (exportación), `pdfjs-dist` y `jszip` (importación).
- **API (`apps/api`):** NestJS 11, PostgreSQL (`pg`), `jose` (sesión JWT), `scrypt` (hash de contraseña), Upstash Redis opcional para límites de intentos. En desarrollo utiliza una base de datos en memoria (**PGlite**).
- **Paquete compartido (`packages/shared`):** modelo del CV, validador ATS, motor de expansión, plantillas e importador en TypeScript.
- **Pruebas:** Vitest y Testing Library, con más de 140 pruebas automatizadas (en `shared`, `web` y `api`). *Las pruebas de PDF requieren Poppler instalado.*
- **CI:** GitHub Actions en cada `push` a `main` y `develop`.

---

## Estructura del repositorio

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml           # Flujo de integración continua
├── apps/
│   ├── api/                 # Backend NestJS (events, admin, health)
│   │   └── db/
│   │       └── 001_schema.sql
│   └── web/                 # Frontend Next.js (landing, editor, login, admin, proxy /api/admin)
├── docs/
│   └── ARQUITECTURA.md      # Documentación de arquitectura
└── packages/
    └── shared/              # Modelo del CV, validador ATS, motor de expansión, plantillas e importador
