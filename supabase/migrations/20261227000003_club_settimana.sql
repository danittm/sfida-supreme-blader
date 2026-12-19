-- Obiettivo settimanale di club e sfide tra club (Fase 2, sì di Daniele del 19/12/2026).
-- Tutto lo conta il database dai duelli finiti; si vede solo da chi è membro dei club coinvolti, e solo
-- come numeri (mai combo o ordini). La settimana va da lunedì 00:00 a domenica 23:59, ora italiana.
--  · Obiettivo: 3 vittorie online per membro (minimo 10, massimo 60). Le partite perse a tavolino non contano.
--    Se il club ci arriva, chi ha dato almeno una vittoria ha il nastro «Club in orbita» della settimana (solo un segno).
--  · Sfida tra club: il proprietario sfida un altro club per la settimana (fino a mercoledì), l'altro proprietario
--    accetta o rifiuta entro mercoledì. Vince chi ha più vittorie, contando al massimo 5 vittorie a testa.
--    Una sola sfida (proposta o accettata) per club alla settimana.

create or replace function public.settimana_inizio(t timestamptz default now()) returns timestamptz
language sql stable set search_path = public as $$
  select (date_trunc('week', t at time zone 'Europe/Rome')) at time zone 'Europe/Rome'
$$;

create table if not exists public.club_sfide (
  id uuid primary key default gen_random_uuid(),
  club_a uuid not null references public.clubs (id) on delete cascade,
  club_b uuid not null references public.clubs (id) on delete cascade,
  settimana timestamptz not null,
  stato text not null default 'proposta' check (stato in ('proposta', 'accettata', 'rifiutata')),
  creata_il timestamptz not null default now(),
  risposta_il timestamptz,
  check (club_a <> club_b)
);
create index if not exists club_sfide_settimana on public.club_sfide (settimana, club_a, club_b);

alter table public.club_sfide enable row level security;
drop policy if exists "club_sfide dei membri" on public.club_sfide;
create policy "club_sfide dei membri" on public.club_sfide for select to authenticated
  using (exists (select 1 from public.club_members m where m.club_id in (club_a, club_b) and m.profile_id = auth.uid())
      or exists (select 1 from public.clubs c where c.id in (club_a, club_b) and c.owner_id = auth.uid()));
revoke all on public.club_sfide from public, anon, authenticated;
grant select on public.club_sfide to authenticated;
grant select, insert, update, delete on public.club_sfide to service_role;

