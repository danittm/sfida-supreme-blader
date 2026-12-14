-- REGIA: pannello del proprietario (regia.html + funzione "regia").
-- Le tabelle private le leggono e scrivono solo le funzioni server.

-- 1. Chi comanda e che cosa ha fatto -----------------------------------
create table if not exists public.amministratori (
  id uuid primary key references public.profiles(id) on delete cascade,
  dal timestamptz not null default now()
);
create table if not exists public.registro_regia (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  chi uuid,
  azione text not null,
  testo text not null,
  annulla jsonb,
  annullata_il timestamptz
);

-- 2. Cose che il gioco legge -------------------------------------------
create table if not exists public.impostazioni (
  chiave text primary key check (chiave in ('iscrizioni', 'duelli', 'tornei', 'club', 'tutorial', 'manutenzione')),
  acceso boolean not null,
  dal timestamptz not null default now()
);
insert into public.impostazioni (chiave, acceso) values
  ('iscrizioni', true), ('duelli', true), ('tornei', true), ('club', true), ('tutorial', true), ('manutenzione', false)
on conflict do nothing;

create table if not exists public.sospensioni (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  fino timestamptz not null,
  motivo text not null default ''
);
create table if not exists public.xp_correzioni (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  xp integer not null default 0
);
create table if not exists public.bacheca (
  id uuid primary key default gen_random_uuid(),
  titolo text not null check (char_length(titolo) between 1 and 60),
  testo text not null default '' check (char_length(testo) <= 300),
  creato_il timestamptz not null default now(),
  scade_il timestamptz not null default now() + interval '14 days',
  per uuid[],       -- null = tutti
  a_chi text not null default 'Tutti'
);
create table if not exists public.bacheca_letti (
  avviso_id uuid not null references public.bacheca(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  letto_il timestamptz not null default now(),
  primary key (avviso_id, profile_id)
);
-- Valori dei pezzi: ogni pubblicazione è una versione nuova. La versione 0 è il catalogo in index.html.
create table if not exists public.valori_gioco (
  versione integer primary key,
  valori jsonb not null default '{}'::jsonb,
  pubblicato_il timestamptz not null default now()
);
insert into public.valori_gioco (versione) values (0) on conflict do nothing;

alter table public.amministratori enable row level security;
alter table public.registro_regia enable row level security;
alter table public.impostazioni enable row level security;
alter table public.sospensioni enable row level security;
alter table public.xp_correzioni enable row level security;
alter table public.bacheca enable row level security;
alter table public.bacheca_letti enable row level security;
alter table public.valori_gioco enable row level security;
revoke all on public.amministratori, public.registro_regia, public.impostazioni, public.sospensioni,
  public.xp_correzioni, public.bacheca, public.bacheca_letti, public.valori_gioco from anon, authenticated;
grant select, insert, update, delete on public.amministratori, public.registro_regia, public.impostazioni, public.sospensioni,
  public.xp_correzioni, public.bacheca, public.bacheca_letti, public.valori_gioco to service_role;

grant select on public.impostazioni, public.sospensioni, public.xp_correzioni, public.valori_gioco to authenticated;
grant select (id, titolo, testo, creato_il, scade_il) on public.bacheca to authenticated; -- "per" resta nascosto
grant select, insert on public.bacheca_letti to authenticated;
create policy "impostazioni read" on public.impostazioni for select to authenticated using (true);
create policy "xp_correzioni read" on public.xp_correzioni for select to authenticated using (true);
create policy "valori_gioco read" on public.valori_gioco for select to authenticated using (true);
create policy "sospensioni own read" on public.sospensioni for select to authenticated using (profile_id = auth.uid());
create policy "bacheca read" on public.bacheca for select to authenticated
  using (scade_il > now() and (per is null or auth.uid() = any (per)));
create policy "bacheca_letti own read" on public.bacheca_letti for select to authenticated using (profile_id = auth.uid());
create policy "bacheca_letti own insert" on public.bacheca_letti for insert to authenticated with check (profile_id = auth.uid());

-- 3. Colonne nuove -----------------------------------------------------
alter table public.profiles add column if not exists eliminato boolean not null default false;
alter table public.tournament_players add column if not exists ritirato boolean not null default false;
alter table public.duels add column if not exists valori_v integer not null default 0;
alter table public.matches add column if not exists valori_v integer not null default 0;
-- Un account cancellato lascia il profilo, reso anonimo: le partite restano agli avversari.
alter table public.profiles drop constraint if exists profiles_id_fkey;

-- 4. Blocchi: sospesi, interruttori, manutenzione -----------------------
-- Restituisce il motivo, o null se si può. "gioca" = finire una partita già iniziata.
create or replace function public.blocco_regia(p_chi uuid, p_cosa text)
returns text language plpgsql stable security definer set search_path = public as $$
declare s public.sospensioni;
begin
  if exists (select 1 from impostazioni where chiave = 'manutenzione' and acceso) then
    return 'Il gioco è in manutenzione: torniamo tra poco.'; end if;
  select * into s from sospensioni where profile_id = p_chi and fino > now();
  if found then
    return 'Il tuo account è sospeso fino al ' || to_char(s.fino at time zone 'Europe/Rome', 'DD/MM/YYYY "alle" HH24:MI') || '.'; end if;
  if exists (select 1 from impostazioni where chiave = p_cosa and not acceso) then
    return case p_cosa when 'iscrizioni' then 'Le nuove iscrizioni sono chiuse per ora.'
      when 'duelli' then 'I duelli online sono in pausa per ora.'
      when 'tornei' then 'I tornei sono in pausa per ora.'
      when 'club' then 'I club sono in pausa per ora.' else 'In pausa per ora.' end; end if;
  return null;
end $$;
revoke all on function public.blocco_regia(uuid, text) from public, anon, authenticated;
grant execute on function public.blocco_regia(uuid, text) to service_role;

create or replace function public.blocchi_regia()
returns trigger language plpgsql security definer set search_path = public as $$
declare perche text; cosa text := tg_argv[0];
begin
  if not dal_browser() then return new; end if;
  if tg_table_name = 'profiles' and tg_op = 'UPDATE' then
    new.eliminato := old.eliminato;
    if new.display_name is not distinct from old.display_name and new.username is not distinct from old.username then return new; end if;
    cosa := 'gioca';
  elsif tg_table_name = 'profiles' then
    new.eliminato := false;
  elsif tg_table_name = 'duels' and tg_op = 'UPDATE' then
    -- Solo accettare una sfida è una cosa nuova; rifiutare si può sempre
    if not (old.status = 'pending' and new.status = 'in_corso') then return new; end if;
  end if;
  perche := blocco_regia(auth.uid(), cosa);
  if perche is not null then raise exception '%', perche using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger blocchi_regia before insert or update on public.profiles for each row execute function public.blocchi_regia('iscrizioni');
create trigger blocchi_regia before insert or update on public.duels for each row execute function public.blocchi_regia('duelli');
create trigger blocchi_regia before insert on public.tournaments for each row execute function public.blocchi_regia('tornei');
create trigger blocchi_regia before insert on public.tournament_players for each row execute function public.blocchi_regia('tornei');
create trigger blocchi_regia before insert on public.tournament_invites for each row execute function public.blocchi_regia('tornei');
create trigger blocchi_regia before insert on public.clubs for each row execute function public.blocchi_regia('club');
create trigger blocchi_regia before insert on public.club_members for each row execute function public.blocchi_regia('club');
create trigger blocchi_regia before insert on public.club_invites for each row execute function public.blocchi_regia('club');

-- Il ritiro lo decide il server
create or replace function public.ritiro_guardia()
returns trigger language plpgsql set search_path = public as $$
begin
  if dal_browser() then new.ritirato := case when tg_op = 'UPDATE' then old.ritirato else false end; end if;
  return new;
end $$;
create trigger ritiro_guardia before insert or update on public.tournament_players for each row execute function public.ritiro_guardia();

-- Ogni partita si ricorda con quali valori è nata e li tiene fino alla fine
create or replace function public.valori_partita()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.valori_v := coalesce((select max(versione) from valori_gioco), 0);
  else new.valori_v := old.valori_v; end if;
  return new;
end $$;
create trigger valori_partita before insert or update on public.duels for each row execute function public.valori_partita();
create trigger valori_partita before insert or update on public.matches for each row execute function public.valori_partita();

-- 5. Inviti in blocco: niente inviti ai sospesi e ai profili cancellati --
create or replace function public.invita_blocco(p_torneo uuid, p_da uuid, p_club uuid default null)
returns table (invito uuid, giocatore uuid)
language sql security definer set search_path = public as $$
  insert into tournament_invites (tournament_id, inviter_id, invitee_id, invitee_username, status)
  select p_torneo, p_da, p.id, coalesce(p.username, p.display_name), 'pending'
  from profiles p
  where p.id <> p_da and not p.eliminato
    and not exists (select 1 from sospensioni s where s.profile_id = p.id and s.fino > now())
    and (p_club is null or exists (select 1 from club_members m where m.club_id = p_club and m.profile_id = p.id))
    and not exists (select 1 from tournament_players tp where tp.tournament_id = p_torneo and tp.profile_id = p.id)
  on conflict (tournament_id, invitee_id) do nothing
  returning id, invitee_id;
$$;

-- 6. Funzioni della regia (solo server) ---------------------------------
create or replace function public.regia_giocatori()
returns table (id uuid, display_name text, username text, avatar text, deck jsonb, created_at timestamptz, visto timestamptz,
  push boolean, sospeso_fino timestamptz, motivo text, xp_corr integer, club text[], amministratore boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, p.username, p.avatar, p.deck, p.created_at,
    greatest(u.last_sign_in_at, (select max(greatest(s.updated_at, s.refreshed_at at time zone 'UTC')) from auth.sessions s where s.user_id = p.id)),
    exists (select 1 from push_subscriptions x where x.profile_id = p.id),
    s.fino, s.motivo, coalesce(c.xp, 0),
    array(select k.name from club_members m join clubs k on k.id = m.club_id where m.profile_id = p.id order by k.name),
    exists (select 1 from amministratori a where a.id = p.id)
  from profiles p left join auth.users u on u.id = p.id
    left join sospensioni s on s.profile_id = p.id and s.fino > now()
    left join xp_correzioni c on c.profile_id = p.id
  where not p.eliminato;
$$;

-- Cambia nome e @nome ovunque siano ricopiati
create or replace function public.regia_rinomina(p_id uuid, p_nome text, p_username text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update profiles set display_name = p_nome, username = p_username where id = p_id;
  update duels set challenger_name = p_nome, challenger_username = coalesce(p_username, p_nome) where challenger_id = p_id;
  update duels set opponent_name = p_nome, opponent_username = coalesce(p_username, p_nome) where opponent_id = p_id;
  update tournament_players set display_name = p_nome where profile_id = p_id;
  update tournament_invites set invitee_username = coalesce(p_username, p_nome) where invitee_id = p_id;
end $$;

-- Toglie tutto ciò che è personale e chiude quello che era aperto
create or replace function public.regia_anonimizza(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c record; erede uuid; n integer := 1;
begin
  if exists (select 1 from amministratori where id = p_id) then raise exception 'Un amministratore non si può eliminare.' using errcode = 'P0001'; end if;
  update duels set status = 'rifiutato', move_a = null, move_b = null where (challenger_id = p_id or opponent_id = p_id) and status in ('pending', 'in_corso');
  delete from tournament_invites where invitee_id = p_id or inviter_id = p_id
    or tournament_id in (select id from tournaments where organizer = p_id and status = 'iscrizione');
  delete from tournaments where organizer = p_id and status = 'iscrizione';
  delete from tournament_players tp using tournaments t where t.id = tp.tournament_id and t.status = 'iscrizione' and tp.profile_id = p_id;
  update tournament_players set ritirato = true where profile_id = p_id;
  for c in select id from clubs where owner_id = p_id loop
    select profile_id into erede from club_members where club_id = c.id and profile_id <> p_id order by joined_at limit 1;
    if erede is null then delete from clubs where id = c.id;
    else update clubs set owner_id = erede where id = c.id; update club_members set role = 'owner' where club_id = c.id and profile_id = erede; end if;
  end loop;
  delete from club_members where profile_id = p_id;
  delete from club_invites where to_profile = p_id or from_profile = p_id;
  delete from push_subscriptions where profile_id = p_id;
  delete from profiles_private where id = p_id;
  delete from sospensioni where profile_id = p_id;
  delete from xp_correzioni where profile_id = p_id;
  delete from bacheca_letti where profile_id = p_id;
  while exists (select 1 from profiles where display_name = 'Giocatore eliminato ' || n) loop n := n + 1; end loop;
  -- Il vecchio nome sparisce anche dal registro
  update registro_regia r set testo = replace(r.testo, p.display_name, 'Giocatore eliminato ' || n),
    annulla = case when r.annulla ->> 'id' = p_id::text then null else r.annulla end
    from profiles p where p.id = p_id and (r.testo like '%' || p.display_name || '%' or r.annulla ->> 'id' = p_id::text);
  perform regia_rinomina(p_id, 'Giocatore eliminato ' || n, null);
  update profiles set avatar = null, deck = null, eliminato = true where id = p_id;
end $$;

-- Fine manutenzione: il tempo perso si restituisce ai turni aperti
create or replace function public.regia_allunga_turni(p_da timestamptz)
returns void language sql security definer set search_path = public as $$
  update tournaments set turno_scade = turno_scade + (now() - greatest(p_da, turno_dal)) where turno_scade is not null and turno_scade > p_da;
$$;
revoke all on function public.regia_giocatori(), public.regia_rinomina(uuid, text, text), public.regia_anonimizza(uuid),
  public.regia_allunga_turni(timestamptz), public.blocchi_regia(), public.valori_partita(), public.ritiro_guardia() from public, anon, authenticated;
grant execute on function public.regia_giocatori(), public.regia_rinomina(uuid, text, text), public.regia_anonimizza(uuid),
  public.regia_allunga_turni(timestamptz) to service_role;
