-- Richieste di accesso ai club (richiesta di Daniele del 16/12/2026).
-- Un Custode scorre i club e chiede di entrare; il proprietario accetta o
-- rifiuta dalla pagina del club. Una riga = una richiesta in attesa: rifiutare
-- o ritirare la cancella, accettare (funzione qui sotto) aggiunge il membro.

create table if not exists public.club_richieste (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (club_id, profile_id)
);
alter table public.club_richieste enable row level security;
revoke all on public.club_richieste from public, anon, authenticated;
grant select, insert, delete on public.club_richieste to authenticated;
grant select, insert, update, delete on public.club_richieste to service_role;

create policy "club_richieste read" on public.club_richieste for select to authenticated
  using (profile_id = auth.uid() or public.is_club_owner(club_id));
create policy "club_richieste insert" on public.club_richieste for insert to authenticated
  with check (profile_id = auth.uid() and not public.is_club_member(club_id));
create policy "club_richieste delete" on public.club_richieste for delete to authenticated
  using (profile_id = auth.uid() or public.is_club_owner(club_id));

create trigger blocchi_regia before insert on public.club_richieste
  for each row execute function public.blocchi_regia('club');

-- Il proprietario accetta: il richiedente entra nel club (al massimo 5 club non suoi)
create or replace function public.club_accetta_richiesta(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare r public.club_richieste;
begin
  select * into r from club_richieste where id = p_id;
  if r.id is null then return 'La richiesta non c''è più.'; end if;
  if not is_club_owner(r.club_id) then return 'Solo il proprietario del club può accettare.'; end if;
  if (select count(*) from club_members m join clubs c on c.id = m.club_id
      where m.profile_id = r.profile_id and c.owner_id <> r.profile_id) >= 5 then
    delete from club_richieste where id = p_id;
    return 'Questo Custode fa già parte di 5 club: non può entrare in altri.';
  end if;
  insert into club_members (club_id, profile_id, role) values (r.club_id, r.profile_id, 'member')
    on conflict do nothing;
  delete from club_richieste where id = p_id;
  delete from club_invites where club_id = r.club_id and to_profile = r.profile_id and status = 'pending';
  return null;
end $$;
revoke all on function public.club_accetta_richiesta(uuid) from public, anon;
grant execute on function public.club_accetta_richiesta(uuid) to authenticated;

