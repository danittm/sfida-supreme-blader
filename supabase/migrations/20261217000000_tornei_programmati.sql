-- TORNEI PROGRAMMATI: date, torneo di club, tempo per turno, avvio e turni dal server.
-- Solo aggiunte: i tornei già creati restano identici (date e limiti vuoti).

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- 1. Dati nuovi ---------------------------------------------------------
alter table public.tournaments
  add column if not exists iscrizioni_fino timestamptz,
  add column if not exists inizio_il timestamptz,
  add column if not exists club_id uuid references public.clubs(id) on delete set null,
  add column if not exists riservato boolean not null default false,
  add column if not exists ore_turno integer check (ore_turno is null or ore_turno in (24, 48, 72)),
  add column if not exists turno_dal timestamptz not null default now(),
  add column if not exists turno_scade timestamptz,
  add column if not exists ufficiale boolean not null default false,
  add column if not exists avvisi jsonb not null default '{}'::jsonb;
comment on column public.tournaments.riservato is 'Solo membri del club. Resta vero anche se il club viene sciolto: non deve aprirsi a tutti.';
comment on column public.tournaments.avvisi is 'Avvisi automatici già mandati, per non ripeterli.';

alter table public.matches add column if not exists a_tavolino boolean not null default false;
alter table public.duels add column if not exists a_tavolino boolean not null default false;

-- Un turno non può avere due volte lo stesso giocatore A: due avvii insieme non creano doppioni.
create unique index if not exists matches_turno_unico on public.matches (tournament_id, phase, round, player_a);

-- 2. Guardia sui tornei -------------------------------------------------
create or replace function public.tournaments_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
declare ordine text[] := array['iscrizione', 'svizzera', 'finale', 'finito'];
begin
  if tg_op = 'UPDATE' and (new.status is distinct from old.status or new.current_round is distinct from old.current_round) then
    new.turno_dal := now();
  end if;
  if not dal_browser() then return new; end if;

  if tg_op = 'INSERT' then
    new.status := 'iscrizione'; new.current_round := 0; new.swiss_rounds := 0; new.cut_size := 0;
    new.ufficiale := false; new.avvisi := '{}'::jsonb; new.turno_dal := now(); new.turno_scade := null;
    if new.max_players is null or new.max_players not between 4 and 32 then new.max_players := 8; end if;
    new.riservato := new.club_id is not null;
    if new.riservato and not is_club_owner(new.club_id) then
      raise exception 'Solo il proprietario può creare un torneo del club.' using errcode = 'P0001';
    end if;
  else
    new.organizer := old.organizer; new.code := old.code; new.created_at := old.created_at;
    new.ufficiale := old.ufficiale; new.avvisi := old.avvisi; new.club_id := old.club_id; new.riservato := old.riservato;
    new.turno_scade := old.turno_scade;
    -- Le date si spostano solo dalla funzione "torneo", che avvisa gli iscritti
    new.iscrizioni_fino := old.iscrizioni_fino; new.inizio_il := old.inizio_il; new.ore_turno := old.ore_turno;
    if auth.uid() is distinct from old.organizer then new.name := old.name; new.max_players := old.max_players; end if;
    if coalesce(array_position(ordine, new.status), 0) < coalesce(array_position(ordine, old.status), 0) then
      new.status := old.status;
    end if;
    -- Con una data lo fa partire solo il server (vale anche per una pagina vecchia rimasta aperta)
    if old.inizio_il is not null and old.status = 'iscrizione' then
      new.status := old.status; new.current_round := old.current_round;
    end if;
    if new.current_round < old.current_round and new.status = old.status then new.current_round := old.current_round; end if;
    if old.status <> 'iscrizione' then new.swiss_rounds := old.swiss_rounds; new.cut_size := old.cut_size; end if;
    return new;
  end if;

  if new.inizio_il is not null or new.iscrizioni_fino is not null then
    if new.inizio_il is null or new.iscrizioni_fino is null then
      raise exception 'Servono tutte e due le date: chiusura delle iscrizioni e inizio.' using errcode = 'P0001'; end if;
    if new.iscrizioni_fino <= now() then raise exception 'Le iscrizioni devono chiudersi in una data futura.' using errcode = 'P0001'; end if;
    if new.inizio_il < new.iscrizioni_fino then raise exception 'L''inizio deve venire dopo la chiusura delle iscrizioni.' using errcode = 'P0001'; end if;
    if new.inizio_il > now() + interval '90 days' then raise exception 'L''inizio può essere al massimo tra 90 giorni.' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;
