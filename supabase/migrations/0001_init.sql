-- =============================================================================
-- Pienso Diseño · 0001_init.sql
-- Design inspiration publication. Readers have no accounts: they browse
-- collections, search, share, follow the RSS, subscribe to the newsletter and
-- send their work through the public "Publica tu proyecto" form. Only the
-- team signs in.
--
-- Staff roles (enum order matters, see public.has_role):
--   author < editor < admin
--   author : writes and publishes their own posts
--   editor : edits any post, curates featured posts, reviews submissions
--   admin  : everything above, plus team roles, sponsors and the newsletter list
--   (null) : a signed-in account with no role has no access at all
--
-- Public writes (submissions, newsletter sign-ups) never touch the database
-- from the browser: a Next.js server route validates them, rate-limits, checks
-- a captcha and writes with the service role. RLS therefore gives anon read
-- access to published content only.
--
-- Publishing: a post is public when status = 'published' and
-- published_at <= now(). A future published_at schedules it; no cron needed.
--
-- Supabase CLI runs each migration inside a transaction.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. Extensions and text search
-- -----------------------------------------------------------------------------
create extension if not exists citext   with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm  with schema extensions;

-- Spanish stemming that ignores accents: "tipografia" finds "tipografía".
create text search configuration public.pd_spanish ( copy = pg_catalog.spanish );
alter text search configuration public.pd_spanish
  alter mapping for hword, hword_part, word
  with extensions.unaccent, spanish_stem;

-- Unstemmed twin for as-you-type prefixes: "identi" must reach "identidad",
-- which spanish_stem stores as "ident".
create text search configuration public.pd_simple ( copy = pg_catalog.simple );
alter text search configuration public.pd_simple
  alter mapping for hword, hword_part, word
  with extensions.unaccent, simple;


-- -----------------------------------------------------------------------------
-- 1. Enums
-- -----------------------------------------------------------------------------
create type public.app_role          as enum ('author', 'editor', 'admin');
create type public.post_type         as enum ('project', 'case_study', 'roundup', 'tutorial', 'article', 'interview');
create type public.post_status       as enum ('draft', 'in_review', 'published', 'archived');
create type public.submission_status as enum ('new', 'in_review', 'accepted', 'declined', 'published');
create type public.subscriber_status as enum ('pending', 'confirmed', 'unsubscribed');
create type public.media_kind        as enum ('image', 'video');
create type public.ad_slot           as enum ('home', 'article');

comment on type public.post_type is
  'project: a studio''s work shown in a long image stack · case_study: the same with the process told · '
  'roundup: daily inspiration, many authors in one post · tutorial · article: news, tools, books, opinion · interview';


