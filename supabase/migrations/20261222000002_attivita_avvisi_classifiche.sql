-- 1. Avvisi: il giocatore li può cancellare, tranne quelli che la Regia blocca (per un po' o fino alla scadenza)
alter table public.bacheca add column if not exists bloccato_fino timestamptz; -- null = si cancella subito
alter table public.bacheca_letti add column if not exists nascosto_il timestamptz;
grant select (bloccato_fino) on public.bacheca to authenticated;
-- Dal browser si segna solo "letto": nasconde solo avvisi_cancella, che controlla il blocco
revoke insert on public.bacheca_letti from authenticated;
grant insert (avviso_id, profile_id) on public.bacheca_letti to authenticated;
create or replace function public.avvisi_cancella(p_ids uuid[])
returns setof uuid language sql security definer set search_path = public as $$
  insert into bacheca_letti (avviso_id, profile_id, nascosto_il)
    select b.id, auth.uid(), now() from bacheca b
    where b.id = any (p_ids) and auth.uid() is not null and (b.per is null or auth.uid() = any (b.per))
      and (b.bloccato_fino is null or b.bloccato_fino <= now()) and exists (select 1 from profiles p where p.id = auth.uid())
  on conflict (avviso_id, profile_id) do update set nascosto_il = now()
  returning avviso_id;
$$;

-- 2. Attività: quanto si gioca, dove e con che tipo di dispositivo. La legge solo la Regia; dopo 30 giorni si cancella.
create table if not exists public.attivita (
  id uuid primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  inizio timestamptz not null default now(),
  fine timestamptz not null default now(),
  secondi integer not null default 0,
  sezioni jsonb not null default '{}'::jsonb,
  sistema text not null default 'Altro' check (sistema in ('iPhone', 'iPad', 'Android', 'Windows', 'Mac', 'Altro')),
  icona boolean not null default false -- aperto dall'icona invece che dal browser
);
create index if not exists attivita_chi on public.attivita (profile_id, inizio desc);
create index if not exists attivita_inizio on public.attivita (inizio);
alter table public.attivita enable row level security;
revoke all on public.attivita from anon, authenticated;
grant select, insert, update, delete on public.attivita to service_role;

-- Il telefono manda i secondi passati in ogni sezione; non può dichiararne più di quelli trascorsi davvero
create or replace function public.attivita_segna(p_id uuid, p_sezioni jsonb, p_sistema text, p_icona boolean)
returns void language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); s attivita; tot numeric := 0; massimo numeric; k text; v numeric; nuovo jsonb; piu jsonb := '{}';
begin
  if io is null or not exists (select 1 from profiles where id = io and not eliminato) or jsonb_typeof(p_sezioni) is distinct from 'object' then return; end if;
  for k in select unnest(array['home', 'profilo', 'sfide', 'tornei', 'club', 'combo', 'premi', 'online', 'offline']) loop
    if jsonb_typeof(p_sezioni -> k) = 'number' then
      v := greatest(0, least(3600, round((p_sezioni ->> k)::numeric)));
      if v > 0 then piu := piu || jsonb_build_object(k, v); tot := tot + v; end if;
    end if;
  end loop;
  if tot = 0 then return; end if;
  select * into s from attivita where id = p_id for update;
  if found and s.profile_id <> io then return; end if;
  massimo := case when s.id is null then 120 else extract(epoch from now() - s.fine) + 30 end;
  if tot > massimo then
    select jsonb_object_agg(key, floor(value::text::numeric * massimo / tot)) into piu from jsonb_each(piu);
    select sum(value::text::numeric) into tot from jsonb_each(piu);
  end if;
  if s.id is null then
    if (select count(*) from attivita where profile_id = io and inizio > now() - interval '1 day') >= 200 then return; end if;
    insert into attivita (id, profile_id, inizio, secondi, sezioni, sistema, icona)
      values (p_id, io, now() - make_interval(secs => tot), tot, piu, case when p_sistema in ('iPhone', 'iPad', 'Android', 'Windows', 'Mac') then p_sistema else 'Altro' end, coalesce(p_icona, false))
      on conflict (id) do nothing;
  else
    nuovo := s.sezioni;
    for k, v in select key, value::text::numeric from jsonb_each(piu) loop
      nuovo := nuovo || jsonb_build_object(k, coalesce((nuovo ->> k)::numeric, 0) + v);
    end loop;
    update attivita set fine = now(), secondi = secondi + tot, sezioni = nuovo where id = p_id;
  end if;
end $$;

