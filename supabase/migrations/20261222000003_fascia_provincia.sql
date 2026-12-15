-- Meno dati sui giocatori: fascia d'età al posto dell'età, provincia al posto del comune.
-- Parte A, prima del sito nuovo: aggiunge e converte. Le colonne vecchie restano finché il sito vecchio è online.
alter table public.profiles_private add column if not exists fascia_eta text
  check (fascia_eta in ('meno di 10', '10-13', '14-17', '18 o più'));
update public.profiles_private set fascia_eta =
  case when eta < 10 then 'meno di 10' when eta < 14 then '10-13' when eta < 18 then '14-17' else '18 o più' end
  where eta is not null and fascia_eta is null;

-- Online il server (service_role) non aveva il permesso di leggere profiles_private:
-- in Regia «Mostra» dati protetti falliva con «permission denied» (segnalato da Daniele il 15/12).
-- Serve anche ai conteggi di fascia d'età e provincia della Regia. Sul Mac il permesso c'era già.
grant select, insert, update, delete on public.profiles_private to service_role;
