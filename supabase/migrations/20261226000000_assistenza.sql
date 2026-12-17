-- Assistenza nel gioco (scelta di Daniele del 15/12, per il lancio del 5/1):
-- il giocatore con account manda una segnalazione (problema, account, idea, altro)
-- con versione del gioco e tipo di dispositivo. La legge solo la Regia (funzione
-- «regia», service_role). Il giocatore non legge né cambia le segnalazioni: le
-- manda soltanto, con la funzione segnala(), al massimo 5 al giorno.
create table if not exists public.segnalazioni (
  id bigint generated always as identity primary key,
  profile_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('gioco', 'account', 'idea', 'altro')),
  testo text not null check (char_length(testo) between 3 and 1000),
  versione text check (char_length(versione) <= 20),
  dispositivo text check (char_length(dispositivo) <= 40),
  creata_il timestamptz not null default now(),
  risolta_il timestamptz
);
create index if not exists segnalazioni_aperte on public.segnalazioni (creata_il desc) where risolta_il is null;
create index if not exists segnalazioni_chi on public.segnalazioni (profile_id, creata_il desc);

alter table public.segnalazioni enable row level security;
-- Nessuna regola per authenticated: senza regole RLS non passa nulla.
revoke all on public.segnalazioni from public, anon, authenticated;
grant select, insert, update, delete on public.segnalazioni to service_role;

create or replace function public.segnala(p_tipo text, p_testo text, p_versione text, p_dispositivo text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  io uuid := auth.uid();
  t text := btrim(coalesce(p_testo, ''));
  nuovo bigint;
begin
  if io is null then raise exception 'login richiesto'; end if;
  if p_tipo is null or p_tipo not in ('gioco', 'account', 'idea', 'altro') then raise exception 'Scegli di che cosa si tratta.'; end if;
  if char_length(t) < 3 then raise exception 'Scrivi qualche parola in più.'; end if;
  if (select count(*) from segnalazioni where profile_id = io and creata_il > now() - interval '1 day') >= 5 then
    raise exception 'Hai già mandato 5 messaggi oggi: riprova domani.';
  end if;
  insert into segnalazioni (profile_id, tipo, testo, versione, dispositivo)
  values (io, p_tipo, left(t, 1000), left(btrim(coalesce(p_versione, '')), 20), left(btrim(coalesce(p_dispositivo, '')), 40))
  returning id into nuovo;
  return nuovo;
end;
$$;
revoke all on function public.segnala(text, text, text, text) from public, anon;
grant execute on function public.segnala(text, text, text, text) to authenticated;
