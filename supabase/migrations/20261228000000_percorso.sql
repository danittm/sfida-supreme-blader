-- Percorso del Custode (onboarding a tappe, richiesta di Daniele del 22/12/2026, logiche decise da Claude col suo via libera).
-- Sei tappe: combo, panoramica, gioco nella Home, notifiche, guida dei lanci, prima partita online. Ogni tappa fatta dà qualche
-- stella (CIELO.percorso nel motore: 10 in tutto), una volta per account; le stelle le somma la funzione gioca al cielo.
-- Stelle e non XP: gli XP misurano la forza e vengono solo dalle partite vere.
-- Finito il percorso (tutte le tappe fatte, o saltate dove si può) il server dà la skin «Nebulosa Aurora», una volta per account.
-- Le tappe che il server può controllare le controlla: combo salvate nel profilo, una partita online finita (non a tavolino).
-- Home, notifiche, panoramica e guida dei lanci si fanno sul telefono e il server non le vede: valgono poche stelle, niente di più.

create table if not exists public.percorso (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  tappe jsonb not null default '{}'::jsonb,
  premio_il timestamptz,
  aggiornato_il timestamptz not null default now()
);
alter table public.percorso enable row level security;
revoke all on public.percorso from public, anon, authenticated;
grant select on public.percorso to authenticated;
grant all on public.percorso to service_role;
drop policy if exists "percorso mio" on public.percorso;
create policy "percorso mio" on public.percorso for select to authenticated using (profile_id = auth.uid());

insert into public.premi (id, tipo, kind, base, nome, immagine, stato, benvenuto)
  values ('x-nebulosa-aurora', 'skin', 'lame', 'mago', 'Nebulosa Aurora', 'assets/premio-nebulosa-aurora.jpg', 'anteprima', true)
  on conflict (id) do nothing;

-- Il regalo della prima partita guidata resta «Prima Scintilla» (la skin del percorso è un altro regalo di benvenuto)
create or replace function public.premio_benvenuto()
returns boolean language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); p text;
begin
  if io is null or not exists (select 1 from profiles where id = io) then return false; end if;
  select id into p from premi where benvenuto and stato = 'anteprima' and id <> 'x-nebulosa-aurora' order by creato_il limit 1;
  if p is null then return false; end if;
  insert into premi_presi (profile_id, premio_id) values (io, p) on conflict do nothing;
  return true;
end $$;
revoke all on function public.premio_benvenuto() from public, anon;
grant execute on function public.premio_benvenuto() to authenticated;

create or replace function public.percorso_segna(p_tappa text, p_esito text default 'fatta')
returns jsonb language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); t jsonb; dk jsonb; nuovo boolean := false; quando timestamptz;
begin
  if io is null or not exists (select 1 from profiles where id = io) then raise exception 'serve l''account' using errcode = '42501'; end if;
  if p_tappa is null or p_tappa not in ('combo', 'panoramica', 'home', 'notifiche', 'lanci', 'partita') then
    raise exception 'tappa sconosciuta' using errcode = '22023'; end if;
  if p_esito is null or p_esito not in ('fatta', 'saltata') then raise exception 'esito non valido' using errcode = '22023'; end if;
  -- Si possono saltare solo le tappe che non dipendono dal giocatore (telefono senza notifiche, computer senza Home)
  if p_esito = 'saltata' and p_tappa not in ('home', 'notifiche') then raise exception 'questa tappa non si salta' using errcode = '22023'; end if;
  if p_tappa = 'combo' then
    select coalesce(deck->'combos', deck) into dk from profiles where id = io;
    if dk is null or jsonb_typeof(dk) <> 'array' or jsonb_array_length(dk) <> 3 or exists (
      select 1 from jsonb_array_elements(dk) c
      where jsonb_typeof(c) <> 'object' or coalesce(c->>'lama', '') = '' or coalesce(c->>'ratchet', '') = '' or coalesce(c->>'punta', '') = '') then
      raise exception 'prima salva le tue 3 combo' using errcode = 'P0001'; end if;
  end if;
  if p_tappa = 'partita' and not exists (
    select 1 from duels where io in (challenger_id, opponent_id) and status = 'finito' and not coalesce(a_tavolino, false)) then
    raise exception 'prima gioca e finisci una partita online' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('percorso:' || io::text));
  insert into percorso (profile_id) values (io) on conflict do nothing;
  select tappe into t from percorso where profile_id = io;
  -- Una tappa fatta resta fatta
  if coalesce(t->>p_tappa, '') <> 'fatta' then t := t || jsonb_build_object(p_tappa, p_esito); end if;
  update percorso set tappe = t, aggiornato_il = now() where profile_id = io returning premio_il into quando;
  if quando is null and t ?& array['combo', 'panoramica', 'home', 'notifiche', 'lanci', 'partita'] then
    insert into premi_presi (profile_id, premio_id) values (io, 'x-nebulosa-aurora') on conflict do nothing;
    update percorso set premio_il = now() where profile_id = io returning premio_il into quando;
    nuovo := true;
  end if;
  return jsonb_build_object('tappe', t, 'premio_il', quando, 'nuovo_premio', nuovo);
end $$;
revoke all on function public.percorso_segna(text, text) from public, anon;
grant execute on function public.percorso_segna(text, text) to authenticated;