-- -----------------------------------------------------------------------------
-- 2. Generic helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Returns null instead of raising when the text is not a uuid (storage paths).
create or replace function public.try_uuid(p text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;


-- -----------------------------------------------------------------------------
-- 3. Team profiles
-- -----------------------------------------------------------------------------
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  username       extensions.citext not null unique
                   check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name   text not null default '' check (char_length(display_name) <= 80),
  bio            text check (char_length(bio) <= 600),
  avatar_path    text,
  website_url    text check (website_url   ~* '^https?://'),
  behance_url    text check (behance_url   ~* '^https?://'),
  instagram_url  text check (instagram_url ~* '^https?://'),
  role           public.app_role,          -- null: no access until an admin assigns one
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.profiles is 'Team members (authors, editors, admins). Public author pages read display fields only.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- 4. Role helpers (security definer: they read profiles without tripping RLS)
-- -----------------------------------------------------------------------------
create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

-- True when the caller's role is at least p_min. Anonymous or roleless: false.
create or replace function public.has_role(p_min public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() >= p_min, false);
$$;

-- Every new auth user gets a profile with no role. Public sign-ups stay
-- disabled in Supabase Auth; the team is invited.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
begin
  base := left(regexp_replace(lower(split_part(coalesce(new.email, ''), '@', 1)), '[^a-z0-9_]', '', 'g'), 20);
  if char_length(base) < 3 then
    base := 'user';
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    base || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins change roles. Service role and SQL (no auth.uid()) may, so the
-- first admin is bootstrapped with: update public.profiles set role = 'admin' where id = '...';
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.has_role('admin') then
    raise exception 'Only an admin can change roles' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();


-- -----------------------------------------------------------------------------
-- 5. Taxonomy
--   tags: free tags on posts; the ones with is_collection = true are the
--         collections in the navigation (a post sits in several).
--   software: the tool filter (Illustrator, Figma, Midjourney...).
-- -----------------------------------------------------------------------------
create table public.tags (
  id             bigint generated always as identity primary key,
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null check (char_length(name) between 1 and 60),
  description    text check (char_length(description) <= 300),
  is_collection  boolean not null default false,
  sort_order     smallint not null default 0,
  created_at     timestamptz not null default now()
);
create index tags_collections_idx on public.tags (sort_order) where is_collection;

create table public.software (
  id          smallint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null unique,
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now()
);

insert into public.tags (slug, name, is_collection, sort_order) values
  ('branding',            'Branding',                true,  1),
  ('logos',               'Logos',                   true,  2),
  ('tipografia',          'Tipografía',              true,  3),
  ('packaging',           'Packaging',               true,  4),
  ('diseno-editorial',    'Diseño editorial',        true,  5),
  ('diseno-grafico',      'Diseño gráfico',          true,  6),
  ('ilustracion',         'Ilustración',             true,  7),
  ('ia-diseno-generativo','IA y diseño generativo',  true,  8),
  ('3d',                  '3D',                      true,  9),
  ('motion',              'Motion',                  true, 10),
  ('fotografia',          'Fotografía',              true, 11),
  ('ui-ux',               'UI/UX',                   true, 12),
  ('diseno-web',          'Diseño web',              true, 13),
  ('arte',                'Arte',                    true, 14),
  ('arquitectura',        'Arquitectura',            true, 15),
  ('tutoriales',          'Tutoriales',              true, 16),
  ('libros',              'Libros',                  true, 17);

insert into public.software (slug, name, sort_order) values
  ('illustrator', 'Illustrator', 1),
  ('photoshop',   'Photoshop',   2),
  ('figma',       'Figma',       3),
  ('midjourney',  'Midjourney',  4),
  ('comfyui',     'ComfyUI',     5),
  ('blender',     'Blender',     6);


-- -----------------------------------------------------------------------------
-- 6. Sponsors (disclosed sponsored posts and the two ad slots)
-- -----------------------------------------------------------------------------
create table public.sponsors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 120),
  url         text not null check (url ~* '^https?://'),
  created_at  timestamptz not null default now()
);

create table public.ad_placements (
  id          uuid primary key default gen_random_uuid(),
  sponsor_id  uuid not null references public.sponsors (id) on delete cascade,
  slot        public.ad_slot not null,
  image_path  text not null,
  image_alt   text not null check (char_length(btrim(image_alt)) > 0),
  headline    text check (char_length(headline) <= 80),
  body        text check (char_length(body) <= 200),
  target_url  text not null check (target_url ~* '^https?://'),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  created_at  timestamptz not null default now(),
  constraint ad_placements_window check (ends_at > starts_at)
);
create index ad_placements_live_idx on public.ad_placements (slot, starts_at, ends_at);


