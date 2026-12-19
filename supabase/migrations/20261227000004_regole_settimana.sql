-- Settimane a regola speciale (Fase 2, sì di Daniele del 19/12/2026).
-- A turno una settimana normale e una speciale (Arena stretta, Notte lunga, Muro): il giro parte dalla settimana del
-- lancio (lunedì 4 gennaio 2027 = normale). Ogni partita si ricorda la regola con cui è nata, come i valori dei pezzi
-- (valori_v), e la tiene fino alla fine; i tornei tengono la regola della loro prima partita.
-- Dalla regia si spengono (interruttore «regole»): da quel momento le partite nuove sono normali.
-- regole_calendario: settimane decise a mano (scrive solo il server; serve anche alle prove).

alter table public.impostazioni drop constraint if exists impostazioni_chiave_check;
alter table public.impostazioni add constraint impostazioni_chiave_check
  check (chiave in ('iscrizioni', 'duelli', 'tornei', 'club', 'manutenzione', 'regole'));
insert into public.impostazioni (chiave, acceso) values ('regole', true) on conflict do nothing;

create table if not exists public.regole_calendario (
  settimana timestamptz primary key,
  regola text not null check (regola in ('normale', 'arena', 'notte', 'muro'))
);
alter table public.regole_calendario enable row level security;
revoke all on public.regole_calendario from public, anon, authenticated;
grant select, insert, update, delete on public.regole_calendario to service_role;

create or replace function public.regola_settimana(t timestamptz default now()) returns text
language sql stable security definer set search_path = public as $$
  select case
    when not coalesce((select acceso from impostazioni where chiave = 'regole'), true) then 'normale'
    else coalesce(
      (select regola from regole_calendario where settimana = public.settimana_inizio(t)),
      (select case when (((n % 2) + 2) % 2) = 0 then 'normale'
                   else (array['arena', 'notte', 'muro'])[1 + ((((floor(n / 2.0))::int % 3) + 3) % 3)] end
         from (select floor(extract(epoch from public.settimana_inizio(t) - timestamptz '2027-01-04 00:00 Europe/Rome') / 604800)::int as n) x))
  end
$$;
revoke all on function public.regola_settimana(timestamptz) from public;
grant execute on function public.regola_settimana(timestamptz) to anon, authenticated, service_role;

alter table public.duels add column if not exists regola text not null default 'normale';
alter table public.matches add column if not exists regola text not null default 'normale';

-- Ogni partita si ricorda valori e regola con cui è nata e li tiene fino alla fine (anche se il browser prova a cambiarli)
create or replace function public.valori_partita()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.valori_v := coalesce((select max(versione) from valori_gioco), 0);
    if tg_table_name = 'matches' then
      new.regola := coalesce((select m.regola from matches m where m.tournament_id = new.tournament_id order by m.created_at limit 1),
                             public.regola_settimana());
    else
      new.regola := public.regola_settimana();
    end if;
  else
    new.valori_v := old.valori_v;
    new.regola := old.regola;
  end if;
  return new;
end $$;