-- Riassunto per la Regia: ultimi 7 giorni, ultimi 5 accessi, dispositivi
create or replace function public.regia_attivita()
returns table (id uuid, sec7 bigint, accessi7 bigint, giorni7 bigint, sezioni7 jsonb, ultimi jsonb, sistemi text[])
language sql stable security definer set search_path = public as $$
  select a.profile_id,
    coalesce(sum(a.secondi) filter (where a.inizio > now() - interval '7 days'), 0),
    count(*) filter (where a.inizio > now() - interval '7 days'),
    count(distinct (a.inizio at time zone 'Europe/Rome')::date) filter (where a.inizio > now() - interval '7 days'),
    (select coalesce(jsonb_object_agg(x.key, x.n), '{}') from (select e.key, sum(e.value::text::numeric) n from attivita b, jsonb_each(b.sezioni) e
      where b.profile_id = a.profile_id and b.inizio > now() - interval '7 days' group by e.key) x),
    (select jsonb_agg(jsonb_build_object('inizio', u.inizio, 'secondi', u.secondi, 'sezioni', u.sezioni, 'sistema', u.sistema, 'icona', u.icona) order by u.inizio desc)
      from (select * from attivita c where c.profile_id = a.profile_id order by c.inizio desc limit 5) u),
    (select array_agg(d.sistema order by d.q desc) from (select c.sistema, max(c.fine) q from attivita c where c.profile_id = a.profile_id group by c.sistema) d)
  from attivita a group by a.profile_id;
$$;
select cron.schedule('attivita-pulizia', '17 3 * * *', $$delete from public.attivita where inizio < now() - interval '30 days'$$);

-- Chi elimina l'account perde anche questi dati
create or replace function public.profilo_eliminato()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.eliminato and not old.eliminato then
    delete from premi_presi where profile_id = new.id;
    delete from sfide_link where da = new.id;
    delete from attivita where profile_id = new.id;
  end if;
  return new;
end $$;

-- 3. Pezzi e combo che hanno vinto più battle negli ultimi 7 giorni (partite online finite).
-- Una skin conta come la sua Lama. Nessun nome di giocatore.
create or replace function public.classifica_pezzi()
returns jsonb language sql stable security definer set search_path = public as $$
  with partite as (
    select battles, challenger_id a, opponent_id b, coalesce(updated_at, created_at) q from duels where status = 'finito' and coalesce(updated_at, created_at) > now() - interval '7 days'
    union all
    select battles, player_a, player_b, created_at from matches where status = 'finito' and player_b is not null and created_at > now() - interval '60 days'
  ), battle as (
    select x, p.a, p.b from partite p, jsonb_array_elements(coalesce(p.battles, '[]')) x
    where x ->> 'winner' is not null and coalesce((x ->> 'quando')::timestamptz, p.q) > now() - interval '7 days'
  ), lati as (
    select x -> 'bey_a' c, x ->> 'winner' = a::text v from battle union all select x -> 'bey_b', x ->> 'winner' = b::text from battle
  ), pezzi as (
    select coalesce(pr.base, c ->> 'lama') lama, c ->> 'ratchet' ratchet, c ->> 'punta' punta, v from lati
      left join premi pr on pr.id = c ->> 'lama' where c ->> 'lama' is not null and c ->> 'ratchet' is not null and c ->> 'punta' is not null
  ), voci as (
    select 'lame' k, jsonb_build_object('id', lama) d, v from pezzi union all select 'ratchet', jsonb_build_object('id', ratchet), v from pezzi
    union all select 'punte', jsonb_build_object('id', punta), v from pezzi
    union all select 'combo', jsonb_build_object('lama', lama, 'ratchet', ratchet, 'punta', punta), v from pezzi
  ), conti as (
    select k, d, count(*) filter (where v) vinte, count(*) giocate from voci group by k, d
  ), podio as (
    select *, row_number() over (partition by k order by vinte desc, vinte::numeric / giocate desc, d::text) n from conti where vinte > 0
  )
  select jsonb_build_object('battle', (select count(*) from battle)) ||
    coalesce((select jsonb_object_agg(k, l) from (select k, jsonb_agg(d || jsonb_build_object('vinte', vinte, 'giocate', giocate) order by n) l from podio where n <= 3 group by k) z), '{}');
$$;

revoke all on function public.avvisi_cancella(uuid[]), public.attivita_segna(uuid, jsonb, text, boolean), public.regia_attivita(), public.classifica_pezzi() from public, anon, authenticated;
grant execute on function public.avvisi_cancella(uuid[]), public.attivita_segna(uuid, jsonb, text, boolean), public.classifica_pezzi() to authenticated;
grant execute on function public.regia_attivita() to service_role;
