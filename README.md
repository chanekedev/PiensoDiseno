# Pienso Diseño

Publicación de inspiración de diseño: proyectos, casos de estudio, inspiración diaria, tutoriales e IA aplicada al diseño. Los lectores no tienen cuenta (navegan, buscan, comparten, siguen el RSS, se suscriben a la newsletter y envían su trabajo); solo el equipo inicia sesión en `/estudio`.

Next.js 16 (App Router, Cache Components) · TypeScript estricto · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Motion · Lucide · Zustand.

## Puesta en marcha

```bash
cp .env.example .env.local   # rellena las claves de Supabase
npm install
npx supabase link --project-ref <id>
npm run db:push              # aplica supabase/migrations
npm run db:types             # regenera src/types/database.ts
npm run dev
```

Primer admin (una vez, en el SQL editor de Supabase):

```sql
update public.profiles set role = 'admin' where id = '<uuid del usuario>';
```

En Supabase Auth, desactiva el registro público: al equipo se le invita.

## Estructura

```
brand/                     logo.svg (vectorizado), logo-source.jpg (original)
supabase/migrations/       0001_init.sql: esquema, RLS, storage, búsqueda
src/
  proxy.ts                 refresca la sesión solo en /estudio (antes "middleware")
  app/
    globals.css            sello de Hallmark + imports de Tailwind, tokens y base
    tokens.css             tokens de marca (@theme): color, tipo, espacio, movimiento
    base.css               reglas base (capa base)
    layout.tsx             fuentes, metadatos, lang="es"
    icon.svg               favicon desde el logo
    (sitio)/               paso 4: portada, colecciones, artículo, búsqueda, autor, "Publica tu proyecto"
    estudio/               paso 4: panel del equipo (borradores, programación, galerías, SEO, envíos)
    api/                   paso 5: newsletter, envíos, revalidación
    rss.xml/ sitemap.ts    paso 4
  components/
    brand/logo.tsx         monograma, hereda currentColor
    ui/ editorial/ ...     paso 3: nav, footer, tarjetas, grid, lightbox, etiquetas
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
  stores/                  paso 3: Zustand (lightbox, progreso de lectura, filtros)
  types/database.ts        generado desde el esquema (npm run db:types)
```

## Decisiones

- **Lecturas públicas cacheadas.** Las páginas públicas no leen cookies: usan `createPublicClient()` dentro de `'use cache'` con `cacheTag`, y el estudio llama a `revalidateTag(tag, "max")` al publicar. Las páginas se sirven como estáticas y se actualizan en cuanto el equipo publica.
- **Sesión solo en el estudio.** `proxy.ts` corre solo en `/estudio/*`; la autorización real está en `requireRole()` y en la RLS.
- **Imágenes.** `next/image` con el optimizador de Next (AVIF/WebP) y solo el host de Supabase permitido. Las rutas son uuids y no se sobrescriben, así que la caché dura un año.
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
