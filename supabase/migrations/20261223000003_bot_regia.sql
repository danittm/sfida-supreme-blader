-- Solo chi gestisce il gioco sa quali profili sono bot (nel gioco vede 🤖 accanto al loro nome).
-- Gli altri giocatori leggono la tabella vuota.
grant select on public.bot to authenticated;
drop policy if exists "bot visti dalla regia" on public.bot;
create policy "bot visti dalla regia" on public.bot for select to authenticated
  using (public.sono_amministratore());
