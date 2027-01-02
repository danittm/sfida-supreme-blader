-- Cambio di Lega una volta al mese (sì di Daniele del 2/1/2027): le stelle restano, la scelta pesa.
-- Mese = mese di calendario, ora italiana. La prima scelta non conta come cambio: chi ha sbagliato può correggere subito.
-- Uscire dalla Lega si può sempre, ma rientrare in un popolo diverso conta come cambio.
-- Solo aggiunte: chi ha già una Lega la tiene e ha il suo primo cambio libero.
create table if not exists public.lega_cambi (
  profile_id   uuid primary key references public.profiles(id) on delete cascade,
  lega         text not null check (lega in ('attacco', 'difesa', 'resistenza')),
  cambiata_il  timestamptz
);
alter table public.lega_cambi enable row level security;
revoke all on public.lega_cambi from public, anon, authenticated;
grant select on public.lega_cambi to authenticated;
grant all on public.lega_cambi to service_role;
drop policy if exists "leggo il mio cambio" on public.lega_cambi;
create policy "leggo il mio cambio" on public.lega_cambi for select to authenticated using (profile_id = auth.uid());

create or replace function public.lega_mese() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  popoli constant text[] := array['attacco', 'difesa', 'resistenza'];
  nuova text := new.deck ->> 'lega'; prima text := old.deck ->> 'lega'; r lega_cambi; c_e boolean;
begin
  -- Vale per chi gioca dal sito; server e Regia non hanno limiti
  if auth.uid() is null then return new; end if;
  if not coalesce(nuova = any(popoli), false) then nuova := null; end if;
  if not coalesce(prima = any(popoli), false) then prima := null; end if;
  select * into r from lega_cambi where profile_id = new.id for update;
  c_e := found;
  if not c_e then
    if coalesce(prima, nuova) is null then return new; end if;
    insert into lega_cambi (profile_id, lega) values (new.id, coalesce(prima, nuova)) on conflict (profile_id) do nothing;
    select * into r from lega_cambi where profile_id = new.id for update;
  end if;
  if nuova is null or nuova = r.lega then return new; end if;
  if r.cambiata_il is not null and date_trunc('month', r.cambiata_il at time zone 'Europe/Rome') = date_trunc('month', now() at time zone 'Europe/Rome') then
    raise exception 'lega_mese' using hint = 'La Lega si cambia una volta al mese.';
  end if;
  update lega_cambi set lega = nuova, cambiata_il = now() where profile_id = new.id;
  return new;
end $$;
revoke all on function public.lega_mese() from public, anon, authenticated;
drop trigger if exists lega_mese on public.profiles;
create trigger lega_mese before update of deck on public.profiles for each row
  when (new.deck is distinct from old.deck) execute function public.lega_mese();
