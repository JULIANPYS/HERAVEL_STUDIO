# Héravel Event Studio · web

Sitio web (paso 2). Páginas: Inicio `/`, Servicios `/services`, Nosotros `/about`, Contacto `/contact` (react-router). React 19 + Vite + TypeScript + Tailwind CSS v4 + i18next (inglés por defecto, botón EN/ES).

## Comandos

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/
npm run preview  # sirve dist/
```

`npm run build:preview` (solo Linux/macOS) genera `dist-preview/` con rutas por #hash para vistas previas.

## Cloudflare (Workers con archivos estáticos)

- Build command: `npm run build` · Deploy command: `npx wrangler deploy`
- `wrangler.jsonc`: sirve `dist/`, y cualquier ruta desconocida devuelve `index.html` (SPA), así /services o /blog/... cargan al recargar.
- `worker/index.ts`: atiende `/api/contact` (`functions/api/contact.ts`) y `/api/admin/invite` (`functions/api/invite.ts`).
- Variables: las `VITE_*` van en **Settings > Build > Variables** (se usan al compilar). `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CONTACT_TO_EMAIL` y `RESEND_API_KEY` y `SUPABASE_SECRET_KEY` (ambas como Secret) van en **Settings > Variables and Secrets** (las usa el Worker).
- Node: 20 o superior

## Estructura

- `src/pages/` Home, ServicesPage, AboutPage, ContactPage
- `src/components/` Header, ParallaxHero (arco que se abre al hacer scroll), ParallaxGallery, Parallax, Approach, About, Contact, Footer
- `src/useScrollFx.ts` bucle de animación (scroll + mouse) y prefers-reduced-motion
- `src/i18n/en.json`, `src/i18n/es.json` todos los textos (editar aquí)
- `public/brand/` logotipos Héravel (webp) · `public/img/` fotografías
- `public/favicon.svg`, `public/apple-touch-icon.png`

## Formulario de contacto (correo a tu Gmail)

El formulario envía a `functions/api/contact.ts` (Cloudflare Pages Function). Esa función valida, filtra spam (campo trampa + tiempo mínimo), guarda en Supabase si está configurado y envía el correo con Resend (Reply-To = el visitante).

1. Crea una cuenta gratis en https://resend.com **con tu Gmail** y crea una API key.
   Sin dominio propio, Resend solo puede enviar a la dirección de tu cuenta, que es justo lo que necesitamos.
2. En Cloudflare Pages > tu proyecto > Settings > Variables and Secrets (Production):
   - `RESEND_API_KEY` (secreto) = la API key
   - `CONTACT_TO_EMAIL` = tu Gmail
   - Opcional: `SUPABASE_URL` y `SUPABASE_ANON_KEY` para guardar copia en la tabla `contact_messages` (requiere aplicar la migración 0001).
3. Vuelve a desplegar. Prueba enviando el formulario.
4. Cuando tengas dominio: verifícalo en Resend y añade `CONTACT_FROM_EMAIL="Héravel <hola@tudominio.com>"`.

Prueba local: copia `.dev.vars.example` a `.dev.vars`, rellena y ejecuta `npx wrangler pages dev -- npm run dev`.

## Contenido administrable (todo en la base de datos)

Casi todo el contenido se edita en **`/admin`** y vive en Supabase. El código solo guarda un respaldo que se muestra si la base de datos no responde.

| Pestaña | Tabla | Se ve en |
|---|---|---|
| Mensajes | `contact_messages` (estado nuevo/leído/respondido/archivado, notas internas, origen contacto o cotización) | solo admin |
| Servicios | `site_services` | Inicio y `/services` |
| Galería | `gallery_photos` (fotos y videos) + Storage `public-assets/site/gallery/` y originales privados en `media-originals` | `/gallery` |
| Testimonios | `testimonials` (ocultos hasta publicarlos) | carrusel del Inicio |
| Blog | `blog_posts` (borrador/publicado, fecha) | `/blog`, `/blog/:slug` |
| Preguntas | `faqs` | `/faq` |
| Textos legales | `legal_pages` | `/privacy`, `/terms`, `/cookies`, `/accessibility`, `/legal-notice` |
| Datos del sitio | `site_settings` (correo, teléfono, WhatsApp, redes, razón social, dirección, textos de portada) | pie de página, Contacto, textos legales, portada |
| Precios | `quote_pricing` | `/quote` |

Las imágenes se reducen a WebP en el navegador antes de subirlas. Formato de textos largos: línea en blanco = párrafo, `## ` = subtítulo, `- ` = lista, `**negrita**`. En los textos legales, `{email}`, `{legalName}`, `{address}`, etc. se rellenan con "Datos del sitio".

## Galería: cargue masivo y caras de menores

- /admin > Galería > **Cargue masivo**: elige muchos archivos o **Subir carpeta** (la categoría se adivina por el nombre de la carpeta). Las fotos se convierten a WebP (máx. 2000 px) con miniatura de 720 px; los videos (MP4/WebM/MOV, máx. 50 MB) se suben tal cual con una portada. Los archivos repetidos se detectan por su huella (SHA-256) y se omiten.
- **Menores sin permiso** (interruptores "Aparecen menores" / "Tengo permiso"): las caras se detectan en el navegador con MediaPipe (Google; nada se envía a un servidor) y se pixelan **todas**; el original queda en el bucket privado `media-originals`. La foto queda oculta hasta que alguien pulse **Revisar caras**, corrija (tocar = dejar visible, arrastrar = cubrir una cara no detectada) y guarde.
- La base de datos hace cumplir la regla (`gallery_minors_publish_chk`): con menores y sin permiso, una foto solo se publica con el pixelado revisado y un video nunca.
- La carpeta `FOTOS/` está en `.gitignore`.

