-- PARTE A (sicura con il gioco attuale online).
-- Sicurezza: ogni utente può modificare solo ciò che lo riguarda.
-- Prima tutte le regole di scrittura erano "USING (true)": qualunque
-- utente registrato poteva cambiare o cancellare duelli, club, tornei,
-- partite e inviti di chiunque. Il login resta quello di prima (email + codice).

-- 1. Funzioni di appoggio (SECURITY DEFINER per evitare ricorsioni RLS)
create or replace function public.is_tournament_member(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from tournaments t where t.id = tid and t.organizer = auth.uid())
      or exists (select 1 from tournament_players p where p.tournament_id = tid and p.profile_id = auth.uid());
$$;

create or replace function public.is_club_owner(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from clubs c where c.id = cid and c.owner_id = auth.uid());
$$;

create or replace function public.is_club_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_club_owner(cid)
      or exists (select 1 from club_members m where m.club_id = cid and m.profile_id = auth.uid());
$$;

create or replace function public.has_pending_club_invite(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from club_invites i where i.club_id = cid and i.to_profile = auth.uid() and i.status = 'pending');
$$;

revoke all on function public.is_tournament_member(uuid), public.is_club_owner(uuid),
  public.is_club_member(uuid), public.has_pending_club_invite(uuid) from public, anon;
grant execute on function public.is_tournament_member(uuid), public.is_club_owner(uuid),
  public.is_club_member(uuid), public.has_pending_club_invite(uuid) to authenticated;

-- 2. Tornei: modifica solo per organizzatore e iscritti
drop policy if exists "update tournament" on public.tournaments;
create policy "update tournament" on public.tournaments for update to authenticated
  using (public.is_tournament_member(id)) with check (public.is_tournament_member(id));

drop policy if exists "update players" on public.tournament_players;
create policy "update players" on public.tournament_players for update to authenticated
  using (public.is_tournament_member(tournament_id)) with check (public.is_tournament_member(tournament_id));

drop policy if exists "create matches" on public.matches;
create policy "create matches" on public.matches for insert to authenticated
  with check (public.is_tournament_member(tournament_id));

drop policy if exists "update matches" on public.matches;
create policy "update matches" on public.matches for update to authenticated
  using (public.is_tournament_member(tournament_id)) with check (public.is_tournament_member(tournament_id));

-- Iscrizione solo a tornei ancora aperti (altrimenti chiunque potrebbe
-- entrare in un torneo in corso e diventarne "membro").
drop policy if exists "join tournament" on public.tournament_players;
create policy "join tournament" on public.tournament_players for insert to authenticated
  with check (profile_id = auth.uid()
    and exists (select 1 from public.tournaments t where t.id = tournament_id and t.status = 'iscrizione'));

-- 3. Inviti ai tornei
drop policy if exists "tournament_invites read" on public.tournament_invites;
drop policy if exists "tournament_invites insert" on public.tournament_invites;
drop policy if exists "tournament_invites update" on public.tournament_invites;
drop policy if exists "tournament_invites delete" on public.tournament_invites;
create policy "tournament_invites read" on public.tournament_invites for select to authenticated
  using (invitee_id = auth.uid() or inviter_id = auth.uid() or public.is_tournament_member(tournament_id));
create policy "tournament_invites insert" on public.tournament_invites for insert to authenticated
  with check (inviter_id = auth.uid() and public.is_tournament_member(tournament_id));
create policy "tournament_invites update" on public.tournament_invites for update to authenticated
  using (invitee_id = auth.uid() or inviter_id = auth.uid())
  with check (invitee_id = auth.uid() or inviter_id = auth.uid());
create policy "tournament_invites delete" on public.tournament_invites for delete to authenticated
  using (invitee_id = auth.uid() or inviter_id = auth.uid() or public.is_tournament_member(tournament_id));

-- 4. Duelli: solo i due sfidanti
drop policy if exists "duels insert" on public.duels;
drop policy if exists "duels update" on public.duels;
drop policy if exists "duels delete" on public.duels;
create policy "duels insert" on public.duels for insert to authenticated
  with check (challenger_id = auth.uid() and opponent_id <> auth.uid());
create policy "duels update" on public.duels for update to authenticated
  using (auth.uid() in (challenger_id, opponent_id))
  with check (auth.uid() in (challenger_id, opponent_id));
create policy "duels delete" on public.duels for delete to authenticated
  using (auth.uid() in (challenger_id, opponent_id));

