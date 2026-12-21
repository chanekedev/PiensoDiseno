-- 0004: the "Libros" collection becomes "Tendencias".
-- Same row, so posts already filed under it keep their collection.
-- Safe to run more than once, and a no-op on projects created after this change.
update public.tags
set slug = 'tendencias', name = 'Tendencias'
where slug = 'libros'
  and not exists (select 1 from public.tags where slug = 'tendencias');
