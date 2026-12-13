-- PARTE B: da applicare SOLO quando il gioco nuovo è online da 1-2 giorni.
-- Toglie dalla tabella pubblica dei profili le vecchie colonne di età e comune
-- (già vuote dalla parte A) e il meccanismo di transizione.
drop trigger if exists profiles_private_mirror on public.profiles;
drop function if exists public.profiles_private_mirror();
alter table public.profiles drop column if exists eta;
alter table public.profiles drop column if exists citta;
alter table public.profiles drop column if exists provincia;
alter table public.profiles drop column if exists regione;
