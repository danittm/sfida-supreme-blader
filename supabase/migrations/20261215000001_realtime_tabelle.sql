-- Tabelle che inviano aggiornamenti in tempo reale al gioco.
-- Online erano già impostate dal pannello (lo scaricamento dello schema non le include):
-- qui sono scritte per la copia locale e come documentazione. Non cambia nulla se ci sono già.
do $$
declare t text;
begin
  foreach t in array array['tournaments','tournament_players','matches','duels',
                           'tournament_invites','clubs','club_members','club_invites'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
