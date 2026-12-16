-- 0003: security hardening after the pre-launch audit.

-- 1. Visitors no longer read team roles (who is an admin).
--    Public pages only need to know whether a profile belongs to the team.
alter table public.profiles
  add column is_staff boolean generated always as (role is not null) stored;

revoke select on public.profiles from anon;
grant select (id, username, display_name, bio, avatar_path, website_url, behance_url, instagram_url, is_staff, created_at, updated_at)
  on public.profiles to anon;

-- 2. Rate limit for "Publica tu proyecto". The server stores an HMAC of the
--    sender's connection (never the IP itself) and counts recent submissions.
alter table public.submissions
  add column client_hash text check (char_length(client_hash) <= 64);

create index submissions_client_recent on public.submissions (client_hash, created_at desc);
create index submissions_recent on public.submissions (created_at desc);

comment on column public.submissions.client_hash is
  'HMAC of the sender connection, only for rate limiting. Not reversible to an IP.';
