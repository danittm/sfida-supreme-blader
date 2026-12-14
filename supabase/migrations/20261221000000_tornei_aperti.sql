-- «Tornei aperti»: chi crea un torneo sceglie se lasciarlo entrare solo con
-- invito o codice (come prima) o se farlo comparire a tutti.
alter table public.tournaments add column if not exists aperto boolean not null default false;
comment on column public.tournaments.aperto is 'Compare a tutti in «Tornei aperti». Lo sceglie l''organizzatore; mai per i tornei di club.';
-- Quelli già creati dai giocatori restano privati; gli ufficiali per tutti compaiono
update public.tournaments set aperto = true where ufficiale and not riservato;

-- Dal browser lo cambia solo l'organizzatore, finché le iscrizioni sono in corso
create or replace function public.aperto_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if dal_browser() and tg_op = 'UPDATE' and (auth.uid() is distinct from old.organizer or old.status <> 'iscrizione' or old.ufficiale) then
    new.aperto := old.aperto; end if;
  new.aperto := coalesce(new.aperto, false)
    and case when tg_op = 'UPDATE' then old.club_id is null and not old.riservato else true end
    and new.club_id is null;
  return new;
end $$;
revoke all on function public.aperto_guardia() from public, anon, authenticated;
create trigger aperto_guardia before insert or update on public.tournaments
  for each row execute function public.aperto_guardia();

-- I tornei a cui chi chiede può iscriversi davvero, adesso
create or replace function public.tornei_aperti()
returns table (torneo jsonb, iscritti integer, organizza text)
language sql stable security definer set search_path = public as $$
  select to_jsonb(t), n.quanti, p.display_name
  from tournaments t
  join profiles p on p.id = t.organizer
  cross join lateral (select count(*)::integer as quanti from tournament_players x where x.tournament_id = t.id) n
  where auth.uid() is not null and t.status = 'iscrizione'
    and (t.iscrizioni_fino is null or t.iscrizioni_fino > now())
    and n.quanti < least(coalesce(t.max_players, 32), 32)
    and (t.aperto or (t.riservato and t.club_id is not null and is_club_member(t.club_id)))
    and not exists (select 1 from tournament_players x where x.tournament_id = t.id and x.profile_id = auth.uid())
    and blocco_regia(auth.uid(), 'tornei') is null
  order by t.ufficiale desc, t.inizio_il nulls last, t.created_at desc
  limit 50;
$$;
revoke all on function public.tornei_aperti() from public, anon;
grant execute on function public.tornei_aperti() to authenticated;