drop trigger if exists tournaments_guardia on public.tournaments;
create trigger tournaments_guardia before insert or update on public.tournaments
  for each row execute function public.tournaments_guardia();

-- 3. Guardia sulle iscrizioni: posti, chiusura, club --------------------
create or replace function public.tournament_players_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
declare t public.tournaments; n integer;
begin
  if not dal_browser() then return new; end if;
  if tg_op = 'INSERT' then
    new.wins := 0; new.battle_points := 0; new.buchholz := 0; new.eliminated := false;
    -- Il blocco sulla riga mette in fila due iscrizioni arrivate insieme
    select * into t from tournaments where id = new.tournament_id for update;
    if t.id is null or exists (select 1 from tournament_players p where p.tournament_id = t.id and p.profile_id = new.profile_id) then
      return new; -- ci pensano le regole di accesso e il vincolo di unicità
    end if;
    if t.status <> 'iscrizione' then raise exception 'Troppo tardi: il torneo è già partito.' using errcode = 'P0001'; end if;
    if t.iscrizioni_fino is not null and t.iscrizioni_fino <= now() then
      raise exception 'Troppo tardi: le iscrizioni sono chiuse.' using errcode = 'P0001'; end if;
    if t.riservato and (t.club_id is null or not is_club_member(t.club_id)) then
      raise exception 'Questo torneo è riservato ai membri del club.' using errcode = 'P0001'; end if;
    select count(*) into n from tournament_players where tournament_id = t.id;
    if n >= least(coalesce(t.max_players, 32), 32) then
      raise exception 'Il torneo è pieno: i posti sono finiti.' using errcode = 'P0001'; end if;
    return new;
  end if;
  new.tournament_id := old.tournament_id; new.profile_id := old.profile_id;
  new.wins := old.wins; new.battle_points := old.battle_points;
  new.buchholz := old.buchholz; new.eliminated := old.eliminated;
  if auth.uid() is distinct from old.profile_id then
    new.deck := old.deck; new.bey_type := old.bey_type; new.display_name := old.display_name;
  end if;
  return new;
end $$;

-- 4. Invito in blocco (lo usano solo le funzioni server) ----------------
-- Un invito vero a testa. Salta iscritti, già invitati e chi ha già rifiutato.
create or replace function public.invita_blocco(p_torneo uuid, p_da uuid, p_club uuid default null)
returns table (invito uuid, giocatore uuid)
language sql security definer set search_path = public as $$
  insert into tournament_invites (tournament_id, inviter_id, invitee_id, invitee_username, status)
  select p_torneo, p_da, p.id, coalesce(p.username, p.display_name), 'pending'
  from profiles p
  where p.id <> p_da
    and (p_club is null or exists (select 1 from club_members m where m.club_id = p_club and m.profile_id = p.id))
    and not exists (select 1 from tournament_players tp where tp.tournament_id = p_torneo and tp.profile_id = p.id)
  on conflict (tournament_id, invitee_id) do nothing
  returning id, invitee_id;
$$;
revoke all on function public.invita_blocco(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.invita_blocco(uuid, uuid, uuid) to service_role;

-- 5. Sveglia: ogni 5 minuti il database chiama la funzione "torneo" -----
-- Il segreto nasce qui dentro e non esce: lo leggono solo il database e le funzioni server.
create table if not exists public.sveglia (
  id integer primary key check (id = 1),
  url text,
  segreto text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  ultimo_giro timestamptz,
  esito jsonb
);
alter table public.sveglia enable row level security;
revoke all on public.sveglia from anon, authenticated;
grant select, update on public.sveglia to service_role;
insert into public.sveglia (id) values (1) on conflict do nothing;

create or replace function public.sveglia_tornei()
returns void language plpgsql security definer set search_path = public as $$
declare s public.sveglia;
begin
  select * into s from sveglia where id = 1;
  if s.url is null then return; end if; -- non ancora configurata (copia locale)
  perform net.http_post(url := s.url, body := '{"azione":"sveglia"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sveglia', s.segreto), timeout_milliseconds := 30000);
end $$;
revoke all on function public.sveglia_tornei() from public, anon, authenticated;
select cron.schedule('tornei', '*/5 * * * *', 'select public.sveglia_tornei()');

grant select, insert, update, delete on public.tournaments, public.tournament_players, public.matches,
  public.tournament_invites, public.duels, public.profiles, public.clubs, public.club_members, public.club_invites,
  public.push_log, public.push_log_invites, public.push_subscriptions to service_role;
