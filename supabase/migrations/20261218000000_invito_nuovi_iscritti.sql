-- Chi si registra mentre un torneo ufficiale aperto a tutti accetta iscrizioni
-- trova subito l'invito. Vale solo per i tornei in cui la Regia ha invitato tutti.
alter table public.tournaments add column if not exists invita_nuovi boolean not null default false;
comment on column public.tournaments.invita_nuovi is 'Invita da solo anche chi si registra dopo. Lo accende solo la funzione "regia".';

create or replace function public.invita_nuovi_guardia()
returns trigger language plpgsql set search_path = public as $$
begin
  if dal_browser() then new.invita_nuovi := case when tg_op = 'UPDATE' then old.invita_nuovi else false end; end if;
  return new;
end $$;
create trigger invita_nuovi_guardia before insert or update on public.tournaments
  for each row execute function public.invita_nuovi_guardia();

create or replace function public.invita_nuovo_iscritto()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into tournament_invites (tournament_id, inviter_id, invitee_id, invitee_username, status)
  select t.id, t.organizer, new.id, coalesce(new.username, new.display_name), 'pending'
  from tournaments t
  where t.invita_nuovi and t.ufficiale and not t.riservato and t.status = 'iscrizione' and t.organizer <> new.id
    and (t.iscrizioni_fino is null or t.iscrizioni_fino > now())
    and (select count(*) from tournament_players p where p.tournament_id = t.id) < least(coalesce(t.max_players, 32), 32)
  on conflict (tournament_id, invitee_id) do nothing;
  return null;
exception when others then
  -- Un invito mancato (per esempio tornei in pausa) non deve mai impedire la registrazione
  raise warning 'invito al nuovo iscritto non creato: %', sqlerrm;
  return null;
end $$;
create trigger invita_nuovo_iscritto after insert on public.profiles
  for each row execute function public.invita_nuovo_iscritto();
revoke all on function public.invita_nuovo_iscritto(), public.invita_nuovi_guardia() from public, anon, authenticated;
