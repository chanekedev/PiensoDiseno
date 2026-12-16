# Pienso Diseño

Publicación de inspiración de diseño: proyectos, casos de estudio, inspiración diaria, tutoriales e IA aplicada al diseño. Los lectores no tienen cuenta (navegan, buscan, comparten, siguen el RSS y envían su trabajo); solo el equipo inicia sesión en `/estudio`.

Next.js 16 (App Router, Cache Components) · TypeScript estricto · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Motion · Lucide · Zustand.

## Desarrollo local

```bash
cp .env.example .env.local   # rellena las claves de Supabase
npm install
npm run dev
```

Sin claves de Supabase el sitio compila y se abre vacío, y `/componentes` muestra el sistema de componentes con contenido de ejemplo.

Comandos útiles: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:types` (regenera `src/types/database.ts` desde Supabase).

## Puesta en producción

Paso a paso en **[docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)**: Supabase (tablas, cuentas, correos en español con el SMTP de Hostinger), servidor (Hostinger u otro), dominio, primera cuenta de administración e imágenes.

## Estructura

```
brand/                     logo.svg (vectorizado), logo-source.jpg (original)
supabase/migrations/       0001 esquema, RLS, storage, búsqueda; 0002 portadas, slugs, guardia de publicación; 0003 refuerzo de seguridad
supabase/templates/        correos de invitación y recuperación (pegar en Supabase Auth)
docs/DESPLIEGUE.md         guía de puesta en producción
.github/workflows/         ping para que Supabase gratuito no se pause
src/
  proxy.ts                 refresca la sesión solo en /estudio (antes "middleware")
  app/
    globals.css            sello de Hallmark + imports de Tailwind, tokens y base
    tokens.css             tokens de marca (@theme): color, tipo, espacio, movimiento
    base.css               reglas base (capa base)
    layout.tsx             fuentes, metadatos, lang="es"
    icon.svg               favicon desde el logo
    (sitio)/               portada, colecciones, artículo, búsqueda, autor, "Publica tu proyecto", páginas fijas
    estudio/               panel del equipo: publicaciones, editor, envíos, equipo (invitaciones y roles)
    api/descargas/         cuenta las descargas y redirige al archivo
    rss.xml/ sitemap.ts    RSS, sitemap y robots
  components/
    brand/logo.tsx         monograma, hereda currentColor
    ui/ editorial/ ...     nav, footer, tarjetas, grid, lightbox, etiquetas
    feed/ reader/ studio/  listados, lector de bloques, editor
  lib/
    env.ts / env.server.ts variables de entorno (la secreta, solo en servidor)
    supabase/
      public.ts            cliente sin cookies para lecturas públicas cacheadas ('use cache')
      server.ts            cliente con sesión para el estudio (Server Components, Actions)
      browser.ts           cliente del navegador para el estudio (subidas, autoguardado)
      admin.ts             clave secreta: solo rutas de servidor validadas
    auth/staff.ts          capa de acceso: getStaffMember, requireRole
    storage.ts             buckets, rutas que la RLS espera, URLs públicas
    storage.server.ts      URLs firmadas de subida (envíos) y de revisión
    cache-tags.ts          etiquetas para revalidar al publicar
  stores/                  Zustand (lightbox)
  types/database.ts        generado desde el esquema (npm run db:types)
```

## Decisiones

- **Lecturas públicas cacheadas.** Las páginas públicas no leen cookies: usan `createPublicClient()` dentro de `'use cache'` con `cacheTag`, y el estudio llama a `updateTag()` al guardar o publicar. Las páginas se sirven como estáticas y se actualizan en cuanto el equipo publica.
- **Sesión solo en el estudio.** `proxy.ts` corre solo en `/estudio/*`; la autorización real está en `requireRole()` y en la RLS.
- **Imágenes.** El navegador reduce las fotos grandes a WebP antes de subirlas (`src/lib/images/prepare.ts`). Después, `next/image` sirve AVIF/WebP al tamaño de cada pantalla, solo desde el host de Supabase. Las rutas son uuids y no se sobrescriben, así que la caché dura un año. `IMAGE_OPTIMIZATION=off` desactiva el optimizador si el hosting lo limita.
- **Equipo.** Solo hay cuentas para el equipo. Los admins invitan y asignan roles desde `/estudio/equipo` (API admin de Supabase en el servidor); la base de datos impide que un autor publique.
- **Envíos sin cuenta.** El formulario crea el envío en el servidor y entrega URLs firmadas para que el navegador suba los archivos directo a Storage.
- **Tipos.** `src/types/database.ts` sale del esquema real; tras cambiar una migración, `npm run db:types`.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | genera los tipos de rutas y pasa `tsc` |
| `npm run lint` | ESLint |
| `npm run lint:design` | Hallmark sloplint (requiere la skill instalada) |
| `npm run db:types` / `db:types:local` | tipos de Supabase desde el proyecto remoto o local |
| `npm run db:push` | aplica las migraciones al proyecto enlazado |
