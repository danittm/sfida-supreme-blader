-- Premi: skin e pezzi nuovi, per ora solo in anteprima (si provano contro il
-- computer). Li crea la Regia; chi gioca li legge soltanto.
create table if not exists public.premi (
  id text primary key check (id ~ '^x-[a-z0-9-]{2,40}$'),   -- mai uguale a un pezzo del catalogo
  tipo text not null check (tipo in ('skin', 'pezzo')),
  kind text not null check (kind in ('lame', 'ratchet', 'punte')),
  base text,                                                -- solo skin: la Lama di cui cambia l'aspetto
  nome text not null check (char_length(nome) between 1 and 24),
  type text check (type in ('attacco', 'difesa', 'resistenza')),
  a smallint check (a between 0 and 12),
  d smallint check (d between 0 and 12),
  s smallint check (s between 0 and 12),
  icona text check (char_length(icona) <= 8),
  immagine text,                                            -- "assets/premio-….jpg" oppure nome del file nel deposito "premi"
  potere text check (potere in ('scudo', 'rimonta', 'finale', 'altalena')),
  punti integer check (punti between 1 and 100000),         -- Punti del mese; null = regalo a chi gioca nella beta
  stato text not null default 'bozza' check (stato in ('bozza', 'anteprima')),
  creato_il timestamptz not null default now(),
  check ((tipo = 'skin' and kind = 'lame' and base is not null and potere is null)
      or (tipo = 'pezzo' and base is null and type is not null and a is not null and d is not null and s is not null))
);
alter table public.premi enable row level security;
revoke all on public.premi from anon, authenticated;
grant select on public.premi to authenticated;
grant select, insert, update, delete on public.premi to service_role;
create policy "premi in anteprima" on public.premi for select to authenticated using (stato = 'anteprima');

-- Immagini caricate dalla Regia: si leggono con il loro indirizzo, le scrive solo il server
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('premi', 'premi', true, 409600, array['image/jpeg']) on conflict (id) do nothing;

insert into public.premi (id, tipo, kind, base, nome, type, a, d, s, icona, immagine, potere, punti, stato) values
  ('x-cometa-pioniere', 'skin', 'lame', 'dran', 'Cometa Pioniere', null, null, null, null, null, 'assets/premio-cometa-pioniere.jpg', null, null, 'anteprima'),
  ('x-supernova-natale', 'skin', 'lame', 'squalo', 'Supernova Natale', null, null, null, null, null, 'assets/premio-supernova-natale.jpg', null, 50, 'anteprima'),
  ('x-vortice', 'pezzo', 'punte', null, 'Vortice', 'resistenza', 4, 3, 6, '🌀', null, null, 120, 'anteprima'),
  ('x-titano-galassia', 'skin', 'lame', 'cavaliere', 'Titano Galassia', null, null, null, null, null, 'assets/premio-titano-galassia.jpg', null, 200, 'anteprima'),
  ('x-7-70', 'pezzo', 'ratchet', null, '7-70', 'difesa', 3, 4, 3, '🛰️', null, null, 300, 'anteprima'),
  ('x-eclissi', 'pezzo', 'lame', null, 'Eclissi', 'difesa', 4, 7, 4, '🌒', 'assets/premio-eclissi.jpg', 'scudo', 450, 'anteprima')
on conflict (id) do nothing;
