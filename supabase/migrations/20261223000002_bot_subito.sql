-- Sfida a un bot: il bot risponde subito, senza aspettare il giro dei 5 minuti.
-- Alla nuova sfida il database chiama la funzione "torneo" (come la sveglia)
-- chiedendo solo il turno dei bot; "torneo" lo passa a "gioca".
create or replace function public.sfida_a_bot()
returns trigger language plpgsql security definer set search_path = public as $$
declare s public.sveglia;
begin
  if new.status <> 'pending' or not exists (select 1 from bot where profile_id = new.opponent_id and attivo) then
    return null;
  end if;
  select * into s from sveglia where id = 1;
  if s.url is null then return null; end if; -- copia locale senza sveglia
  perform net.http_post(url := s.url, body := '{"azione":"sveglia","solo_bot":true}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sveglia', s.segreto), timeout_milliseconds := 30000);
  return null;
end $$;
revoke all on function public.sfida_a_bot() from public, anon, authenticated;

drop trigger if exists sfida_a_bot on public.duels;
create trigger sfida_a_bot after insert on public.duels
  for each row execute function public.sfida_a_bot();