## Panel de administración `/admin`

Una sola vez:
1. Aplica en Supabase (SQL Editor), en orden: `supabase/migrations/0001_init.sql`, `0002_quote_pricing.sql`, `0003_site_content.sql`, `0004_blog_faq_legal.sql`, `0005_media_gallery.sql`.
2. Supabase > Authentication > Users > **Add user**: tu correo y una contraseña segura (marca "Auto confirm").
3. SQL Editor: `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'TU_CORREO');`
4. Supabase > Authentication > Sign In / Providers: desactiva **Allow new users to sign up** (así nadie más puede crear cuenta).
5. En Cloudflare Pages agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Project Settings > API en Supabase), además de `SUPABASE_URL` y `SUPABASE_ANON_KEY` para que la función guarde los mensajes, y vuelve a desplegar.

La seguridad está en la base de datos (RLS): el público solo lee lo publicado; solo un perfil `admin` puede crear, editar o borrar. `/admin` no aparece en el menú y está excluida de buscadores (`robots.txt` + noindex). En la vista previa hay un botón "Abrir demo" que guarda los cambios solo en la pestaña del navegador.

## Portal de clientes (`/login`, `/portal`)

El botón **Ingresar** del encabezado lleva a `/login`. Una sola puerta: si la cuenta es de administrador va a `/admin`; si es de cliente va a `/portal`.
No hay registro público: **tú das el acceso** cuando el cliente contrata.

Qué ve el cliente en `/portal` (solo su evento, lo garantiza la base de datos con RLS):
Resumen (cuenta regresiva, invitados confirmados, saldo) · Mi evento (nombres, lugar, temática) · Invitados (puestos, niños, alergias, código RSVP) · Cronograma · Música · Pagos (solo lectura).
La fecha, la hora, el tipo y el estado solo los cambias tú.

### Pasos una sola vez

1. **Base de datos:** en Supabase > SQL Editor ejecuta `supabase/migrations/0006_client_portal.sql` (después de 0001 a 0005). Se puede ejecutar dos veces sin error.
2. **Clave secreta en Cloudflare:** Workers > heraveleventstudio > Settings > Variables and Secrets > Add > tipo **Secret**, nombre `SUPABASE_SECRET_KEY`, valor = la clave `sb_secret_...` (Supabase > Project Settings > API Keys). Nunca la pongas en el código ni en git. Sirve solo para crear la cuenta del cliente desde `/admin`; si no la configuras, crea la cuenta a mano (paso de abajo).
3. **Direcciones permitidas en Supabase:** Authentication > URL Configuration. Site URL = tu dominio (p. ej. `https://heraveleventstudio.com`). En Redirect URLs agrega `https://TU-DOMINIO/portal/**` (y `http://localhost:5173/portal/**` para probar en tu PC).
4. **Registro cerrado:** Authentication > Sign In / Providers > desactiva "Allow new users to sign up". Las invitaciones siguen funcionando.
5. **Correos de Supabase (recuperar contraseña):** el correo incluido en Supabase solo envía a los miembros de tu equipo y pocos por hora. Para clientes reales configura Authentication > Emails > SMTP Settings con Resend (host `smtp.resend.com`, puerto 465, usuario `resend`, contraseña = tu API key de Resend; requiere dominio verificado en Resend).
6. Opcional: con dominio verificado en Resend y `SEND_CLIENT_COPY=1`, la invitación también se envía por correo con tu marca. Sin eso, copias el enlace y lo mandas por WhatsApp.

### Dar acceso a un cliente

`/admin` > **Clientes** > crea el evento (o elígelo) > "Invitar a un cliente" con su nombre y correo > **Invitar y dar acceso**.
Aparece un enlace personal (vence en 24 h) con botones Copiar y WhatsApp. El cliente lo abre, elige su contraseña y queda dentro de su portal.
Desde ahí mismo puedes quitar el acceso, cambiar el estado del evento o abrir "Ver el portal como el cliente".

Sin `SUPABASE_SECRET_KEY`: Supabase > Authentication > Users > Invite user (correo del cliente) y luego en `/admin` > Clientes vuelve a presionar "Invitar y dar acceso": se vincula la cuenta existente.

Archivos: `src/auth/` (sesión y rol), `src/pages/LoginPage.tsx`, `src/pages/SetPasswordPage.tsx` (enlace de invitación y de "olvidé mi contraseña"), `src/portal/` (portal), `src/admin/ClientsTab.tsx`, `functions/api/invite.ts` (Worker `/api/admin/invite`, solo admin).

## Legal y cookies

- Páginas: `/privacy`, `/terms`, `/cookies`, `/accessibility`, `/legal-notice`. Se editan en /admin > Textos legales; `src/legal/en.ts` y `es.ts` son el respaldo y la semilla de 0004 (plantillas para revisión de un abogado en Florida).
- Datos del negocio en /admin > Datos del sitio. Lo que esté vacío aparece como "pendiente".
- Banner de cookies: `src/components/CookieBanner.tsx`. Para cargar analítica en el futuro usa `onConsent('analytics', () => ...)` de `src/consent.ts`; nada opcional se carga sin consentimiento.
- Las tipografías están alojadas en el propio sitio (@fontsource), sin llamadas a Google.

## Pendiente

- Configurar Resend y las variables en Cloudflare (ver arriba).
- Rellenar en /admin > Datos del sitio: razón social LLC, correo público, redes; dirección cuando exista.
- Fotografías: generadas con IA en Figma como placeholders de estilo. Reemplazar por fotos reales de eventos cuando existan.
- Datos de contacto reales (correo, WhatsApp, Instagram) y textos legales.
- Portal de clientes listo (ver arriba). Siguiente: página pública de RSVP para invitados (las funciones ya existen en 0001).
