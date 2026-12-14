-- Parte B, SOLO dopo il sito nuovo: converte chi ha salvato nel frattempo e cancella per sempre età esatta e comune.
update public.profiles_private set fascia_eta =
  case when eta < 10 then 'meno di 10' when eta < 14 then '10-13' when eta < 18 then '14-17' else '18 o più' end
  where eta is not null and fascia_eta is null;
alter table public.profiles_private drop column if exists eta, drop column if exists citta;
