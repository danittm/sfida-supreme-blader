-- Distintivo «Pioniere»: chi ha il regalo della beta (premio senza Punti del mese,
-- oggi la skin Cometa Pioniere). premi_presi resta leggibile solo dal proprietario:
-- questa funzione dice a tutti solo QUALI profili sono pionieri, niente altro.
create or replace function public.pionieri()
returns setof uuid language sql stable security definer set search_path = public as $$
  select distinct pp.profile_id
  from premi_presi pp
  join premi pr on pr.id = pp.premio_id and pr.punti is null
  join profiles p on p.id = pp.profile_id and not p.eliminato;
$$;
revoke all on function public.pionieri() from public, anon;
grant execute on function public.pionieri() to authenticated;
