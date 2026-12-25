-- Chi gioca senza account, solo come numeri per la Regia (chiesto da Daniele il 25/12/2026).
-- Il server tiene soltanto somme per giorno: nessun codice, nessun indirizzo, niente sul dispositivo.
-- È il telefono a ricordare se ha già contato la sua visita, la prima partita o l'iscrizione.
--   entrati          telefoni che hanno aperto e toccato il gioco senza account (una volta sola)
--   giocato          di questi, quelli che hanno iniziato almeno una partita
--   iscritti_prima / iscritti_dopo    si sono registrati senza aver giocato / dopo aver giocato
--   rientrati_prima / rientrati_dopo  avevano già un account e sono solo rientrati: non sono ospiti
--   iniziate, finite partite degli ospiti (contro il computer o sullo stesso telefono)
-- Le voci sulle persone vanno nel giorno della prima visita, le partite nel giorno in cui si giocano.
create table if not exists public.uso_ospiti (
  giorno date not null,
  voce text not null check (voce in ('entrati', 'giocato', 'iscritti_prima', 'iscritti_dopo', 'rientrati_prima', 'rientrati_dopo', 'iniziate', 'finite')),
  n integer not null default 0 check (n >= 0),
  primary key (giorno, voce)
);
alter table public.uso_ospiti enable row level security;
revoke all on public.uso_ospiti from anon, authenticated;
grant select, insert, update, delete on public.uso_ospiti to service_role;

-- La può chiamare anche chi non è entrato (anon): può solo aggiungere a queste somme, poco per volta,
-- e non legge nulla. Oltre 5000 al giorno per voce non si conta più.
create or replace function public.ospite_segna(p_dal date, p_voci jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; k text; v integer; partite boolean;
begin
  if jsonb_typeof(p_voci) is distinct from 'object' then return; end if;
  foreach k in array array['entrati', 'finite', 'giocato', 'iniziate', 'iscritti_dopo', 'iscritti_prima', 'rientrati_dopo', 'rientrati_prima'] loop
    if jsonb_typeof(p_voci -> k) = 'number' then
      partite := k in ('iniziate', 'finite');
      v := least(case when partite then 20 else 1 end, greatest(0, trunc((p_voci ->> k)::numeric)));
      if v > 0 then
        insert into uso_ospiti as u (giorno, voce, n)
          values (case when partite then oggi else least(oggi, greatest(oggi - 90, coalesce(p_dal, oggi))) end, k, v)
          on conflict (giorno, voce) do update set n = least(5000, u.n + excluded.n);
      end if;
    end if;
  end loop;
end $$;
revoke all on function public.ospite_segna(date, jsonb) from public, anon, authenticated;
grant execute on function public.ospite_segna(date, jsonb) to anon, authenticated;