-- -----------------------------------------------------------------------------
-- 7. Posts
-- -----------------------------------------------------------------------------
create table public.posts (
  id               uuid primary key default gen_random_uuid(),
  type             public.post_type   not null default 'project',
  status           public.post_status not null default 'draft',
  title            text not null check (char_length(title) between 1 and 200),
  slug             text not null unique
                     check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  dek              text check (char_length(dek) <= 400),
  author_id        uuid not null references public.profiles (id) on delete restrict,
  cover_path       text,
  cover_alt        text,
  body             jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  body_text        text not null default '',
  reading_minutes  smallint not null default 1,
  source_name      text check (char_length(source_name) <= 120),      -- "Pentagram", "Behance"
  source_url       text check (source_url ~* '^https?://'),          -- "See the full project"
  is_featured      boolean not null default false,
  featured_rank    smallint check (featured_rank > 0),
  sponsor_id       uuid references public.sponsors (id) on delete set null,   -- set = sponsored, disclosed on the page
  published_at     timestamptz,
  seo_title        text check (char_length(seo_title) <= 70),
  seo_description  text check (char_length(seo_description) <= 170),
  og_image_path    text,
  canonical_url    text check (canonical_url ~* '^https?://'),
  noindex          boolean not null default false,
  submission_id    uuid,   -- FK added once submissions exists
  search_vector    tsvector,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint posts_cover_alt_required
    check (cover_path is null or char_length(btrim(coalesce(cover_alt, ''))) > 0),
  constraint posts_published_has_date
    check (status <> 'published' or published_at is not null),
  constraint posts_body_is_doc
    check (jsonb_typeof(body) = 'object')
);
comment on column public.posts.body      is 'Block document (Tiptap/ProseMirror JSON).';
comment on column public.posts.body_text is 'Plain text extracted from body by trigger; feeds search and reading time.';

create index posts_public_feed_idx on public.posts (published_at desc) where status = 'published';
create index posts_type_feed_idx   on public.posts (type, published_at desc) where status = 'published';
create index posts_featured_idx    on public.posts (featured_rank nulls last, published_at desc)
  where status = 'published' and is_featured;
create index posts_author_idx      on public.posts (author_id, updated_at desc);
create index posts_status_idx      on public.posts (status, updated_at desc);
create index posts_sponsor_idx     on public.posts (sponsor_id) where sponsor_id is not null;
create index posts_search_idx      on public.posts using gin (search_vector);
create index posts_title_trgm_idx  on public.posts using gin (title extensions.gin_trgm_ops);

create table public.post_tags (
  post_id  uuid   not null references public.posts (id) on delete cascade,
  tag_id   bigint not null references public.tags (id)  on delete cascade,
  primary key (post_id, tag_id)
);
create index post_tags_tag_idx on public.post_tags (tag_id, post_id);

create table public.post_software (
  post_id      uuid     not null references public.posts (id)    on delete cascade,
  software_id  smallint not null references public.software (id) on delete cascade,
  primary key (post_id, software_id)
);
create index post_software_software_idx on public.post_software (software_id, post_id);

-- The image stack and galleries. Alt text is mandatory.
create table public.post_media (
  id              uuid primary key default gen_random_uuid(),
  post_id         uuid not null references public.posts (id) on delete cascade,
  kind            public.media_kind not null default 'image',
  storage_path    text not null,
  alt_text        text not null check (char_length(btrim(alt_text)) > 0),
  caption         text check (char_length(caption) <= 500),
  credit          text check (char_length(credit) <= 200),
  width           integer check (width > 0),
  height          integer check (height > 0),
  dominant_color  text check (dominant_color ~ '^#[0-9a-fA-F]{6}$'),
  blur_data_url   text check (char_length(blur_data_url) <= 2048),
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now()
);
create index post_media_post_idx on public.post_media (post_id, sort_order);

-- Who made the work: studios, designers, photographers. A roundup has many.
create table public.post_credits (
  id             uuid primary key default gen_random_uuid(),
  post_id        uuid not null references public.posts (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 120),
  credit_role    text check (char_length(credit_role) <= 120),
  portfolio_url  text check (portfolio_url ~* '^https?://'),
  behance_url    text check (behance_url   ~* '^https?://'),
  instagram_url  text check (instagram_url ~* '^https?://'),
  sort_order     integer not null default 0
);
create index post_credits_post_idx on public.post_credits (post_id, sort_order);

