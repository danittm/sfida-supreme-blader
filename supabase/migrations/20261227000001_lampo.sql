-- Partita lampo (Fase 2, sì di Daniele del 19/12/2026): «⚡ Gioca ora», coda tra chi è online,
-- duello in diretta con tempo massimo per l'ordine (30 s) e per ogni lancio (20 s).
-- Coda, accoppiamento e scadenze li decide il server (funzione «gioca»): il browser non scrive
-- né la coda né le colonne nuove del duello. Se nessuno è libero entro 30 secondi gioca un
-- avversario automatico, nel limite di 3 partite al giorno con i bot.

-- 1. Duello lampo: colonne decise solo dal server
alter table public.duels add column if not exists lampo boolean not null default false;
alter table public.duels add column if not exists scade_il timestamptz;          -- entro quando va fatta la mossa che manca
alter table public.duels add column if not exists saltate_a integer not null default 0; -- mosse saltate di fila (2 = persa a tavolino)
alter table public.duels add column if not exists saltate_b integer not null default 0;
create index if not exists duels_lampo_scadenza on public.duels (scade_il) where lampo and status = 'in_corso';

-- La guardia del browser ignora anche le colonne nuove e «a_tavolino» (prima il browser poteva cambiarla)
create or replace function public.duels_guardia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not dal_browser() then return new; end if;
  if tg_op = 'INSERT' then
    new.battles := '[]'::jsonb; new.score_a := 0; new.score_b := 0; new.winner := null;
    new.status := 'pending'; new.move_a := null; new.move_b := null;
    new.orders_a := '[]'::jsonb; new.orders_b := '[]'::jsonb;
    new.luck_a := round((0.10 + random() * 0.55)::numeric, 3);
    new.luck_b := round((0.10 + random() * 0.55)::numeric, 3);
    if new.target is null or new.target not between 1 and 10 then new.target := 4; end if;
    new.a_tavolino := false; new.lampo := false; new.scade_il := null; new.saltate_a := 0; new.saltate_b := 0;
    return new;
  end if;
  -- campi che il browser non può cambiare
  new.challenger_id := old.challenger_id; new.opponent_id := old.opponent_id;
  new.battles := old.battles; new.score_a := old.score_a; new.score_b := old.score_b;
  new.winner := old.winner; new.target := old.target;
  new.luck_a := old.luck_a; new.luck_b := old.luck_b;
  new.move_a := old.move_a; new.move_b := old.move_b;
  new.orders_a := old.orders_a; new.orders_b := old.orders_b;
  new.a_tavolino := old.a_tavolino; new.lampo := old.lampo; new.scade_il := old.scade_il;
  new.saltate_a := old.saltate_a; new.saltate_b := old.saltate_b;
  -- stato: solo lo sfidato accetta o rifiuta una sfida in attesa
  if new.status is distinct from old.status then
    if not (old.status = 'pending' and new.status in ('in_corso', 'rifiutato') and auth.uid() = old.opponent_id) then
      new.status := old.status;
    end if;
  end if;
  -- combo: ognuno solo le proprie, e solo prima della prima battle (mai nelle partite lampo: le mette il server)
  if jsonb_array_length(coalesce(old.battles, '[]'::jsonb)) > 0 or old.lampo then
    new.deck_a := old.deck_a; new.deck_b := old.deck_b;
    new.challenger_bey := old.challenger_bey; new.opponent_bey := old.opponent_bey;
  else
    if auth.uid() is distinct from old.challenger_id then new.deck_a := old.deck_a; new.challenger_bey := old.challenger_bey; end if;
    if auth.uid() is distinct from old.opponent_id then new.deck_b := old.deck_b; new.opponent_bey := old.opponent_bey; end if;
  end if;
  return new;
end $$;

-- 2. Coda: una riga per chi aspetta. Ognuno vede solo la sua; scrive solo il server.
create table if not exists public.coda_lampo (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  deck jsonb not null,
  entrata timestamptz not null default now(),
  visto_il timestamptz not null default now(),   -- ultimo segno di vita: chi non si fa vivo da 10 s non viene accoppiato
  duello_id uuid references public.duels (id) on delete set null
);
alter table public.coda_lampo enable row level security;
drop policy if exists "coda_lampo mia" on public.coda_lampo;
create policy "coda_lampo mia" on public.coda_lampo for select to authenticated using (profile_id = auth.uid());
revoke all on public.coda_lampo from public, anon, authenticated;
grant select on public.coda_lampo to authenticated;
grant select, insert, update, delete on public.coda_lampo to service_role;

-- 3. Accoppiamento atomico (solo il server): chi chiama con il primo libero che aspetta da più tempo.
--    Restituisce il duello nuovo (o quello già fatto), oppure null se non c'è nessuno.
create or replace function public.lampo_accoppia(p_io uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare me coda_lampo; altro coda_lampo; pa profiles; pb profiles; d uuid;
begin
  select * into me from coda_lampo where profile_id = p_io for update;
  if not found then return null; end if;
  if me.duello_id is not null then return me.duello_id; end if;
  select * into altro from coda_lampo
    where profile_id <> p_io and duello_id is null and visto_il > now() - interval '10 seconds'
    order by entrata limit 1 for update skip locked;
  if not found then return null; end if;
  select * into pa from profiles where id = altro.profile_id;
  select * into pb from profiles where id = p_io;
  insert into duels (challenger_id, opponent_id, challenger_name, opponent_name, challenger_username, opponent_username,
                     deck_a, deck_b, status, target, lampo, scade_il, luck_a, luck_b)
  values (altro.profile_id, p_io, pa.display_name, pb.display_name, coalesce(pa.username, ''), coalesce(pb.username, ''),
          altro.deck, me.deck, 'in_corso', 4, true, now() + interval '30 seconds',
          round((0.10 + random() * 0.55)::numeric, 3), round((0.10 + random() * 0.55)::numeric, 3))
  returning id into d;
  update coda_lampo set duello_id = d where profile_id in (p_io, altro.profile_id);
  return d;
end $$;
revoke all on function public.lampo_accoppia(uuid) from public, anon, authenticated;
grant execute on function public.lampo_accoppia(uuid) to service_role;
