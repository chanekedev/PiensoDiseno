-- 0005: remove the "UI/UX" and "Arquitectura" collections.
-- Deleting the tags removes their links to posts (post_tags cascades).
-- Submissions keep collection ids in an array, so those are cleaned by hand.
-- Posts themselves stay; they just stop being filed under these collections.
-- Safe to run more than once.

update public.submissions s
set tag_ids = coalesce(
  (select array_agg(id order by ord)
     from unnest(s.tag_ids) with ordinality as u(id, ord)
    where id not in (select t.id from public.tags t where t.slug in ('ui-ux', 'arquitectura'))),
  '{}')
where s.tag_ids && (select coalesce(array_agg(t.id), '{}') from public.tags t where t.slug in ('ui-ux', 'arquitectura'));

delete from public.tags where slug in ('ui-ux', 'arquitectura');

-- Close the gaps in the collection order (1, 2, 3, ...), keeping the current order.
with ordered as (
  select id, row_number() over (order by sort_order, id) as n
  from public.tags
  where is_collection
)
update public.tags t
set sort_order = o.n
from ordered o
where t.id = o.id and t.sort_order is distinct from o.n;
