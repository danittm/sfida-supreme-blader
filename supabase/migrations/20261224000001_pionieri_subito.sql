-- Distintivo «Pioniere» visibile da subito (richiesta di Daniele del 17/12):
-- pioniere = ha già il regalo della beta OPPURE ha finito almeno una partita online
-- (duello o torneo, non a tavolino) prima della data di inizio. È la stessa condizione
-- che dal 5/1 dà la skin (premiMeritati). I bot non sono mai pionieri.
create or replace function public.pionieri()
returns setof uuid language sql stable security definer set search_path = public as $$
  with inizio as (select da from stagione where id = 1)
  select p.id from profiles p
  where not p.eliminato
    and not exists (select 1 from bot b where b.profile_id = p.id)
    and (
      exists (select 1 from premi_presi pp join premi pr on pr.id = pp.premio_id and pr.punti is null where pp.profile_id = p.id)
      or exists (select 1 from duels d, inizio i where d.status = 'finito' and not d.a_tavolino
                   and d.challenger_id is not null and d.opponent_id is not null
                   and p.id in (d.challenger_id, d.opponent_id) and d.created_at < i.da)
      or exists (select 1 from matches m, inizio i where m.status = 'finito' and not m.a_tavolino
                   and m.player_a is not null and m.player_b is not null
                   and p.id in (m.player_a, m.player_b) and m.created_at < i.da)
    );
$$;
revoke all on function public.pionieri() from public, anon;
grant execute on function public.pionieri() to authenticated;
