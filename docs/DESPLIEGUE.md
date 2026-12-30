# Despliegue de Pienso Diseño

Guía para poner el sitio en línea gastando lo mínimo. Hazla en orden: cada paso usa datos del anterior. Las opciones y límites de los proveedores cambian a menudo; antes de pagar nada, confirma en su web lo que se indica aquí.

## Resumen

| Pieza | Servicio | Coste |
| --- | --- | --- |
| Base de datos, cuentas del equipo, imágenes | Supabase, plan gratuito | 0 |
| Correos de invitación y contraseña | Tu correo de Hostinger (SMTP) | Ya lo pagas |
| Servidor del sitio | Hostinger (aplicación Node.js) o Vercel Pro | Según la opción |
| Dominio | Hostinger | Ya lo pagas |
| Evitar la pausa de Supabase | GitHub Actions | 0 |

Sobre el servidor:

- **Vercel Hobby (gratis) no sirve.** Sus condiciones lo limitan a uso personal no comercial, y Pienso Diseño vende publicidad y patrocinios.
- **Hostinger** ofrece aplicaciones Node.js (Next.js) en algunos planes. Si el tuyo la incluye, el servidor no te cuesta nada más. Es la opción A.
- **Vercel Pro** es la alternativa más cómoda si tu plan de Hostinger no la incluye o se queda corto. Es la opción B.

---

## 1. Supabase

### 1.1 Crear el proyecto

