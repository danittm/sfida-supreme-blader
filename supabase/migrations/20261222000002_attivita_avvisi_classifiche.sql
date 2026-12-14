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

-- 2. Uso del gioco, senza sapere di chi. Due tabelle, nessuna con l'account:
--  uso_gioco: secondi e accessi di tutti sommati per giorno;
--  uso_accessi: i singoli accessi con un codice casuale, creato sul telefono, che cambia ogni lunedì e all'uscita dall'account.
--  Niente ora esatta: confrontandola con partite e ultimo accesso si capirebbe chi è. Dopo 90 giorni si cancellano.
create table if not exists public.uso_accessi (
  id uuid primary key,
  codice uuid not null,
  giorno date not null default (now() at time zone 'Europe/Rome')::date,
  fascia text not null check (fascia in ('mattina', 'pomeriggio', 'sera', 'notte')),
  secondi integer not null,
  sezioni jsonb not null,
  sistema text not null,
  icona boolean not null default false
);
create index if not exists uso_accessi_giorno on public.uso_accessi (giorno);
alter table public.uso_accessi enable row level security;
revoke all on public.uso_accessi from anon, authenticated;
grant select, insert, update, delete on public.uso_accessi to service_role;
select cron.schedule('uso-pulizia', '17 3 * * *', $$delete from public.uso_accessi where giorno < current_date - 90$$);
create table if not exists public.uso_gioco (
  giorno date not null default (now() at time zone 'Europe/Rome')::date,
  tipo text not null check (tipo in ('sezione', 'sistema')),
  voce text not null,
  secondi bigint not null default 0,
  accessi bigint not null default 0, -- contati solo sulle righe 'sistema'
  primary key (giorno, tipo, voce)
);
alter table public.uso_gioco enable row level security;
revoke all on public.uso_gioco from anon, authenticated;
grant select, insert, update, delete on public.uso_gioco to service_role;

create or replace function public.uso_segna(p_accesso uuid, p_codice uuid, p_sezioni jsonb, p_sistema text, p_icona boolean)
returns void language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; ora integer := extract(hour from now() at time zone 'Europe/Rome');
  sis text := case when p_sistema in ('iPhone', 'iPad', 'Android', 'Windows', 'Mac') then p_sistema else 'Altro' end;
  tot numeric := 0; k text; v numeric; piu jsonb := '{}'; a uso_accessi; nuovo boolean;
begin
  -- L'account serve solo a tenere fuori gli estranei: chi chiama non viene scritto da nessuna parte
  if auth.uid() is null or p_accesso is null or p_codice is null or jsonb_typeof(p_sezioni) is distinct from 'object' then return; end if;
  foreach k in array array['club', 'combo', 'home', 'offline', 'online', 'premi', 'profilo', 'sfide', 'tornei'] loop
    if jsonb_typeof(p_sezioni -> k) = 'number' then
      v := least(600 - tot, greatest(0, round((p_sezioni ->> k)::numeric))); -- al massimo 10 minuti per invio
      if v > 0 then piu := piu || jsonb_build_object(k, v); tot := tot + v; end if;
    end if;
  end loop;
  if tot = 0 then return; end if;
  select * into a from uso_accessi where id = p_accesso for update;
  nuovo := a.id is null;
  if nuovo then
    if (select count(*) from uso_accessi where giorno = oggi) >= 5000 then return; end if;
    insert into uso_accessi (id, codice, fascia, secondi, sezioni, sistema, icona)
      values (p_accesso, p_codice, case when ora < 6 then 'notte' when ora < 13 then 'mattina' when ora < 19 then 'pomeriggio' else 'sera' end, tot, piu, sis, coalesce(p_icona, false))
      on conflict (id) do nothing;
  else
    if a.codice <> p_codice or a.secondi > 43200 then return; end if;
    update uso_accessi set secondi = secondi + tot, sezioni = a.sezioni ||
      (select jsonb_object_agg(key, value::text::numeric + coalesce((a.sezioni ->> key)::numeric, 0)) from jsonb_each(piu)) where id = p_accesso;
  end if;
  insert into uso_gioco as u (giorno, tipo, voce, secondi) select oggi, 'sezione', key, value::text::numeric from jsonb_each(piu) order by key
    on conflict (giorno, tipo, voce) do update set secondi = u.secondi + excluded.secondi;
  insert into uso_gioco as u (giorno, tipo, voce, secondi, accessi) values (oggi, 'sistema', sis, tot, nuovo::int)
    on conflict (giorno, tipo, voce) do update set secondi = u.secondi + excluded.secondi, accessi = u.accessi + excluded.accessi;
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

revoke all on function public.avvisi_cancella(uuid[]), public.uso_segna(uuid, uuid, jsonb, text, boolean), public.classifica_pezzi() from public, anon, authenticated;
grant execute on function public.avvisi_cancella(uuid[]), public.uso_segna(uuid, uuid, jsonb, text, boolean), public.classifica_pezzi() to authenticated;
