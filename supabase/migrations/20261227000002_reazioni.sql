-- Reazioni in partita (Fase 2, sì di Daniele del 19/12/2026): sei faccine fisse, niente testo libero
-- (i giocatori possono essere bambini). Le scrive solo la funzione «gioca» (azione «reazione»), che
-- controlla chi partecipa, la faccina e i limiti (una ogni 3 secondi, 20 a partita). Le leggono solo
-- i due giocatori del duello. Chi le spegne nel Profilo non le vede e non ne manda (scelta sul dispositivo).
create table if not exists public.reazioni (
  id bigint generated always as identity primary key,
  duello_id uuid not null references public.duels (id) on delete cascade,
  da uuid not null references public.profiles (id) on delete cascade,
  faccina text not null check (faccina in ('applauso', 'wow', 'fuoco', 'stretta', 'fiu', 'festa')),
  creata_il timestamptz not null default now()
);
create index if not exists reazioni_duello on public.reazioni (duello_id, da, creata_il desc);

alter table public.reazioni enable row level security;
drop policy if exists "reazioni dei due giocatori" on public.reazioni;
create policy "reazioni dei due giocatori" on public.reazioni for select to authenticated
  using (exists (select 1 from public.duels d where d.id = duello_id and auth.uid() in (d.challenger_id, d.opponent_id)));
revoke all on public.reazioni from public, anon, authenticated;
grant select on public.reazioni to authenticated;
grant select, insert, delete on public.reazioni to service_role;

-- Arrivano in diretta all'avversario (canale privato; le righe restano filtrate dalla regola qui sopra)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reazioni') then
    alter publication supabase_realtime add table public.reazioni;
  end if;
end $$;