1. Entra en [supabase.com](https://supabase.com), crea una organización y un proyecto nuevo.
2. Elige la región más cercana a tus lectores.
3. Guarda la contraseña de la base de datos en tu gestor de contraseñas. La necesitas para aplicar migraciones desde tu ordenador.

### 1.2 Crear las tablas (migraciones)

Elige una de estas dos formas.

**Opción fácil, desde el navegador.** Abre *SQL Editor* y pega y ejecuta, en este orden:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_covers_and_reserved_slugs.sql`
3. `supabase/migrations/0003_security_hardening.sql`
4. `supabase/migrations/0004_rename_libros_to_tendencias.sql`
5. `supabase/migrations/0005_remove_ui_ux_and_arquitectura.sql`

Cada una debe terminar sin errores antes de pasar a la siguiente.

**Opción con la terminal, en tu ordenador:**

```bash
npx supabase login
```

```bash
npx supabase link --project-ref TU_PROJECT_ID
```

```bash
npm run db:push
```

Las migraciones crean:

- las tablas con RLS activada en todas;
- las colecciones y los programas iniciales;
- los buckets de almacenamiento (`editorial`, `downloads`, `avatars`, `sponsors` públicos y `submissions` privado);
- la búsqueda y las reglas que impiden que un autor publique sin un editor.

### 1.3 Copiar las claves

En *Project Settings → API Keys* copia:

- **Project URL**, para `NEXT_PUBLIC_SUPABASE_URL`;
- **Publishable key** (`sb_publishable_...`), para `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
- **Secret key** (`sb_secret_...`), para `SUPABASE_SECRET_KEY`.

La clave secreta salta todas las reglas de seguridad. Pégala solo en el panel del servidor. Nunca en el código, nunca en una variable `NEXT_PUBLIC_`, y nunca la compartas por chat o correo.

---

## 2. Cuentas del equipo (Supabase Auth)

### 2.1 Cerrar el registro

En *Authentication → Sign In / Providers*:

- desactiva **Allow new users to sign up**: al equipo se le invita desde el estudio;
- deja activado el proveedor **Email**.

En la configuración del proveedor **Email**, sube la **longitud mínima de contraseña** a `10`, la misma que pide el estudio. Así nadie puede poner una contraseña más corta llamando a Supabase directamente. Si el panel ofrece exigir minúsculas, mayúsculas y números, actívalo también.

### 2.2 Direcciones

En *Authentication → URL Configuration*:

- **Site URL:** `https://tudominio.com`, el mismo valor que `NEXT_PUBLIC_SITE_URL`.
- **Redirect URLs:** añade `https://tudominio.com/estudio/confirmar`.

### 2.3 Correos en español

En *Authentication → Emails → Templates*, sustituye dos plantillas por las del repositorio:

| Plantilla | Asunto | Archivo |
| --- | --- | --- |
| Invite user | Te invitamos al estudio de Pienso Diseño | `supabase/templates/invite.html` |
| Reset password | Cambia tu contraseña de Pienso Diseño | `supabase/templates/recovery.html` |

Copia el contenido entero de cada archivo en el editor de la plantilla. El enlace del botón ya apunta a `/estudio/confirmar`, la ruta que valida el enlace y lleva a elegir contraseña.

En *Authentication → Emails* (o *Providers → Email*, según la versión del panel), sube **Email OTP Expiration** a `86400` segundos. Así el enlace de invitación dura 24 horas, como dice el correo.

### 2.4 Enviar con tu correo de Hostinger (SMTP)

El correo integrado de Supabase está pensado para pruebas y permite muy pocos envíos por hora. Con tu buzón de Hostinger los correos salen desde tu dominio y sin ese límite tan bajo.

1. En hPanel, crea un buzón para los avisos del sitio, por ejemplo `hola@tudominio.com` o `no-responder@tudominio.com`.
2. En Supabase, *Authentication → Emails → SMTP Settings*, activa **Enable custom SMTP** y rellena:

| Campo | Valor |
| --- | --- |
| Sender email | el buzón que creaste |
| Sender name | Pienso Diseño |
| Host | `smtp.hostinger.com` |
| Port | `465` |
| Username | el correo completo del buzón |
| Password | la contraseña de ese buzón |

Comprueba el host y el puerto en hPanel, en la configuración del buzón. Es donde Hostinger muestra sus datos SMTP vigentes.

3. En *Authentication → Rate Limits*, revisa el límite de correos por hora. Con un equipo pequeño, el valor por defecto con SMTP propio basta.
4. Para que los correos no caigan en spam, comprueba en hPanel que el dominio tiene **SPF**, **DKIM** y **DMARC**. Hostinger suele activarlos al crear el correo; en *Emails → Configuración DNS* verás si falta alguno.

---

## 3. El servidor del sitio

El código que se publica debe estar en la rama `main` de GitHub. Si los pasos 3 a 5 siguen en ramas `claude/...`, fusiónalos primero (por ejemplo con un pull request en GitHub).

Variables de entorno para producción (detalle en `.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
NEXT_PUBLIC_SITE_URL=https://tudominio.com
NEXT_PUBLIC_CONTACT_EMAIL=hola@tudominio.com
```

Las variables `NEXT_PUBLIC_` se graban al compilar. Si cambias una después, vuelve a desplegar.

### Opción A: Hostinger (aplicación Node.js)

1. En hPanel, busca la opción de añadir un sitio como **aplicación Node.js / Web App**. Si no aparece, tu plan no la incluye: pasa a la opción B o pregunta a Hostinger qué plan la tiene.
2. Conecta tu cuenta de GitHub y elige el repositorio `PiensoDiseno`, rama `main`. Cada push a `main` vuelve a desplegar.
3. Configuración:
   - **Versión de Node:** 22 (mínimo 20.9);
   - **Comando de instalación:** `npm ci`;
   - **Comando de compilación:** `npm run build`;
   - **Comando de inicio:** `npm start`.
4. Añade las variables de entorno en el panel de la aplicación antes del primer despliegue.
5. Asigna tu dominio a la aplicación.

Notas:

- Si la compilación falla por memoria, el plan se queda corto. Prueba otra vez o pasa a la opción B.
- La caché del sitio vive en la memoria del servidor. Al reiniciarse, las primeras visitas tardan un poco más mientras se vuelve a llenar. Es normal.
- El redimensionado de imágenes de Next.js corre en tu propio servidor, sin coste por imagen.

### Opción B: Vercel Pro

1. En [vercel.com](https://vercel.com), crea un equipo con el plan **Pro** e importa el repositorio desde GitHub. Detecta Next.js solo.
2. En *Settings → Environment Variables*, añade las variables para **Production**.
3. Despliega. En *Settings → Domains*, añade `tudominio.com` y `www.tudominio.com`.
4. Vercel te dirá qué registros DNS crear. Lee la sección 4 antes de tocar el DNS.

Vercel cobra la optimización de imágenes por encima de una cuota mensual. Las subidas ya llegan reducidas (ver la sección 6). Si aun así te acercas al límite, define `IMAGE_OPTIMIZATION=off` y vuelve a desplegar.

---

## 4. Dominio y DNS (Hostinger)

- **Con la opción A,** hPanel enlaza el dominio con la aplicación; no hace falta tocar registros a mano.
- **Con la opción B,** en hPanel, *Dominios → DNS*, crea solo los registros `A` o `CNAME` que indique Vercel para `@` y `www`.

**No borres ni cambies los registros `MX`, `SPF` (TXT), `DKIM` ni `DMARC`.** Son los de tu correo: si los tocas, dejas de recibir correo y los correos del estudio no salen.

El certificado HTTPS lo emite el hosting solo, en unos minutos tras propagarse el DNS.

---

## 5. Primera cuenta de administración

Solo una vez:

1. En Supabase, *Authentication → Users → Invite user*, invita a tu propio correo.
2. Abre el correo, sigue el enlace y elige tu contraseña. Verás el aviso de que tu cuenta aún no tiene rol: es lo esperado.
3. En *SQL Editor* ejecuta, con tu correo:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'tu@correo.com');
```

4. Entra en `https://tudominio.com/estudio`. Desde la página **Equipo** ya puedes invitar a autores, editores y otros administradores sin volver al SQL.

Los roles:

| Rol | Puede |
| --- | --- |
| Autor | Escribir borradores y enviarlos a revisión |
| Editor | Además, publicar, destacar, gestionar patrocinios y revisar envíos |
| Admin | Además, invitar y cambiar roles en Equipo |

---

## 6. Imágenes

- **Al subir:** en el estudio y en "Publica tu proyecto", el navegador reduce las fotos grandes a WebP antes de enviarlas: 2560 px de lado mayor en el estudio y 3200 px en los envíos. Una foto de móvil de 8 MB suele quedar por debajo de 2 MB. Los GIF y las imágenes pequeñas se suben tal cual.
- **Al servir:** `next/image` genera en el servidor los tamaños que pide cada pantalla, en AVIF o WebP, con lazy loading en las rejillas. Solo acepta imágenes de tu propio Supabase.
- **Plan gratuito de Supabase:** el almacenamiento y la transferencia tienen cuota. Mira su consumo en *Project Settings → Usage* durante los primeros meses.
- **Fallos:** si el servidor tiene problemas con el redimensionado, `IMAGE_OPTIMIZATION=off` sirve los originales ya reducidos.

---

## 7. Que Supabase no se pause

En el plan gratuito, Supabase pausa los proyectos con poca actividad durante 7 días. Si el sitio tiene pocas visitas al principio, la caché puede hacer que la base de datos casi no reciba consultas.

El archivo `.github/workflows/supabase-keepalive.yml` hace una consulta mínima los lunes y jueves. Para activarlo:

1. En GitHub, *Settings → Secrets and variables → Actions → New repository secret*, crea:
   - `SUPABASE_URL`, con la Project URL;
   - `SUPABASE_PUBLISHABLE_KEY`, con la clave publicable.
2. En la pestaña *Actions*, abre "Mantener Supabase activo" y pulsa **Run workflow** para probarlo. Debe terminar en verde.

GitHub desactiva las tareas programadas de un repositorio sin actividad durante unos 60 días y avisa por correo. Si te llega ese aviso, reactívala desde *Actions*.

Si un día el proyecto se pausa, se restaura desde el panel de Supabase sin perder datos.

---

## 8. Seguridad: lo que ya trae el sitio y lo que te toca

Ya incluido:

- **Reglas en la base de datos (RLS) en todas las tablas.** Los visitantes solo leen lo publicado. Los autores no pueden publicar, destacar ni patrocinar. Los roles solo los cambia un admin.
- **Clave secreta solo en el servidor.** Nunca llega al navegador.
- **Formulario de envíos con límites:** 3 envíos por hora y 8 por día desde la misma conexión, y 40 por hora en total. Tipos y tamaños de archivo controlados, y subida con enlaces firmados.
- **Cabeceras de seguridad:** CSP, HSTS, protección contra clickjacking y más.
- **Enlaces validados:** todos deben empezar por `http(s)://`, también en la base de datos. Eso bloquea los enlaces `javascript:`.

Te toca:

- **Contraseñas fuertes y únicas** para Supabase, GitHub, Hostinger y tu hosting, con la verificación en dos pasos activada en esas cuatro cuentas. Quien entra en una de ellas tiene el sitio entero.
- **No compartas la clave secreta** (`sb_secret_...`). Si se filtra, en Supabase *Project Settings → API Keys* crea una nueva, cámbiala en el hosting y borra la antigua.
- **Dependencias al día.** Cada pocos meses ejecuta el comando de abajo y, si informa de vulnerabilidades, `npm audit fix`. Después vuelve a desplegar.

```bash
npm audit
```

- **Si llega spam al formulario** a pesar de los límites, se puede añadir Cloudflare Turnstile, una verificación anti-bots gratuita que necesita una cuenta de Cloudflare.

## 9. Comprobación final

Con el sitio en línea:

- [ ] La portada carga y la página de una colección muestra contenido.
- [ ] Desde el estudio, crea una publicación de prueba con portada e imagen y publícala. Aparece en la portada en menos de un minuto.
- [ ] Envía un proyecto desde "Publica tu proyecto" y verás que llega a *Envíos*.
- [ ] Invita a otro correo tuyo desde Equipo: el correo llega desde tu dominio, en español, y el enlace lleva a elegir contraseña.
- [ ] "¿Olvidaste la contraseña?" envía el correo de recuperación.
- [ ] `https://tudominio.com/rss.xml` y `https://tudominio.com/sitemap.xml` responden.
- [ ] En [Google Search Console](https://search.google.com/search-console), añade el dominio y envía el sitemap.
- [ ] Borra la publicación de prueba.

Antes de anunciar el sitio, completa la página de **Privacidad** (`src/app/(sitio)/privacidad/page.tsx`) con tu nombre o razón social y tu país, y haz que la revise alguien con conocimientos legales.

---

## 10. Mantenimiento

- **Cambios en la base de datos:** cada cambio va en una migración nueva en `supabase/migrations/` (`0003_...sql`). Aplícala como en el paso 1.2 y regenera los tipos con `npm run db:types`.
- **Copias de seguridad:** el plan gratuito no ofrece copias descargables. Haz una de vez en cuando con `npx supabase db dump -f copia.sql` y guárdala fuera del repositorio, porque contiene correos del equipo y de quienes envían proyectos.
- **Archivos sin usar:** al borrar una publicación, sus imágenes siguen en el bucket `editorial`, en la carpeta `posts/<id>`. Si el almacenamiento se llena, bórralas desde *Storage*.
