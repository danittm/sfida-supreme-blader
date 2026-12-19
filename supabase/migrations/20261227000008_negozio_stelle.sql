-- Negozio con le stelle (scelta di Daniele del 19/12/2026: «voglio vendere ma con le stelle»).
-- Le skin del negozio hanno un prezzo in stelle (premi.prezzo). Si spendono le stelle guadagnate giocando:
-- saldo = cielo.stelle (calcolate dal server) − stelle già spese. Spendere NON abbassa le stelle della mappa:
-- capitoli e premi della mappa restano dove sono. Niente soldi veri, niente sorprese: si vede cosa si prende e quanto costa.
-- Compra solo la funzione negozio_compra (il browser non scrive né spese né premi). Interruttore «negozio» in regia.

alter table public.premi add column if not exists prezzo integer check (prezzo between 1 and 10000);
alter table public.premi add constraint premi_negozio_solo_uno check (not (prezzo is not null and (stelle is not null or punti is not null or benvenuto)));

create table if not exists public.spese_stelle (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  premio_id text not null references public.premi(id) on delete restrict,
  stelle integer not null check (stelle > 0),
  quando timestamptz not null default now(),
  primary key (profile_id, premio_id)
);
alter table public.spese_stelle enable row level security;
revoke all on public.spese_stelle from anon, authenticated;
grant select on public.spese_stelle to authenticated;
grant select, insert, update, delete on public.spese_stelle to service_role;
create policy "spese_stelle own read" on public.spese_stelle for select to authenticated using (profile_id = auth.uid());

alter table public.impostazioni drop constraint if exists impostazioni_chiave_check;
alter table public.impostazioni add constraint impostazioni_chiave_check
  check (chiave in ('iscrizioni', 'duelli', 'tornei', 'club', 'manutenzione', 'regole', 'negozio'));
insert into public.impostazioni (chiave, acceso) values ('negozio', true) on conflict do nothing;

insert into public.premi (id, tipo, kind, base, nome, immagine, stato, prezzo) values
  ('x-supernova-ghiaccio', 'skin', 'lame', 'squalo', 'Supernova Ghiaccio', 'assets/premio-supernova-ghiaccio.jpg', 'anteprima', 25),
  ('x-titano-ametista', 'skin', 'lame', 'cavaliere', 'Titano Ametista', 'assets/premio-titano-ametista.jpg', 'anteprima', 35),
  ('x-cometa-rubino', 'skin', 'lame', 'dran', 'Cometa Rubino', 'assets/premio-cometa-rubino.jpg', 'anteprima', 50)
on conflict (id) do nothing;

-- Stelle da spendere: le mie e basta
create or replace function public.stelle_da_spendere()
returns integer language sql stable security definer set search_path = public as $$
  select greatest(0, coalesce((select stelle from cielo where profile_id = auth.uid()), 0)
    - coalesce((select sum(stelle) from spese_stelle where profile_id = auth.uid()), 0))::int
$$;
revoke all on function public.stelle_da_spendere() from public, anon;
grant execute on function public.stelle_da_spendere() to authenticated;

create or replace function public.negozio_compra(p_premio text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); p premi; perche text; saldo int; st timestamptz;
begin
  if io is null or not exists (select 1 from profiles where id = io) then raise exception 'serve l''account' using errcode = '42501'; end if;
  perche := blocco_regia(io, 'negozio');
  if perche is not null then raise exception '%', perche using errcode = 'P0001'; end if;
  select da into st from stagione where id = 1;
  if st is null or st > now() then raise exception 'Il negozio apre con la stagione.' using errcode = 'P0001'; end if;
  select * into p from premi where id = p_premio and prezzo is not null and stato = 'anteprima';
  if not found then raise exception 'Questa skin non è in vendita.' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('negozio:' || io::text));
  if exists (select 1 from premi_presi where profile_id = io and premio_id = p.id) then
    raise exception 'È già tua.' using errcode = 'P0001'; end if;
  saldo := stelle_da_spendere();
  if saldo < p.prezzo then
    raise exception 'Ti mancano % stelle.', p.prezzo - saldo using errcode = 'P0001'; end if;
  insert into spese_stelle (profile_id, premio_id, stelle) values (io, p.id, p.prezzo);
  insert into premi_presi (profile_id, premio_id) values (io, p.id) on conflict do nothing;
  return jsonb_build_object('premio', p.id, 'saldo', saldo - p.prezzo);
end $$;
revoke all on function public.negozio_compra(text) from public, anon;
grant execute on function public.negozio_compra(text) to authenticated;
