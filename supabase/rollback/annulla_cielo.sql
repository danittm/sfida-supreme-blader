-- ANNULLA «Riaccendi il cielo» (migrazione 20261225000000_cielo.sql).
-- Riporta il database a com'era prima: i premi tornano ai Punti del mese (la colonna
-- «punti» non è mai stata toccata), sparisce il riepilogo delle stelle, pionieri() torna
-- com'era. I premi già sbloccati (premi_presi) restano: un premio vinto non si toglie.
-- Uso nel cantiere (Mac):
--   docker exec -i supabase_db_SupremeBlader psql -U postgres -q < supabase/rollback/annulla_cielo.sql
-- e poi rimettere il sito e le funzioni del ramo «cantiere».
-- Attenzione: un premio creato in Regia durante la prova solo con le stelle (senza punti)
-- dopo l'annullamento diventerebbe un regalo della beta: va rimesso in bozza o eliminato prima.
begin;
drop function if exists public.cielo_comune();
drop trigger if exists cielo_eliminato on public.profiles;
drop function if exists public.cielo_eliminato();
drop table if exists public.cielo;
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
alter table public.premi drop column if exists stelle;
-- Toglie la migrazione dall'elenco di quelle applicate, così si può riapplicare
delete from supabase_migrations.schema_migrations where version = '20261225000000';
commit;
