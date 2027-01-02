-- Torna al cambio di Lega libero. Il sito funziona lo stesso: senza tabella non mostra nessun limite.
drop trigger if exists lega_mese on public.profiles;
drop function if exists public.lega_mese();
drop table if exists public.lega_cambi;
