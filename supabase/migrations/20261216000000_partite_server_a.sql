-- PARTITE DECISE DAL SERVER, parte A (compatibile con il gioco già online).
-- 1. Tabella nascosta con ordine delle combo e lancio di ciascun giocatore:
--    l'avversario non li può leggere finché la battle non è risolta.
-- 2. Funzione che restituisce a ciascun giocatore SOLO i propri segreti.
-- 3. Classifica dei tornei ricalcolata dal database dalle partite finite
--    (vittorie, punti battle, eliminati, Buchholz): il gioco non la scrive più.

create table if not exists public.segreti_partita (
  tipo text not null check (tipo in ('duello', 'partita')),
  partita_id uuid not null,
  lato text not null check (lato in ('a', 'b')),
  ordini jsonb not null default '[]'::jsonb,
  mossa jsonb,
  mossa_n integer,
  aggiornato timestamptz not null default now(),
  primary key (tipo, partita_id, lato)
);
alter table public.segreti_partita enable row level security;
-- Nessuna regola: solo il server (funzione "gioca") e le funzioni qui sotto la usano.
revoke all on public.segreti_partita from anon, authenticated;

-- I miei segreti (ordini e lancio) per le partite indicate.
create or replace function public.miei_segreti(p_tipo text, p_ids uuid[])
returns table (partita_id uuid, lato text, ordini jsonb, mossa jsonb, mossa_n integer)
language sql stable security definer set search_path = public as $$
  select s.partita_id, s.lato, s.ordini, s.mossa, s.mossa_n
  from segreti_partita s
  where s.tipo = p_tipo and s.partita_id = any(p_ids)
    and (
      (p_tipo = 'duello' and exists (select 1 from duels d where d.id = s.partita_id
         and ((s.lato = 'a' and d.challenger_id = auth.uid()) or (s.lato = 'b' and d.opponent_id = auth.uid()))))
      or
      (p_tipo = 'partita' and exists (select 1 from matches m where m.id = s.partita_id
         and ((s.lato = 'a' and m.player_a = auth.uid()) or (s.lato = 'b' and m.player_b = auth.uid()))))
    );
$$;
revoke all on function public.miei_segreti(text, uuid[]) from public, anon;
grant execute on function public.miei_segreti(text, uuid[]) to authenticated;

-- Classifica di un torneo ricalcolata dalle partite finite.
create or replace function public.classifica_ricalcola(tid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update tournament_players tp set
    wins = coalesce((select count(*) from matches m
             where m.tournament_id = tid and m.status = 'finito' and m.winner = tp.profile_id), 0),
    battle_points = coalesce((select sum(case when m.player_a = tp.profile_id then m.score_a else m.score_b end)
             from matches m where m.tournament_id = tid and m.status = 'finito'
               and m.player_b is not null and tp.profile_id in (m.player_a, m.player_b)), 0),
    eliminated = exists (select 1 from matches m
             where m.tournament_id = tid and m.status = 'finito' and m.phase <> 'svizzera'
               and m.player_b is not null and m.winner is not null
               and tp.profile_id in (m.player_a, m.player_b) and m.winner <> tp.profile_id)
  where tp.tournament_id = tid;

  -- Buchholz: somma delle vittorie degli avversari incontrati nella fase svizzera
  update tournament_players tp set
    buchholz = coalesce((select sum(o.wins) from tournament_players o
             where o.tournament_id = tid and o.profile_id in (
               select case when m.player_a = tp.profile_id then m.player_b else m.player_a end
               from matches m
               where m.tournament_id = tid and m.phase = 'svizzera' and m.status = 'finito'
                 and m.player_b is not null and tp.profile_id in (m.player_a, m.player_b))), 0)
  where tp.tournament_id = tid;
end $$;
revoke all on function public.classifica_ricalcola(uuid) from public, anon, authenticated;

create or replace function public.matches_classifica_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'finito' and (tg_op = 'INSERT' or old.status is distinct from 'finito'
                                or old.winner is distinct from new.winner
                                or old.score_a is distinct from new.score_a or old.score_b is distinct from new.score_b) then
    perform classifica_ricalcola(new.tournament_id);
  end if;
  return null;
end $$;
revoke all on function public.matches_classifica_trigger() from public, anon, authenticated;
drop trigger if exists matches_classifica on public.matches;
create trigger matches_classifica after insert or update on public.matches
  for each row execute function public.matches_classifica_trigger();