-- Freebies for tutorials: brushes, prompt sheets, source files. Public.
create table public.post_attachments (
  id              uuid primary key default gen_random_uuid(),
  post_id         uuid not null references public.posts (id) on delete cascade,
  storage_path    text not null unique,
  file_name       text not null,
  mime_type       text,
  size_bytes      bigint check (size_bytes >= 0),
  description     text check (char_length(description) <= 300),
  download_count  integer not null default 0,
  created_at      timestamptz not null default now()
);
create index post_attachments_post_idx on public.post_attachments (post_id);


-- -----------------------------------------------------------------------------
-- 8. Post helpers, search vector and reading time
-- -----------------------------------------------------------------------------
create or replace function public.post_is_visible(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts p
    where p.id = p_post_id
      and p.status = 'published'
      and p.published_at <= now()
  );
$$;

create or replace function public.can_edit_post(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('editor')
      or exists (
           select 1 from public.posts p
           where p.id = p_post_id
             and p.author_id = auth.uid()
             and public.has_role('author')
         );
$$;

-- Every string under a "text" key in the block document.
create or replace function public.block_text(doc jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(string_agg(t #>> '{}', ' '), '')
  from jsonb_path_query(doc, 'strict $.**.text ? (@.type() == "string")') as t;
$$;

create or replace function public.post_search_vector(
  p_post_id uuid, p_title text, p_dek text, p_body_text text
)
returns tsvector
language sql
stable
set search_path = ''
as $$
  with src as (
    select
      coalesce(p_title, '') as title,
      coalesce(p_dek, '')   as dek,
      coalesce((select string_agg(t.name, ' ')
                from public.post_tags pt join public.tags t on t.id = pt.tag_id
                where pt.post_id = p_post_id), '')
      || ' ' ||
      coalesce((select string_agg(s.name, ' ')
                from public.post_software ps join public.software s on s.id = ps.software_id
                where ps.post_id = p_post_id), '')
      || ' ' ||
      coalesce((select string_agg(c.name, ' ')
                from public.post_credits c
                where c.post_id = p_post_id), '') as taxo,
      left(coalesce(p_body_text, ''), 200000) as body
  )
  -- Stemmed lexemes (whole-word search) plus unstemmed ones (prefix search).
  select setweight(to_tsvector('public.pd_spanish', title), 'A')
      || setweight(to_tsvector('public.pd_simple',  title), 'A')
      || setweight(to_tsvector('public.pd_spanish', dek || ' ' || taxo), 'B')
      || setweight(to_tsvector('public.pd_simple',  dek || ' ' || taxo), 'B')
      || setweight(to_tsvector('public.pd_spanish', body), 'C')
      || setweight(to_tsvector('public.pd_simple',  body), 'C')
  from src;
$$;

create or replace function public.posts_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  words   integer;
  images  integer;
begin
  -- Featured curation and sponsorship are for editors and admins.
  if auth.uid() is not null and not public.has_role('editor') then
    if tg_op = 'INSERT' then
      new.is_featured   := false;
      new.featured_rank := null;
      new.sponsor_id    := null;
    elsif new.is_featured   is distinct from old.is_featured
       or new.featured_rank is distinct from old.featured_rank
       or new.sponsor_id    is distinct from old.sponsor_id then
      raise exception 'Only editors can change featured or sponsored status' using errcode = '42501';
    end if;
  end if;

  -- Publishing requires alt text on every image in the body.
  if new.status = 'published' and jsonb_path_exists(new.body,
       'strict $.** ? (@.type == "image" && (!exists(@.attrs.alt) || @.attrs.alt == null || @.attrs.alt == ""))') then
    raise exception 'Every image needs alt text before publishing' using errcode = '23514';
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  new.body_text := public.block_text(new.body);

  words  := coalesce(array_length(regexp_split_to_array(btrim(new.body_text), '\s+'), 1), 0);
  images := jsonb_array_length(jsonb_path_query_array(new.body,
              'strict $.**.type ? (@ == "image" || @ == "beforeAfter")'));
  new.reading_minutes := greatest(1, ceil(words / 220.0 + images * 10 / 60.0))::smallint;

  new.search_vector := public.post_search_vector(new.id, new.title, new.dek, new.body_text);
  return new;
end;
$$;

create trigger posts_before_write
  before insert or update on public.posts
  for each row execute function public.posts_before_write();

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- Tag, software and credit changes refresh the parent post's search vector.
create or replace function public.refresh_post_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.post_id, old.post_id);
begin
  update public.posts p
     set search_vector = public.post_search_vector(p.id, p.title, p.dek, p.body_text)
   where p.id = pid;
  return null;
end;
$$;

create trigger post_tags_refresh_search
  after insert or delete on public.post_tags
  for each row execute function public.refresh_post_search();

create trigger post_software_refresh_search
  after insert or delete on public.post_software
  for each row execute function public.refresh_post_search();

create trigger post_credits_refresh_search
  after insert or update or delete on public.post_credits
  for each row execute function public.refresh_post_search();

-- Renaming a tag refreshes every post that carries it.
create or replace function public.refresh_tag_posts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    update public.posts p
       set search_vector = public.post_search_vector(p.id, p.title, p.dek, p.body_text)
     where p.id in (select pt.post_id from public.post_tags pt where pt.tag_id = new.id);
  end if;
  return null;
end;
$$;

create trigger tags_refresh_posts
  after update on public.tags
  for each row execute function public.refresh_tag_posts();


-- -----------------------------------------------------------------------------
-- 9. Submissions ("Publica tu proyecto"), written by the server route only
-- -----------------------------------------------------------------------------
create table public.submissions (
  id                 uuid primary key default gen_random_uuid(),
  contact_name       text not null check (char_length(contact_name) between 1 and 120),
  contact_email      extensions.citext not null check (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  studio_name        text check (char_length(studio_name) <= 120),
  title              text not null check (char_length(title) between 1 and 200),
  summary            text not null check (char_length(summary) between 1 and 4000),
  project_url        text not null check (project_url ~* '^https?://'),   -- Behance, portfolio or case page
  credits            jsonb not null default '[]'::jsonb check (jsonb_typeof(credits) = 'array'),
  tag_ids            bigint[]   not null default '{}',
  software_ids       smallint[] not null default '{}',
  rights_confirmed   boolean not null check (rights_confirmed),   -- "I made this or may share it"
  status             public.submission_status not null default 'new',
  editor_notes       text check (char_length(editor_notes) <= 4000),
  reviewed_by        uuid references public.profiles (id) on delete set null,
  reviewed_at        timestamptz,
  published_post_id  uuid references public.posts (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
comment on column public.submissions.credits is 'Array of {name, role, url} for everyone credited on the project.';

create index submissions_queue_idx on public.submissions (status, created_at);
create index submissions_email_idx on public.submissions (contact_email);

alter table public.posts
  add constraint posts_submission_fk
  foreign key (submission_id) references public.submissions (id) on delete set null;
create index posts_submission_idx on public.posts (submission_id) where submission_id is not null;

create trigger submissions_set_updated_at
  before update on public.submissions
  for each row execute function public.set_updated_at();

create or replace function public.submissions_track_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.reviewed_by := coalesce(auth.uid(), new.reviewed_by);
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

create trigger submissions_track_review
  before update on public.submissions
  for each row execute function public.submissions_track_review();

create table public.submission_media (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references public.submissions (id) on delete cascade,
  storage_path   text not null unique,
  alt_text       text not null check (char_length(btrim(alt_text)) > 0),
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now()
);
create index submission_media_submission_idx on public.submission_media (submission_id, sort_order);


-- -----------------------------------------------------------------------------
-- 10. Newsletter (local mirror of the provider; written by the server route)
-- -----------------------------------------------------------------------------
create table public.newsletter_subscribers (
  id                   uuid primary key default gen_random_uuid(),
  email                extensions.citext not null unique
                         check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status               public.subscriber_status not null default 'pending',
  source               text check (char_length(source) <= 60),
  confirm_token        uuid not null default gen_random_uuid(),
  provider_contact_id  text,
  confirmed_at         timestamptz,
  unsubscribed_at      timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create trigger newsletter_set_updated_at
  before update on public.newsletter_subscribers
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- 11. Row-Level Security
-- (select ...) wrappers let Postgres evaluate the helper once per query.
-- -----------------------------------------------------------------------------
alter table public.profiles               enable row level security;
alter table public.tags                   enable row level security;
alter table public.software               enable row level security;
alter table public.sponsors               enable row level security;
alter table public.ad_placements          enable row level security;
alter table public.posts                  enable row level security;
alter table public.post_tags              enable row level security;
alter table public.post_software          enable row level security;
alter table public.post_media             enable row level security;
alter table public.post_credits           enable row level security;
alter table public.post_attachments       enable row level security;
alter table public.submissions            enable row level security;
alter table public.submission_media       enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- profiles: author pages are public; members edit themselves; admins edit anyone.
create policy "profiles: anyone reads"
  on public.profiles for select to anon, authenticated using (true);
create policy "profiles: self or admin updates"
  on public.profiles for update to authenticated
  using      (id = (select auth.uid()) or (select public.has_role('admin')))
  with check (id = (select auth.uid()) or (select public.has_role('admin')));

-- taxonomy: public read; authors add tags; editors manage collections and software.
create policy "tags: anyone reads"
  on public.tags for select to anon, authenticated using (true);
create policy "tags: authors create plain tags, editors collections"
  on public.tags for insert to authenticated
  with check ((select public.has_role('author')) and (not is_collection or (select public.has_role('editor'))));
create policy "tags: editors update"
  on public.tags for update to authenticated
  using ((select public.has_role('editor'))) with check ((select public.has_role('editor')));
create policy "tags: editors delete"
  on public.tags for delete to authenticated using ((select public.has_role('editor')));

create policy "software: anyone reads"
  on public.software for select to anon, authenticated using (true);
create policy "software: editors write"
  on public.software for all to authenticated
  using ((select public.has_role('editor'))) with check ((select public.has_role('editor')));

-- sponsors: names are public (disclosure on sponsored posts); admins manage.
create policy "sponsors: anyone reads"
  on public.sponsors for select to anon, authenticated using (true);
create policy "sponsors: admins write"
  on public.sponsors for all to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));

create policy "ad_placements: live ones are public, staff sees all"
  on public.ad_placements for select to anon, authenticated
  using ((starts_at <= now() and ends_at > now()) or (select public.has_role('editor')));
create policy "ad_placements: admins write"
  on public.ad_placements for all to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));

-- posts
create policy "posts: public reads published, staff reads own or all"
  on public.posts for select to anon, authenticated
  using (
       (status = 'published' and published_at <= now())
    or ((select public.has_role('author')) and author_id = (select auth.uid()))
    or (select public.has_role('editor'))
  );
create policy "posts: authors create their own, editors any"
  on public.posts for insert to authenticated
  with check (
       ((select public.has_role('author')) and author_id = (select auth.uid()))
    or (select public.has_role('editor'))
  );
create policy "posts: authors update their own, editors any"
  on public.posts for update to authenticated
  using (
       ((select public.has_role('author')) and author_id = (select auth.uid()))
    or (select public.has_role('editor'))
  )
  with check (
       ((select public.has_role('author')) and author_id = (select auth.uid()))
    or (select public.has_role('editor'))
  );
create policy "posts: authors delete own drafts, editors any"
  on public.posts for delete to authenticated
  using (
       ((select public.has_role('author')) and author_id = (select auth.uid()) and status = 'draft')
    or (select public.has_role('editor'))
  );

-- post children: readable when the post is, writable by whoever can edit the post.
create policy "post_tags: read with post"
  on public.post_tags for select to anon, authenticated
  using (public.post_is_visible(post_id) or public.can_edit_post(post_id));
create policy "post_tags: write with post"
  on public.post_tags for all to authenticated
  using (public.can_edit_post(post_id)) with check (public.can_edit_post(post_id));

create policy "post_software: read with post"
  on public.post_software for select to anon, authenticated
  using (public.post_is_visible(post_id) or public.can_edit_post(post_id));
create policy "post_software: write with post"
  on public.post_software for all to authenticated
  using (public.can_edit_post(post_id)) with check (public.can_edit_post(post_id));

create policy "post_media: read with post"
  on public.post_media for select to anon, authenticated
  using (public.post_is_visible(post_id) or public.can_edit_post(post_id));
create policy "post_media: write with post"
  on public.post_media for all to authenticated
  using (public.can_edit_post(post_id)) with check (public.can_edit_post(post_id));

create policy "post_credits: read with post"
  on public.post_credits for select to anon, authenticated
  using (public.post_is_visible(post_id) or public.can_edit_post(post_id));
create policy "post_credits: write with post"
  on public.post_credits for all to authenticated
  using (public.can_edit_post(post_id)) with check (public.can_edit_post(post_id));

create policy "post_attachments: read with post"
  on public.post_attachments for select to anon, authenticated
  using (public.post_is_visible(post_id) or public.can_edit_post(post_id));
create policy "post_attachments: write with post"
  on public.post_attachments for all to authenticated
  using (public.can_edit_post(post_id)) with check (public.can_edit_post(post_id));

-- submissions: editors only (the public form writes through the server).
create policy "submissions: editors read"
  on public.submissions for select to authenticated
  using ((select public.has_role('editor')));
create policy "submissions: editors update"
  on public.submissions for update to authenticated
  using ((select public.has_role('editor'))) with check ((select public.has_role('editor')));
create policy "submissions: editors delete"
  on public.submissions for delete to authenticated
  using ((select public.has_role('editor')));

create policy "submission_media: editors read"
  on public.submission_media for select to authenticated
  using ((select public.has_role('editor')));
create policy "submission_media: editors delete"
  on public.submission_media for delete to authenticated
  using ((select public.has_role('editor')));

-- newsletter: admins only.
create policy "newsletter: admins manage"
  on public.newsletter_subscribers for all to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));


-- -----------------------------------------------------------------------------
-- 12. Search (instant, as-you-type) and download counter
-- -----------------------------------------------------------------------------
-- "brand ide" -> 'brand':* & 'ide':*  (accent-insensitive, unstemmed)
create or replace function public.prefix_tsquery(q text)
returns tsquery
language sql
immutable
set search_path = ''
as $$
  select case
    when count(*) = 0 then null
    else to_tsquery('public.pd_simple',
           string_agg(quote_literal(w) || ':*', ' & '))
  end
  from regexp_split_to_table(lower(coalesce(q, '')), '[^[:alnum:]]+') as w
  where w <> '';
$$;

-- Security invoker: RLS still applies, and the explicit filter keeps drafts
-- out even for staff, since this powers the public search box.
create or replace function public.search_posts(
  q             text                default null,
  p_tag         text                default null,   -- tag or collection slug
  p_software    text[]              default null,   -- software slugs, any match
  p_type        public.post_type    default null,
  p_featured    boolean             default null,
  p_limit       integer             default 24,
  p_offset      integer             default 0
)
returns table (
  id               uuid,
  type             public.post_type,
  title            text,
  slug             text,
  dek              text,
  cover_path       text,
  cover_alt        text,
  author_id        uuid,
  published_at     timestamptz,
  reading_minutes  smallint,
  is_featured      boolean,
  is_sponsored     boolean,
  rank             real
)
language sql
stable
set search_path = public, extensions
as $$
  with query as (
    select public.prefix_tsquery(q) as tsq,
           websearch_to_tsquery('public.pd_spanish', coalesce(q, '')) as stq,
           nullif(btrim(coalesce(q, '')), '') as raw
  )
  select p.id, p.type, p.title, p.slug, p.dek, p.cover_path, p.cover_alt,
         p.author_id, p.published_at, p.reading_minutes, p.is_featured,
         p.sponsor_id is not null,
         (case when query.raw is null then 0
               else ts_rank_cd(p.search_vector, query.stq || coalesce(query.tsq, query.stq)) end
          + case when query.raw is null then 0
                 else similarity(p.title, query.raw) end)::real as rank
  from public.posts p, query
  where p.status = 'published'
    and p.published_at <= now()
    and (query.raw is null
         or p.search_vector @@ query.stq
         or p.search_vector @@ query.tsq
         or p.title % query.raw)
    and (p_tag is null or exists (
           select 1 from public.post_tags pt
           join public.tags t on t.id = pt.tag_id
           where pt.post_id = p.id and t.slug = p_tag))
    and (p_type     is null or p.type = p_type)
    and (p_featured is null or p.is_featured = p_featured)
    and (p_software is null or exists (
           select 1 from public.post_software ps
           join public.software s on s.id = ps.software_id
           where ps.post_id = p.id and s.slug = any (p_software)))
  order by
    case when query.raw is null then 0 else 1 end desc,
    rank desc,
    p.published_at desc
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0);
$$;

