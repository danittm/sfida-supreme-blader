-- Premi veri: si sbloccano per sempre con i Punti del mese, dal giorno di inizio.
-- Prima di quella data restano in anteprima e contano tutti gli XP della beta.
create table if not exists public.stagione (
  id smallint primary key default 1 check (id = 1),
  da timestamptz not null
);
insert into public.stagione (da) values ('2027-01-05 00:00 Europe/Rome') on conflict (id) do nothing;

create table if not exists public.premi_presi (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  premio_id text not null references public.premi(id) on delete restrict, -- un premio già vinto non si elimina
  preso_il timestamptz not null default now(),
  primary key (profile_id, premio_id)
);
-- Le correzioni agli XP fatte prima dell'inizio non valgono dopo
alter table public.xp_correzioni add column if not exists dal timestamptz not null default now();

-- Sfida con un link, anche per chi non ha ancora un account: vale una volta, per 7 giorni
create table if not exists public.sfide_link (
  codice text primary key,
  da uuid not null references public.profiles(id) on delete cascade,
  deck jsonb not null,
  creato_il timestamptz not null default now(),
  scade_il timestamptz not null default now() + interval '7 days',
  duello uuid references public.duels(id) on delete set null,
  usato_il timestamptz
);
create index if not exists sfide_link_da on public.sfide_link (da, creato_il);

alter table public.stagione enable row level security;
alter table public.premi_presi enable row level security;
alter table public.sfide_link enable row level security;
revoke all on public.stagione, public.premi_presi, public.sfide_link from anon, authenticated;
grant select, insert, update, delete on public.stagione, public.premi_presi, public.sfide_link to service_role;
grant select on public.stagione, public.premi_presi to authenticated;
grant select, delete on public.sfide_link to authenticated;
create policy "stagione read" on public.stagione for select to authenticated using (true);
create policy "premi_presi own read" on public.premi_presi for select to authenticated using (profile_id = auth.uid());
create policy "sfide_link own read" on public.sfide_link for select to authenticated using (da = auth.uid());
create policy "sfide_link own delete" on public.sfide_link for delete to authenticated using (da = auth.uid() and usato_il is null);

-- Un account eliminato perde premi e link
create or replace function public.profilo_eliminato()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.eliminato and not old.eliminato then
    delete from premi_presi where profile_id = new.id;
    delete from sfide_link where da = new.id;
  end if;
  return new;
end $$;
create trigger profilo_eliminato after update on public.profiles for each row execute function public.profilo_eliminato();

create or replace function public.sfida_link_crea()
returns text language plpgsql security definer set search_path = public, extensions as $$
declare io uuid := auth.uid(); d jsonb; perche text; c text;
begin
  select deck into d from profiles where id = io and not eliminato and username is not null;
  if d is null then raise exception 'Prima scegli il tuo @nome e salva le 3 combo.' using errcode = 'P0001'; end if;
  perche := blocco_regia(io, 'duelli');
  if perche is not null then raise exception '%', perche using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('sfida_link' || io::text));
  if (select count(*) from sfide_link where da = io and creato_il > now() - interval '1 day') >= 10 then
    raise exception 'Hai già preparato 10 sfide oggi: riprova domani.' using errcode = 'P0001'; end if;
  c := upper(encode(gen_random_bytes(6), 'hex'));
  insert into sfide_link (codice, da, deck) values (c, io, d);
  return c;
end $$;

-- Cosa si vede aprendo il link: chi sfida e se la sfida vale ancora
create or replace function public.sfida_link_vedi(p_codice text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s sfide_link; p profiles;
begin
  select * into s from sfide_link where codice = p_codice;
  if not found then return null; end if;
  select * into p from profiles where id = s.da;
  return jsonb_build_object('id', p.id, 'nome', p.display_name, 'username', p.username, 'avatar', p.avatar,
    'mia', s.da = auth.uid(), 'duello', case when auth.uid() in (select unnest(array[d.challenger_id, d.opponent_id]) from duels d where d.id = s.duello) then s.duello end,
    'stato', case when s.usato_il is not null then 'usata' when s.scade_il < now() or p.eliminato then 'scaduta' else 'aperta' end);
end $$;

create or replace function public.sfida_link_accetta(p_codice text)
returns uuid language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); s sfide_link; a profiles; b profiles; nuovo uuid; perche text;
begin
  select * into s from sfide_link where codice = p_codice for update;
  if not found or s.scade_il < now() then raise exception 'Questa sfida è scaduta: chiedi un link nuovo.' using errcode = 'P0001'; end if;
  if s.usato_il is not null then raise exception 'Troppo tardi: qualcuno ha già accettato questa sfida.' using errcode = 'P0001'; end if;
  if s.da = io then raise exception 'Questa è la tua sfida: mandala a un amico.' using errcode = 'P0001'; end if;
  select * into a from profiles where id = s.da and not eliminato;
  select * into b from profiles where id = io and not eliminato and username is not null;
  if a.id is null then raise exception 'Questa sfida è scaduta: chiedi un link nuovo.' using errcode = 'P0001'; end if;
  if b.id is null or b.deck is null then raise exception 'Prima scegli il tuo @nome e salva le 3 combo.' using errcode = 'P0001'; end if;
  perche := coalesce(blocco_regia(io, 'duelli'), case when blocco_regia(a.id, 'duelli') is not null then 'Chi ti ha sfidato per ora non può giocare.' end);
  if perche is not null then raise exception '%', perche using errcode = 'P0001'; end if;
  if exists (select 1 from duels where status in ('pending', 'in_corso')
      and ((challenger_id = a.id and opponent_id = io) or (challenger_id = io and opponent_id = a.id))) then
    raise exception 'Hai già una sfida aperta con questo giocatore: la trovi in Sfide.' using errcode = 'P0001'; end if;
  insert into duels (challenger_id, opponent_id, challenger_name, opponent_name, challenger_username, opponent_username, deck_a, deck_b, target, status)
    values (a.id, io, a.display_name, b.display_name, a.username, b.username, s.deck, b.deck, 4, 'pending') returning id into nuovo;
  update duels set status = 'in_corso' where id = nuovo;
  update sfide_link set usato_il = now(), duello = nuovo where codice = p_codice;
  return nuovo;
end $$;
revoke all on function public.sfida_link_crea(), public.sfida_link_vedi(text), public.sfida_link_accetta(text), public.profilo_eliminato() from public, anon, authenticated;
grant execute on function public.sfida_link_crea(), public.sfida_link_vedi(text), public.sfida_link_accetta(text) to authenticated;
