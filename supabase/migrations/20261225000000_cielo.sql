-- Riaccendi il cielo (struttura di Leila e Daniele, 17/12/2026; prova nel cantiere).
-- Le Stelle prendono il posto dei Punti del mese per sbloccare i premi. Non si scrivono
-- dal telefono: le calcola la funzione «gioca» dalle partite (cieloDettaglio nel motore)
-- e le salva qui solo come riepilogo. Per tornare indietro: supabase/rollback/annulla_cielo.sql

-- 1. Premi sulla mappa: stelle totali che servono. Vuoto = regola vecchia (punti o regalo).
alter table public.premi add column if not exists stelle integer check (stelle between 1 and 100000);
-- I 5 premi promessi restano tutti, nello stesso ordine di oggi (punti 50/120/200/300/450):
-- capitolo 1 Ardax (0-40), capitolo 2 Petrax (40-80), capitolo 3 Eonax (80-120).
update public.premi set stelle = v.stelle
from (values ('x-supernova-natale', 15), ('x-vortice', 35), ('x-titano-galassia', 55), ('x-7-70', 75), ('x-eclissi', 120)) as v(id, stelle)
where premi.id = v.id and premi.stelle is null;

-- 2. Riepilogo del cielo di ogni giocatore: lo scrive solo il server (service_role)
create table if not exists public.cielo (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  stelle integer not null default 0 check (stelle >= 0),
  capitolo smallint not null default 0 check (capitolo >= 0),
  fiamma smallint not null default 0 check (fiamma >= 0),
  aggiornato_il timestamptz not null default now()
);
alter table public.cielo enable row level security;
revoke all on public.cielo from anon, authenticated;
grant select on public.cielo to authenticated;
grant select, insert, update, delete on public.cielo to service_role;
create policy "cielo own read" on public.cielo for select to authenticated using (profile_id = auth.uid());

-- Un account eliminato perde il suo cielo
create or replace function public.cielo_eliminato()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.eliminato and not old.eliminato then delete from cielo where profile_id = new.id; end if;
  return new;
end $$;
revoke all on function public.cielo_eliminato() from public, anon, authenticated;
drop trigger if exists cielo_eliminato on public.profiles;
create trigger cielo_eliminato after update on public.profiles for each row execute function public.cielo_eliminato();

-- 3. Obiettivo comune: solo il totale delle stelle di tutti (bot esclusi) e la soglia
create or replace function public.cielo_comune()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('stelle', coalesce(sum(c.stelle), 0), 'soglia', 10000)
  from cielo c join profiles p on p.id = c.profile_id
  where not p.eliminato and not exists (select 1 from bot b where b.profile_id = c.profile_id);
$$;
revoke all on function public.cielo_comune() from public, anon;
grant execute on function public.cielo_comune() to authenticated;

-- 4. Pioniere: il regalo della beta è il premio senza punti E senza stelle
create or replace function public.pionieri()
returns setof uuid language sql stable security definer set search_path = public as $$
  with inizio as (select da from stagione where id = 1)
  select p.id from profiles p
  where not p.eliminato
    and not exists (select 1 from bot b where b.profile_id = p.id)
    and (
      exists (select 1 from premi_presi pp join premi pr on pr.id = pp.premio_id and pr.punti is null and pr.stelle is null where pp.profile_id = p.id)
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