-- 5. Club
drop policy if exists "clubs insert" on public.clubs;
drop policy if exists "clubs update" on public.clubs;
drop policy if exists "clubs delete" on public.clubs;
create policy "clubs insert" on public.clubs for insert to authenticated with check (owner_id = auth.uid());
create policy "clubs update" on public.clubs for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "clubs delete" on public.clubs for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "club_members insert" on public.club_members;
drop policy if exists "club_members update" on public.club_members;
drop policy if exists "club_members delete" on public.club_members;
create policy "club_members insert" on public.club_members for insert to authenticated
  with check (profile_id = auth.uid() and (public.is_club_owner(club_id) or public.has_pending_club_invite(club_id)));
create policy "club_members update" on public.club_members for update to authenticated
  using (public.is_club_owner(club_id)) with check (public.is_club_owner(club_id));
create policy "club_members delete" on public.club_members for delete to authenticated
  using (profile_id = auth.uid() or public.is_club_owner(club_id));

drop policy if exists "club_invites read" on public.club_invites;
drop policy if exists "club_invites insert" on public.club_invites;
drop policy if exists "club_invites update" on public.club_invites;
drop policy if exists "club_invites delete" on public.club_invites;
create policy "club_invites read" on public.club_invites for select to authenticated
  using (to_profile = auth.uid() or from_profile = auth.uid() or public.is_club_member(club_id));
create policy "club_invites insert" on public.club_invites for insert to authenticated
  with check (from_profile = auth.uid() and public.is_club_member(club_id));
create policy "club_invites update" on public.club_invites for update to authenticated
  using (to_profile = auth.uid() or from_profile = auth.uid())
  with check (to_profile = auth.uid() or from_profile = auth.uid());
create policy "club_invites delete" on public.club_invites for delete to authenticated
  using (to_profile = auth.uid() or from_profile = auth.uid() or public.is_club_owner(club_id));

-- 6. Profili: età e comune visibili solo al proprietario
create table if not exists public.profiles_private (
  id uuid primary key references public.profiles(id) on delete cascade,
  eta integer check (eta is null or (eta between 5 and 99)),
  citta text,
  provincia text,
  regione text,
  updated_at timestamptz not null default now()
);
alter table public.profiles_private enable row level security;
create policy "own private read" on public.profiles_private for select to authenticated using (id = auth.uid());
create policy "own private insert" on public.profiles_private for insert to authenticated with check (id = auth.uid());
create policy "own private update" on public.profiles_private for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "own private delete" on public.profiles_private for delete to authenticated using (id = auth.uid());
revoke all on public.profiles_private from anon;
grant select, insert, update, delete on public.profiles_private to authenticated;

insert into public.profiles_private (id, eta, citta, provincia, regione)
  select id, eta, citta, provincia, regione from public.profiles
  where eta is not null or citta is not null or provincia is not null or regione is not null
  on conflict (id) do nothing;

-- Transizione: le vecchie colonne restano finché il gioco nuovo non è online
-- (le toglie la parte B). Intanto vengono svuotate e, se una pagina vecchia
-- ancora aperta prova a scriverci, il valore finisce nella tabella privata.
update public.profiles set eta = null, citta = null, provincia = null, regione = null
  where eta is not null or citta is not null or provincia is not null or regione is not null;

create or replace function public.profiles_private_mirror()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.eta is distinct from old.eta then
    insert into profiles_private (id, eta) values (new.id, new.eta)
      on conflict (id) do update set eta = excluded.eta, updated_at = now();
  end if;
  if new.citta is distinct from old.citta or new.provincia is distinct from old.provincia or new.regione is distinct from old.regione then
    insert into profiles_private (id, citta, provincia, regione) values (new.id, new.citta, new.provincia, new.regione)
      on conflict (id) do update set citta = excluded.citta, provincia = excluded.provincia, regione = excluded.regione, updated_at = now();
  end if;
  new.eta := null; new.citta := null; new.provincia := null; new.regione := null;
  return new;
end $$;
revoke all on function public.profiles_private_mirror() from public, anon, authenticated;
drop trigger if exists profiles_private_mirror on public.profiles;
create trigger profiles_private_mirror before update of eta, citta, provincia, regione on public.profiles
  for each row execute function public.profiles_private_mirror();

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 7. Permessi inutili: anon non deve avere nulla sulle tabelle,
--    authenticated non deve poter svuotare tabelle (TRUNCATE ignora RLS).
revoke all on all tables in schema public from anon;
revoke truncate, trigger, references, maintain on all tables in schema public from authenticated;
revoke all on public.push_config, public.push_log, public.push_log_clubs,
  public.push_log_duels, public.push_log_invites from authenticated;
