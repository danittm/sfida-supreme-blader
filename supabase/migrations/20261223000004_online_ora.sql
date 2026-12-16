-- Giocatori online ora, solo come numero per la Regia (chiesto da Daniele il 16/12).
-- «Online» = gioco aperto e in uso (un tocco negli ultimi 2 minuti): il gioco lo segnala già
-- ogni minuto con uso_segna. Qui si tiene solo l'ultimo segnale di ogni telefono, con il codice
-- casuale della settimana (mai l'account), e dopo 10 minuti si cancella.
create table if not exists public.uso_ora (
  codice uuid primary key,
  visto timestamptz not null default now()
);
alter table public.uso_ora enable row level security;
revoke all on public.uso_ora from anon, authenticated;
grant select, insert, update, delete on public.uso_ora to service_role;

-- Uguale alla versione di 20261222000002, più le due righe di uso_ora dopo il controllo dei secondi.
create or replace function public.uso_segna(p_accesso uuid, p_codice uuid, p_sezioni jsonb, p_sistema text, p_icona boolean)
returns void language plpgsql security definer set search_path = public as $$
declare oggi date := (now() at time zone 'Europe/Rome')::date; ora integer := extract(hour from now() at time zone 'Europe/Rome');
  sis text := case when p_sistema in ('iPhone', 'iPad', 'Android', 'Windows', 'Mac') then p_sistema else 'Altro' end;
  tot numeric := 0; k text; v numeric; piu jsonb := '{}'; a uso_accessi; nuovo boolean;
begin
  -- L'account serve solo a tenere fuori gli estranei: chi chiama non viene scritto da nessuna parte
  if auth.uid() is null or p_accesso is null or p_codice is null or jsonb_typeof(p_sezioni) is distinct from 'object' then return; end if;
  foreach k in array array['club', 'combo', 'home', 'offline', 'online', 'premi', 'profilo', 'sfide', 'tornei'] loop
    if jsonb_typeof(p_sezioni -> k) = 'number' then
      v := least(600 - tot, greatest(0, round((p_sezioni ->> k)::numeric))); -- al massimo 10 minuti per invio
      if v > 0 then piu := piu || jsonb_build_object(k, v); tot := tot + v; end if;
    end if;
  end loop;
  if tot = 0 then return; end if;
  -- Online ora: un segnale per telefono, cancellato dopo 10 minuti
  delete from uso_ora where visto < now() - interval '10 minutes';
  insert into uso_ora (codice, visto) values (p_codice, now()) on conflict (codice) do update set visto = excluded.visto;
  select * into a from uso_accessi where id = p_accesso for update;
  nuovo := a.id is null;
  if nuovo then
    if (select count(*) from uso_accessi where giorno = oggi) >= 5000 then return; end if;
    insert into uso_accessi (id, codice, fascia, secondi, sezioni, sistema, icona)
      values (p_accesso, p_codice, case when ora < 6 then 'notte' when ora < 13 then 'mattina' when ora < 19 then 'pomeriggio' else 'sera' end, tot, piu, sis, coalesce(p_icona, false))
      on conflict (id) do nothing;
  else
    if a.codice <> p_codice or a.secondi > 43200 then return; end if;
    update uso_accessi set secondi = secondi + tot, sezioni = a.sezioni ||
      (select jsonb_object_agg(key, value::text::numeric + coalesce((a.sezioni ->> key)::numeric, 0)) from jsonb_each(piu)) where id = p_accesso;
  end if;
  insert into uso_gioco as u (giorno, tipo, voce, secondi) select oggi, 'sezione', key, value::text::numeric from jsonb_each(piu) order by key
    on conflict (giorno, tipo, voce) do update set secondi = u.secondi + excluded.secondi;
  insert into uso_gioco as u (giorno, tipo, voce, secondi, accessi) values (oggi, 'sistema', sis, tot, nuovo::int)
    on conflict (giorno, tipo, voce) do update set secondi = u.secondi + excluded.secondi, accessi = u.accessi + excluded.accessi;
end $$;
revoke all on function public.uso_segna(uuid, uuid, jsonb, text, boolean) from public, anon, authenticated;
grant execute on function public.uso_segna(uuid, uuid, jsonb, text, boolean) to authenticated;

-- Solo il numero, per la funzione regia: telefoni con un segnale negli ultimi 3 minuti
create or replace function public.regia_online()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from uso_ora where visto > now() - interval '3 minutes';
$$;
revoke all on function public.regia_online() from public, anon, authenticated;
grant execute on function public.regia_online() to service_role;
