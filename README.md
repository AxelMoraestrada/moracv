# MoraCV

[![CI](https://github.com/AxelMoraestrada/moracv/actions/workflows/ci.yml/badge.svg)](https://github.com/AxelMoraestrada/moracv/actions/workflows/ci.yml)

Aplicación web **gratuita** para crear CVs en **formato Harvard**, optimizados para los filtros ATS. No hay cuentas ni registro: el CV se arma y se guarda en el navegador de la persona, y se descarga en **.docx** y **.pdf**.

**Web en producción:** <https://moracv.vercel.app>

<!-- Agrega aquí una captura de la portada y otra del editor, por ejemplo:
![Portada de MoraCV](docs/img/portada.png)
![Editor de MoraCV](docs/img/editor.png)
-->

> MoraCV no está afiliado a la Universidad de Harvard. «Formato Harvard» es el nombre con el que se conoce un estándar de presentación de CVs.


# Arquitectura del Sistema
La arquitectura se organiza en **siete capas**, de la persona usuaria a la infraestructura. Lo esencial es que el **procesamiento del CV ocurre 100 % en el navegador** (capa 3): el servidor no recibe nunca el contenido del CV.

| Capa | En una frase |
|---|---|
| **1. Usuarios** | La persona que crea su CV, sin cuenta ni registro, y una única persona administradora. |
| **2. Front end** | `apps/web`: landing, editor guiado con vista previa A4, login y panel. |
| **3. Procesamiento en el navegador** | `packages/shared`: validador ATS, auto-expansión, importación y exportación a .docx y .pdf. |
| **4. Back end** | `apps/api` (NestJS 11): recibe eventos anónimos, atiende al administrador y expone `/health`. |
| **5. Autenticación y seguridad** | Cookie `HttpOnly`, JWT firmado, rutas protegidas y límite de intentos. |
| **6. Base de datos** | PostgreSQL en Supabase, solo con contadores anónimos. En desarrollo, una base en memoria. |
| **7. CI/CD y despliegue** | GitHub Actions, con la web en Vercel y la API en Render. |

> Haz clic en la imagen para verla a tamaño completo.
<img width="864" height="1152" alt="image" src="https://github.com/user-attachments/assets/f6a4355b-dc64-4a38-9be8-87943b46cdb0" />


# Flujo Operativo
El flujo sigue el recorrido de una persona, **de la landing a la descarga**, y termina con el análisis anónimo que ve el administrador. Los pasos 2 al 6 ocurren por completo en el navegador.

1. **Landing:** explora los ejemplos y elige la plantilla.
2. **Crear o importar:** completa el formulario o arrastra un CV existente.
3. **Auto-expansión:** las frases cortas se convierten en viñetas estilo Harvard.
4. **Validador ATS:** puntaje sobre 100 y observaciones; bloquea la descarga si faltan datos.
5. **Vista previa A4:** el CV se ve en vivo y se guarda como borrador local.
6. **Descarga:** archivos `.docx` y `.pdf` con texto seleccionable.
7. **Analítica anónima:** se cuentan visitas y descargas, sin datos personales.
8. **Panel de administración:** resumen, actividad mensual y mantenimiento.

**Privacidad por diseño:** el contenido del CV nunca se almacena en ningún servidor.
<img width="1344" height="756" alt="image" src="https://github.com/user-attachments/assets/c3900496-a583-43a1-8dad-c128b098e582" />

**Editor**

- Dos plantillas: **sin experiencia** (estudiantes, prácticas, proyectos, voluntariado) y **con experiencia**.
- Formulario guiado por secciones, con vista previa en vivo en hoja A4.
- **Auto-expansión de texto:** convierte respuestas cortas (por ejemplo, «hice una tienda web») en viñetas estilo Harvard, con verbo de acción y contexto. No inventa cifras.
- **Validador ATS** con puntaje sobre 100 y observaciones. Si faltan datos obligatorios, bloquea la descarga.
- **Importación de un CV existente:** se arrastra un PDF, Word (.docx), TXT o JSON de MoraCV y se reparte en la plantilla elegida. Se lee por completo en el navegador, soporta PDF de dos columnas, avisa de las fechas incompletas, muestra el texto que no pudo ubicar y permite deshacer.
- Borrador guardado automáticamente en el navegador, con exportación e importación en JSON y botón «Limpiar todo».
- Descarga en **.docx** y **.pdf** con texto seleccionable, generados en el dispositivo de quien lo usa.

**Landing**

- Paleta morada basada en el logo, cabecera sticky y selector animado de ejemplos.
- Demostración animada de la auto-expansión, sección «Cómo funciona» y comparación visual antes/después del formato Harvard.
- Preguntas frecuentes con acordeón accesible, páginas `/privacidad` y `/terminos`.
- Animaciones con Framer Motion que respetan la opción «reducir movimiento» del sistema.
- SEO: metadatos, `robots`, `sitemap` y datos estructurados de las preguntas frecuentes.

**Panel de administración** (`/login` y `/admin`, para una sola persona)

- **Resumen:** visitas, aperturas del editor, descargas por formato y plantilla, puntaje ATS promedio y rankings de puestos, tecnologías y habilidades.
- **Actividad mensual:** gráfica y tabla por mes, con opción de borrar un mes.
- **Mantenimiento:** tamaño de la base, filas por tabla, uso del tope de palabras clave y limpieza de las que solo se usaron una vez.
- Es de solo lectura, salvo esos dos borrados.

## Privacidad

- El CV **nunca sale del navegador**. No se almacena en ningún servidor.
- Se cuentan, de forma anónima, las visitas, las aperturas del editor y las descargas (formato, plantilla y puntaje ATS), junto con el puesto, las tecnologías y las habilidades blandas elegidas.
- **Nunca** se guardan nombres, correos, teléfonos ni el texto del CV.
- No hay cookies de seguimiento y se respeta la opción «No rastrear».

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Web | Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide React |
| Exportación | pdfmake (PDF) y docx (Word) |
| Importación | pdfjs-dist (PDF) y jszip (Word) |
| API | NestJS 11, PostgreSQL (`pg`), `jose` (sesión JWT), scrypt, Upstash Redis (opcional) |
| Compartido | TypeScript: modelo del CV, validador ATS, motor de expansión, plantillas e importador |
| Pruebas | Vitest y Testing Library (más de 130 pruebas automatizadas) |
| CI | GitHub Actions |
| Despliegue | Vercel (web), Render (API) y Supabase (base de datos) |

## Estructura del repositorio

```text
moracv/
├── apps/
│   ├── web/        Next.js: landing, editor, login, panel y rutas /api/admin
│   └── api/        NestJS: eventos, administración, health y db/001_schema.sql
├── packages/
│   └── shared/     Lógica compartida: modelo, validador ATS, expansión, importador
├── docs/           Arquitectura (ARQUITECTURA.md)
└── .github/        Flujo de CI
```

## Ejecución local

Requisitos: **Node.js 20 o superior**.

```bash
npm install
cp apps/web/.env.example apps/web/.env.local
```

Después, en dos terminales:

```bash
npm run dev:api    # API con base de datos en memoria
npm run dev        # Web en http://localhost:3000
```

En local, la API usa una base en memoria y un administrador de desarrollo; no hace falta configurar PostgreSQL.

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta todas las pruebas |
| `npm run typecheck` | Revisa los tipos |
| `npm run build` | Compila la web |
| `npm run admin:hash -w @moracv/api -- "contraseña"` | Genera el hash de la contraseña de administrador |

Las pruebas de generación de PDF necesitan **Poppler** instalado (`pdftotext`, `pdfinfo`, `pdffonts` y `pdfimages`). En el CI de GitHub ya viene incluido.

## Variables de entorno

Nunca subas valores reales al repositorio. Los archivos `.env` están ignorados por Git.

**API**

| Variable | Uso |
|---|---|
| `PORT` | Puerto del servidor |
| `NODE_ENV` | `production` en producción |
| `WEB_ORIGIN` | Dirección de la web (única permitida por CORS) |
| `DATABASE_URL` | Conexión a PostgreSQL |
| `ADMIN_EMAIL` | Correo de la persona administradora |
| `ADMIN_PASSWORD_HASH` | Hash scrypt de su contraseña |
| `ADMIN_JWT_SECRET` | Secreto de la sesión (mínimo 32 caracteres, igual que en la web) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Opcionales: límites de intentos compartidos |

En producción, la API **no arranca** si falta alguna variable obligatoria o si es insegura.

**Web**

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_API_URL` | Dirección de la API, para el navegador |
| `API_URL` | Dirección de la API, para el servidor de Next.js |
| `ADMIN_JWT_SECRET` | El mismo secreto que usa la API |
| `NEXT_PUBLIC_SITE_URL` | Dirección pública de la web (SEO y sitemap) |

## Pruebas e integración continua

El flujo `.github/workflows/ci.yml` se ejecuta en cada `push` a `main` y a `develop`:

1. `npm ci`
2. Compilación del paquete compartido
3. Revisión de tipos
4. Pruebas
5. Compilación de la web y de la API

## Flujo de ramas

| Rama | Uso |
|---|---|
| `main` | Producción. Protegida: solo recibe cambios por *pull request* |
| `develop` | Preproducción |
| `feature/*` | Un cambio por rama, que se une a `develop` |

Cada rama `feature/*` parte de `develop` y vuelve a ella. Cuando `develop` está estable y con el CI en verde, se une a `main` mediante un *pull request*.

## Despliegue

El orden es: base de datos, API y web. Al final se ajusta `WEB_ORIGIN` con la dirección real de la web.

1. **Base de datos (Supabase):** ejecutar `apps/api/db/001_schema.sql` en el editor SQL y usar la conexión *Transaction pooler* (puerto 6543).
2. **API (Render, Web Service):**
   - Build: `npm ci --include=dev && npm run build:shared && npm run build -w @moracv/api`
   - Start: `npm run start -w @moracv/api`
   - Health check: `/health`
3. **Web (Vercel):**
   - Root Directory: `apps/web`
   - Build Command: `cd ../.. && npm run build`
   - Node.js 20

## Seguridad

- Sesión de administrador con cookie `HttpOnly`, `SameSite=Strict` y `Secure`, y JWT firmado.
- Contraseña guardada con scrypt.
- Límite de intentos de acceso y de eventos por IP.
- CORS limitado a un solo origen.
- Cabeceras de seguridad: `X-Frame-Options`, `nosniff`, HSTS, `Referrer-Policy` y `Permissions-Policy`.
- Verificación de la sesión en el *middleware* y en el *layout* del panel.
- Validación de la configuración al arrancar en producción.

## Limitaciones conocidas

- El importador funciona por reglas y **puede equivocarse**: conviene revisar el resultado. No lee fotos, PDF escaneados ni archivos `.doc` antiguos.
- Con el plan gratuito de Render, la API se duerme tras 15 minutos sin uso. La primera petición puede tardar cerca de un minuto y esa visita puede no contarse.
- MoraCV sigue buenas prácticas para los filtros ATS, pero **no garantiza** que un CV pase un filtro concreto.

## Contribuir

1. Crea una rama desde `develop`: `git switch -c feature/nombre`.
2. Haz tus cambios y ejecuta `npm test`.
3. Abre un *pull request* hacia `develop`.

## Contacto

[correo de contacto]

## Licencia

[Por definir]
