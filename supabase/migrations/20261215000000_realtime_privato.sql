-- Canali in tempo reale solo per chi ha fatto login.
-- Il gioco apre i canali come "privati": Supabase controlla queste regole
-- prima di farli entrare. Senza login (solo chiave pubblica) non si entra.
-- I dati delle tabelle restano filtrati dalle loro regole (RLS) come prima.

drop policy if exists "realtime: chi ha fatto login ascolta" on realtime.messages;
create policy "realtime: chi ha fatto login ascolta" on realtime.messages
  for select to authenticated
  using (true);

-- Annunciarsi ("sta guardando") solo nei canali di presenza del gioco.
drop policy if exists "realtime: presenza nei canali viewing" on realtime.messages;
create policy "realtime: presenza nei canali viewing" on realtime.messages
  for insert to authenticated
  with check (realtime.messages.extension = 'presence' and realtime.topic() like 'viewing-%');
