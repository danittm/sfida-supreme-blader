-- PARTITE DECISE DAL SERVER, parte B: blocco delle scritture dal browser.
-- Da applicare SOLO dopo che il sito usa la funzione "gioca".
-- Il browser (ruolo authenticated) non può più cambiare risultati, punteggi,
-- fortuna, mosse, ordini e classifiche: quei campi restano come sono
-- (nessun errore, la modifica viene semplicemente ignorata).
-- Il server (funzione "gioca", ruolo service_role) e il database li aggiornano.

create or replace function public.dal_browser()
returns boolean language sql stable as $$
  select coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') in ('authenticated', 'anon');
$$;

-- DUELLI ---------------------------------------------------------------
create or replace function public.duels_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not dal_browser() then return new; end if;
  if tg_op = 'INSERT' then
    new.battles := '[]'::jsonb; new.score_a := 0; new.score_b := 0; new.winner := null;
    new.status := 'pending'; new.move_a := null; new.move_b := null;
    new.orders_a := '[]'::jsonb; new.orders_b := '[]'::jsonb;
    new.luck_a := round((0.10 + random() * 0.55)::numeric, 3);
    new.luck_b := round((0.10 + random() * 0.55)::numeric, 3);
    if new.target is null or new.target not between 1 and 10 then new.target := 4; end if;
    return new;
  end if;
  -- campi che il browser non può cambiare
  new.challenger_id := old.challenger_id; new.opponent_id := old.opponent_id;
  new.battles := old.battles; new.score_a := old.score_a; new.score_b := old.score_b;
  new.winner := old.winner; new.target := old.target;
  new.luck_a := old.luck_a; new.luck_b := old.luck_b;
  new.move_a := old.move_a; new.move_b := old.move_b;
  new.orders_a := old.orders_a; new.orders_b := old.orders_b;
  -- stato: solo lo sfidato accetta o rifiuta una sfida in attesa
  if new.status is distinct from old.status then
    if not (old.status = 'pending' and new.status in ('in_corso', 'rifiutato') and auth.uid() = old.opponent_id) then
      new.status := old.status;
    end if;
  end if;
  -- combo: ognuno solo le proprie, e solo prima della prima battle
  if jsonb_array_length(coalesce(old.battles, '[]'::jsonb)) > 0 then
    new.deck_a := old.deck_a; new.deck_b := old.deck_b;
    new.challenger_bey := old.challenger_bey; new.opponent_bey := old.opponent_bey;
  else
    if auth.uid() is distinct from old.challenger_id then new.deck_a := old.deck_a; new.challenger_bey := old.challenger_bey; end if;
    if auth.uid() is distinct from old.opponent_id then new.deck_b := old.deck_b; new.opponent_bey := old.opponent_bey; end if;
  end if;
  return new;
end $$;
drop trigger if exists duels_guardia on public.duels;
create trigger duels_guardia before insert or update on public.duels
  for each row execute function public.duels_guardia();

-- Si cancella solo una sfida non ancora accettata (non un duello perso)
drop policy if exists "duels delete" on public.duels;
create policy "duels delete" on public.duels for delete to authenticated
  using (auth.uid() in (challenger_id, opponent_id) and status = 'pending');

-- PARTITE DI TORNEO ----------------------------------------------------
create or replace function public.matches_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not dal_browser() then return new; end if;
  if tg_op = 'INSERT' then
    new.battles := '[]'::jsonb; new.score_a := 0; new.score_b := 0;
    new.move_a := null; new.move_b := null;
    new.orders_a := '[]'::jsonb; new.orders_b := '[]'::jsonb;
    new.luck_a := round((0.10 + random() * 0.55)::numeric, 3);
    new.luck_b := round((0.10 + random() * 0.55)::numeric, 3);
    if new.player_b is null then
      -- turno di riposo: vittoria a tavolino
      new.status := 'finito'; new.winner := new.player_a;
    else
      new.status := 'da_giocare'; new.winner := null;
    end if;
    if new.target is null or new.target not between 1 and 10 then new.target := 4; end if;
    return new;
  end if;
  new.tournament_id := old.tournament_id; new.phase := old.phase; new.round := old.round;
  new.player_a := old.player_a; new.player_b := old.player_b;
  new.battles := old.battles; new.score_a := old.score_a; new.score_b := old.score_b;
  new.winner := old.winner; new.status := old.status; new.target := old.target;
  new.luck_a := old.luck_a; new.luck_b := old.luck_b;
  new.move_a := old.move_a; new.move_b := old.move_b;
  new.orders_a := old.orders_a; new.orders_b := old.orders_b;
  if jsonb_array_length(coalesce(old.battles, '[]'::jsonb)) > 0 then
    new.deck_a := old.deck_a; new.deck_b := old.deck_b;
  else
    if auth.uid() is distinct from old.player_a then new.deck_a := old.deck_a; end if;
    if auth.uid() is distinct from old.player_b then new.deck_b := old.deck_b; end if;
  end if;
  return new;
end $$;
drop trigger if exists matches_guardia on public.matches;
create trigger matches_guardia before insert or update on public.matches
  for each row execute function public.matches_guardia();

-- CLASSIFICA DEI TORNEI ------------------------------------------------
create or replace function public.tournament_players_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not dal_browser() then return new; end if;
  if tg_op = 'INSERT' then
    new.wins := 0; new.battle_points := 0; new.buchholz := 0; new.eliminated := false;
    return new;
  end if;
  new.tournament_id := old.tournament_id; new.profile_id := old.profile_id;
  new.wins := old.wins; new.battle_points := old.battle_points;
  new.buchholz := old.buchholz; new.eliminated := old.eliminated;
  -- combo e tipo: solo le proprie
  if auth.uid() is distinct from old.profile_id then
    new.deck := old.deck; new.bey_type := old.bey_type; new.display_name := old.display_name;
  end if;
  return new;
end $$;
drop trigger if exists tournament_players_guardia on public.tournament_players;
create trigger tournament_players_guardia before insert or update on public.tournament_players
  for each row execute function public.tournament_players_guardia();

-- TORNEI: niente passi indietro e organizzatore/codice fissi -----------
create or replace function public.tournaments_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
declare ordine text[] := array['iscrizione', 'svizzera', 'finale', 'finito'];
begin
  if not dal_browser() or tg_op <> 'UPDATE' then return new; end if;
  new.organizer := old.organizer; new.code := old.code; new.created_at := old.created_at;
  if auth.uid() is distinct from old.organizer then new.name := old.name; new.max_players := old.max_players; end if;
  if coalesce(array_position(ordine, new.status), 0) < coalesce(array_position(ordine, old.status), 0) then
    new.status := old.status;
  end if;
  if new.current_round < old.current_round and new.status = old.status then new.current_round := old.current_round; end if;
  if old.status <> 'iscrizione' then new.swiss_rounds := old.swiss_rounds; new.cut_size := old.cut_size; end if;
  return new;
end $$;
drop trigger if exists tournaments_guardia on public.tournaments;
create trigger tournaments_guardia before update on public.tournaments
  for each row execute function public.tournaments_guardia();

revoke all on function public.duels_guardia(), public.matches_guardia(),
  public.tournament_players_guardia(), public.tournaments_guardia() from public, anon, authenticated;