create or replace function public.register_download(p_attachment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.post_attachments a
     set download_count = a.download_count + 1
   where a.id = p_attachment_id
     and public.post_is_visible(a.post_id);
end;
$$;


-- -----------------------------------------------------------------------------
-- 13. Storage buckets and policies
--   editorial    public   posts/{post_id}/{file}              covers, image stacks
--   downloads    public   posts/{post_id}/{file}              tutorial freebies
--   avatars      public   {user_id}/{file}                    team photos
--   sponsors     public   {file}                              ad creatives
--   submissions  private  {submission_id}/{file}              uploaded via signed upload URL
-- Public buckets serve files by URL without a select policy; listing them is
-- limited to staff. Paths use uuids, so unpublished files are not guessable.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('editorial',   'editorial',   true,  26214400,
     array['image/jpeg','image/png','image/webp','image/avif','image/gif','video/mp4','video/webm']),
  ('downloads',   'downloads',   true,  209715200,
     array['application/zip','application/x-zip-compressed','application/pdf','application/octet-stream',
           'image/png','image/jpeg','text/plain','text/markdown','application/json']),
  ('avatars',     'avatars',     true,  2097152,
     array['image/jpeg','image/png','image/webp','image/avif']),
  ('sponsors',    'sponsors',    true,  5242880,
     array['image/jpeg','image/png','image/webp','image/avif','image/gif']),
  ('submissions', 'submissions', false, 20971520,
     array['image/jpeg','image/png','image/webp','image/avif','image/gif','application/pdf','video/mp4'])
on conflict (id) do nothing;

-- editorial and downloads: whoever can edit the post manages its folder.
create policy "post buckets: staff lists"
  on storage.objects for select to authenticated
  using (bucket_id in ('editorial', 'downloads') and (select public.has_role('author')));
create policy "post buckets: post editors upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('editorial', 'downloads')
    and (storage.foldername(name))[1] = 'posts'
    and public.can_edit_post(public.try_uuid((storage.foldername(name))[2]))
  );
create policy "post buckets: post editors update"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('editorial', 'downloads')
    and (storage.foldername(name))[1] = 'posts'
    and public.can_edit_post(public.try_uuid((storage.foldername(name))[2]))
  );
create policy "post buckets: post editors delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('editorial', 'downloads')
    and (storage.foldername(name))[1] = 'posts'
    and public.can_edit_post(public.try_uuid((storage.foldername(name))[2]))
  );

-- avatars: each team member owns their folder.
create policy "avatars: owner manages"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'avatars'
    and (select public.has_role('author'))
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (select public.has_role('author'))
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- sponsors: admins manage creatives.
create policy "sponsors bucket: admins manage"
  on storage.objects for all to authenticated
  using (bucket_id = 'sponsors' and (select public.has_role('admin')))
  with check (bucket_id = 'sponsors' and (select public.has_role('admin')));

-- submissions: the server creates signed upload URLs; editors read and clean up.
create policy "submissions bucket: editors read"
  on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and (select public.has_role('editor')));
create policy "submissions bucket: editors delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'submissions' and (select public.has_role('editor')));
