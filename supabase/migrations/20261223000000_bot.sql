-- Avversari automatici (decisione di Daniele del 16/12/2026).
-- Cinque profili che giocano da soli: accettano le sfide, fanno le loro mosse
-- subito e ogni tanto sfidano chi gioca (funzione "gioca", azione "sveglia").
-- L'elenco sta in una tabella che vedono solo il server e la Regia: nel gioco
-- sono profili come gli altri. Per spegnerne uno: update bot set attivo = false.
-- Per spegnerli tutti: update bot set attivo = false (le partite in corso si fermano).

create table if not exists public.bot (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  lega text not null check (lega in ('attacco', 'difesa', 'resistenza')),
  attivo boolean not null default true,
  creato timestamptz not null default now()
);
alter table public.bot enable row level security;
revoke all on public.bot from public, anon, authenticated;
grant select, insert, update, delete on public.bot to service_role;

insert into public.profiles (id, display_name, username, avatar, deck, username_default) values
  ('b0700000-0000-4000-8000-000000000001', 'Leo',   'leo_spin',      'avatar-2', '{"lega":"attacco","combos":[{"lama":"squalo","punta":"flat","ratchet":"5-70"},{"lama":"dran","punta":"rush","ratchet":"9-80"},{"lama":"cavaliere","punta":"needle","ratchet":"4-60"}]}', false),
  ('b0700000-0000-4000-8000-000000000002', 'Giuly', 'giuly_star',    'avatar-5', '{"lega":"difesa","combos":[{"lama":"cavaliere","punta":"needle","ratchet":"4-60"},{"lama":"unicorno","punta":"ball","ratchet":"3-60"},{"lama":"hells","punta":"point","ratchet":"5-70"}]}', false),
  ('b0700000-0000-4000-8000-000000000003', 'Tommy', 'tommy_vortice', 'avatar-7', '{"lega":"resistenza","combos":[{"lama":"mago","punta":"orb","ratchet":"3-60"},{"lama":"unicorno","punta":"ball","ratchet":"4-60"},{"lama":"squalo","punta":"rush","ratchet":"9-80"}]}', false),
  ('b0700000-0000-4000-8000-000000000004', 'Sofi',  'sofi_orbita',   'avatar-4', '{"lega":"attacco","combos":[{"lama":"hells","punta":"flat","ratchet":"9-80"},{"lama":"squalo","punta":"point","ratchet":"5-70"},{"lama":"mago","punta":"ball","ratchet":"3-60"}]}', false),
  ('b0700000-0000-4000-8000-000000000005', 'Marco', 'marco_titano',  'avatar-8', '{"lega":"difesa","combos":[{"lama":"cavaliere","punta":"ball","ratchet":"4-60"},{"lama":"dran","punta":"rush","ratchet":"5-70"},{"lama":"unicorno","punta":"needle","ratchet":"3-60"}]}', false)
on conflict (id) do nothing;

insert into public.bot (profile_id, lega) values
  ('b0700000-0000-4000-8000-000000000001', 'attacco'),
  ('b0700000-0000-4000-8000-000000000002', 'difesa'),
  ('b0700000-0000-4000-8000-000000000003', 'resistenza'),
  ('b0700000-0000-4000-8000-000000000004', 'attacco'),
  ('b0700000-0000-4000-8000-000000000005', 'difesa')
on conflict (profile_id) do nothing;
