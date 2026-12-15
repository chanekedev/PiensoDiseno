-- =============================================================================
-- Pienso Diseño · 0002 (step 4: pages and studio)
-- 1. Cover size and blur placeholder on posts, so cards and the masonry grid
--    reserve the right space before the image loads (no layout shift).
-- 2. Post slugs may not take a path the site already uses: posts live at the
--    root (/<slug>), so a post called "buscar" would hide the search page.
--    Keep this list in step with reservedSlugs in src/lib/routes.ts.
-- 3. Only editors move a post into or out of published/archived.
-- =============================================================================

alter table public.posts
  add column cover_width  integer check (cover_width  between 1 and 20000),
  add column cover_height integer check (cover_height between 1 and 20000),
  add column cover_blur   text    check (char_length(cover_blur) <= 4000);

comment on column public.posts.cover_width  is 'Intrinsic width of the cover image in px, set by the studio on upload.';
comment on column public.posts.cover_height is 'Intrinsic height of the cover image in px.';
comment on column public.posts.cover_blur   is 'Tiny base64 data URL shown while the cover loads.';

alter table public.posts
  add constraint posts_slug_not_reserved check (slug not in (
    'colecciones', 'buscar', 'autores', 'publica-tu-proyecto', 'sobre', 'publicidad',
    'privacidad', 'estudio', 'api', 'componentes', 'pagina', 'rss', 'sitemap', 'robots',
    'icon', 'favicon', 'preview'
  ));

-- 3. Only editors publish. Authors write drafts and send them to review
--    (status in_review); moving a post to published or archived, or out of
--    it, is an editor's call. Edits to a post that is already published keep
--    its status and are allowed for its author.
create or replace function public.posts_guard_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.has_role('editor') then
    return new;
  end if;
  if tg_op = 'INSERT' and new.status not in ('draft', 'in_review') then
    raise exception 'Only editors can publish or archive posts' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status
     and (new.status in ('published', 'archived') or old.status in ('published', 'archived')) then
    raise exception 'Only editors can publish or archive posts' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger posts_guard_status
  before insert or update of status on public.posts
  for each row execute function public.posts_guard_status();
