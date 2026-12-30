-- Dove si ferma chi prova senza account (sì di Daniele del 30/12/2026): tre voci in più nelle stesse somme per giorno.
--   premio   ha toccato «Tieni il premio» dopo la prima partita
--   codice   ha chiesto il codice per registrarsi
--   tornato  ha riaperto il gioco in un altro giorno, ancora senza account
-- Come le altre voci sulle persone: una volta per dispositivo, nel giorno della prima visita, senza nessun codice.
alter table public.uso_ospiti drop constraint if exists uso_ospiti_voce_check;
alter table public.uso_ospiti add constraint uso_ospiti_voce_check check (voce in
  ('entrati', 'giocato', 'premio', 'codice', 'tornato', 'iscritti_prima', 'iscritti_dopo', 'rientrati_prima', 'rientrati_dopo', 'iniziate', 'finite'));

create or replace function public.ospite_segna(p_dal date, p_voci jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; k text; v integer; partite boolean;
begin
  if jsonb_typeof(p_voci) is distinct from 'object' then return; end if;
  foreach k in array array['codice', 'entrati', 'finite', 'giocato', 'iniziate', 'iscritti_dopo', 'iscritti_prima', 'premio', 'rientrati_dopo', 'rientrati_prima', 'tornato'] loop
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
