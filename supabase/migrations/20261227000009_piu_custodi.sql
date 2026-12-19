-- Più avversari automatici (scelta di Daniele del 19/12/2026: «più custodi automatici, si può giocare sempre»).
-- Da 5 a 12: quattro per Lega. Le partite lampo con loro non hanno più limite al giorno (funzione gioca);
-- oltre il tetto del giorno non si guadagnano stelle (6 al giorno, già prima) né XP (10 partite al giorno, motore).
insert into public.profiles (id, display_name, username, avatar, deck, username_default) values
  ('b0700000-0000-4000-8000-000000000006', 'Ale',    'ale_cometa',    'avatar-1', '{"lega":"resistenza","combos":[{"lama":"unicorno","punta":"orb","ratchet":"3-60"},{"lama":"mago","punta":"ball","ratchet":"4-60"},{"lama":"dran","punta":"point","ratchet":"5-70"}]}', false),
  ('b0700000-0000-4000-8000-000000000007', 'Nina',   'nina_luna',     'avatar-3', '{"lega":"resistenza","combos":[{"lama":"mago","punta":"orb","ratchet":"4-60"},{"lama":"hells","punta":"ball","ratchet":"3-60"},{"lama":"cavaliere","punta":"needle","ratchet":"5-70"}]}', false),
  ('b0700000-0000-4000-8000-000000000008', 'Fede',   'fede_meteora',  'avatar-6', '{"lega":"attacco","combos":[{"lama":"dran","punta":"flat","ratchet":"9-80"},{"lama":"squalo","punta":"rush","ratchet":"5-70"},{"lama":"unicorno","punta":"point","ratchet":"4-60"}]}', false),
  ('b0700000-0000-4000-8000-000000000009', 'Bea',    'bea_galassia',  'avatar-5', '{"lega":"difesa","combos":[{"lama":"cavaliere","punta":"needle","ratchet":"3-60"},{"lama":"hells","punta":"ball","ratchet":"4-60"},{"lama":"squalo","punta":"point","ratchet":"5-70"}]}', false),
  ('b0700000-0000-4000-8000-000000000010', 'Matti',  'matti_nebula',  'avatar-2', '{"lega":"difesa","combos":[{"lama":"unicorno","punta":"ball","ratchet":"4-60"},{"lama":"cavaliere","punta":"point","ratchet":"5-70"},{"lama":"mago","punta":"needle","ratchet":"3-60"}]}', false),
  ('b0700000-0000-4000-8000-000000000011', 'Gio',    'gio_eclissi',   'avatar-8', '{"lega":"resistenza","combos":[{"lama":"hells","punta":"orb","ratchet":"3-60"},{"lama":"unicorno","punta":"ball","ratchet":"5-70"},{"lama":"squalo","punta":"rush","ratchet":"4-60"}]}', false),
  ('b0700000-0000-4000-8000-000000000012', 'Vale',   'vale_vortice',  'avatar-4', '{"lega":"attacco","combos":[{"lama":"squalo","punta":"flat","ratchet":"9-80"},{"lama":"hells","punta":"rush","ratchet":"5-70"},{"lama":"cavaliere","punta":"point","ratchet":"4-60"}]}', false)
on conflict (id) do nothing;

insert into public.bot (profile_id, lega) values
  ('b0700000-0000-4000-8000-000000000006', 'resistenza'),
  ('b0700000-0000-4000-8000-000000000007', 'resistenza'),
  ('b0700000-0000-4000-8000-000000000008', 'attacco'),
  ('b0700000-0000-4000-8000-000000000009', 'difesa'),
  ('b0700000-0000-4000-8000-000000000010', 'difesa'),
  ('b0700000-0000-4000-8000-000000000011', 'resistenza'),
  ('b0700000-0000-4000-8000-000000000012', 'attacco')
on conflict (profile_id) do nothing;