-- Membri di un club (il proprietario conta anche se manca la sua riga)
create or replace function public.club_membri_di(p_club uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select profile_id from club_members where club_id = p_club
  union select owner_id from clubs where id = p_club
$$;
revoke all on function public.club_membri_di(uuid) from public, anon, authenticated;

create or replace function public.club_e_membro(p_club uuid, p_chi uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_chi is not null and exists (select 1 from public.club_membri_di(p_club) x where x = p_chi)
$$;
revoke all on function public.club_e_membro(uuid, uuid) from public, anon, authenticated;

-- Vittorie online di ogni membro nella settimana
create or replace function public.club_vittorie(p_club uuid, p_da timestamptz) returns table (profile_id uuid, vittorie int)
language sql stable security definer set search_path = public as $$
  select m.x, (select count(*)::int from duels d
                where d.winner = m.x and d.status = 'finito' and not coalesce(d.a_tavolino, false)
                  and d.updated_at >= p_da and d.updated_at < p_da + interval '7 days')
  from public.club_membri_di(p_club) m(x)
$$;
revoke all on function public.club_vittorie(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.club_traguardo(p_club uuid) returns int
language sql stable security definer set search_path = public as $$
  select least(60, greatest(10, 3 * (select count(*)::int from public.club_membri_di(p_club))))
$$;
revoke all on function public.club_traguardo(uuid) from public, anon, authenticated;

-- Il riepilogo della settimana, solo per chi è membro: obiettivo, vittorie a testa, nastro, sfida.
create or replace function public.club_settimana(p_club uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare io uuid := auth.uid(); da timestamptz := public.settimana_inizio(); tot int; trag int; s record; altro uuid;
        noi int; loro int; membri jsonb;
begin
  if not public.club_e_membro(p_club, io) then return null; end if;
  select coalesce(sum(vittorie), 0), coalesce(jsonb_agg(jsonb_build_object('id', v.profile_id, 'nome', p.display_name, 'vittorie', v.vittorie)
           order by v.vittorie desc, p.display_name), '[]')
    into tot, membri
    from public.club_vittorie(p_club, da) v join profiles p on p.id = v.profile_id;
  trag := public.club_traguardo(p_club);
  select * into s from club_sfide where settimana = da and stato <> 'rifiutata' and p_club in (club_a, club_b)
    order by creata_il desc limit 1;
  if s.id is not null then
    altro := case when s.club_a = p_club then s.club_b else s.club_a end;
    select coalesce(sum(least(vittorie, 5)), 0) into noi from public.club_vittorie(p_club, da);
    select coalesce(sum(least(vittorie, 5)), 0) into loro from public.club_vittorie(altro, da);
  end if;
  return jsonb_build_object(
    'inizio', da, 'fine', da + interval '7 days', 'traguardo', trag, 'vittorie', tot,
    'raggiunto', tot >= trag, 'membri', membri,
    'sfida', case when s.id is null then null else jsonb_build_object(
      'id', s.id, 'stato', s.stato, 'lanciata_da_noi', s.club_a = p_club,
      'avversario', (select name from clubs where id = altro), 'noi', noi, 'loro', loro,
      'risposta_entro', da + interval '3 days') end,
    'proprietario', exists (select 1 from clubs where id = p_club and owner_id = io),
    'si_puo_sfidare', s.id is null and now() < da + interval '3 days');
end $$;
revoke all on function public.club_settimana(uuid) from public, anon;
grant execute on function public.club_settimana(uuid) to authenticated;

-- Il proprietario sfida un altro club per questa settimana
create or replace function public.club_sfida_lancia(p_da uuid, p_contro uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); sett timestamptz := public.settimana_inizio(); nuova uuid; perche text;
begin
  if not exists (select 1 from clubs where id = p_da and owner_id = io) then
    raise exception 'Solo il proprietario del club può lanciare una sfida' using errcode = 'P0001';
  end if;
  perche := public.blocco_regia(io, 'club');
  if perche is not null then raise exception '%', perche using errcode = 'P0001'; end if;
  if p_contro is null or p_contro = p_da or not exists (select 1 from clubs where id = p_contro) then
    raise exception 'Club da sfidare non valido' using errcode = 'P0001';
  end if;
  if now() >= sett + interval '3 days' then
    raise exception 'Le sfide si lanciano da lunedì a mercoledì' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('club_sfide'));
  if exists (select 1 from club_sfide where settimana = sett and stato <> 'rifiutata'
             and (club_a in (p_da, p_contro) or club_b in (p_da, p_contro))) then
    raise exception 'Uno dei due club ha già una sfida questa settimana' using errcode = 'P0001';
  end if;
  insert into club_sfide (club_a, club_b, settimana) values (p_da, p_contro, sett) returning id into nuova;
  return nuova;
end $$;
revoke all on function public.club_sfida_lancia(uuid, uuid) from public, anon;
grant execute on function public.club_sfida_lancia(uuid, uuid) to authenticated;

-- Il proprietario del club sfidato accetta o rifiuta, entro mercoledì
create or replace function public.club_sfida_rispondi(p_sfida uuid, p_si boolean) returns text
language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); s record;
begin
  select * into s from club_sfide where id = p_sfida for update;
  if s.id is null or not exists (select 1 from clubs where id = s.club_b and owner_id = io) then
    raise exception 'Solo il proprietario del club sfidato può rispondere' using errcode = 'P0001';
  end if;
  if s.stato <> 'proposta' then raise exception 'Hai già risposto a questa sfida' using errcode = 'P0001'; end if;
  if now() >= s.settimana + interval '3 days' then raise exception 'Il tempo per rispondere è finito' using errcode = 'P0001'; end if;
  update club_sfide set stato = case when p_si then 'accettata' else 'rifiutata' end, risposta_il = now() where id = p_sfida;
  return case when p_si then 'accettata' else 'rifiutata' end;
end $$;
revoke all on function public.club_sfida_rispondi(uuid, boolean) from public, anon;
grant execute on function public.club_sfida_rispondi(uuid, boolean) to authenticated;

revoke all on function public.settimana_inizio(timestamptz) from public, anon;
grant execute on function public.settimana_inizio(timestamptz) to authenticated, service_role;
