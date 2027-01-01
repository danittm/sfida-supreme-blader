-- TORNEI IN UNA SERA: turni da 15 minuti. Solo aggiunte: i tornei già creati non cambiano.
alter table public.tournaments
  add column if not exists minuti_turno integer check (minuti_turno is null or minuti_turno = 15);
alter table public.tournaments drop constraint if exists tournaments_un_solo_tempo;
alter table public.tournaments add constraint tournaments_un_solo_tempo check (ore_turno is null or minuti_turno is null);
comment on column public.tournaments.minuti_turno is 'Turni brevi, torneo in una sera. In alternativa a ore_turno.';

-- Come il resto dei tempi, dopo la creazione non si cambia dal browser.
create or replace function public.minuti_turno_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if dal_browser() then new.minuti_turno := old.minuti_turno; end if;
  return new;
end $$;
revoke all on function public.minuti_turno_guardia() from public, anon, authenticated;
drop trigger if exists minuti_turno_guardia on public.tournaments;
create trigger minuti_turno_guardia before update on public.tournaments
  for each row execute function public.minuti_turno_guardia();
