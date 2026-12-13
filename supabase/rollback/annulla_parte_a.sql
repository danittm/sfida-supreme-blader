-- ANNULLA PARTE A: NON PIÙ UTILIZZABILE (la parte B è stata applicata il 13/12/2026). Tenuto solo come storico.
-- Rimette le regole di accesso com'erano il 13/12/2026 e riporta età e comune
-- nella tabella dei profili. Lascia tolti i permessi inutili (TRUNCATE ecc.):
-- il gioco non li usa. La tabella privata resta, come copia dei dati.
begin;
drop policy if exists "club_invites delete" on public.club_invites;
CREATE POLICY "club_invites delete" ON "public"."club_invites" FOR DELETE TO "authenticated" USING (true);
drop policy if exists "club_invites insert" on public.club_invites;
CREATE POLICY "club_invites insert" ON "public"."club_invites" FOR INSERT TO "authenticated" WITH CHECK (true);
drop policy if exists "club_invites read" on public.club_invites;
CREATE POLICY "club_invites read" ON "public"."club_invites" FOR SELECT TO "authenticated" USING (true);
drop policy if exists "club_invites update" on public.club_invites;
CREATE POLICY "club_invites update" ON "public"."club_invites" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);
drop policy if exists "club_members delete" on public.club_members;
CREATE POLICY "club_members delete" ON "public"."club_members" FOR DELETE TO "authenticated" USING (true);
drop policy if exists "club_members insert" on public.club_members;
CREATE POLICY "club_members insert" ON "public"."club_members" FOR INSERT TO "authenticated" WITH CHECK (true);
drop policy if exists "club_members update" on public.club_members;
CREATE POLICY "club_members update" ON "public"."club_members" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);
drop policy if exists "clubs delete" on public.clubs;
CREATE POLICY "clubs delete" ON "public"."clubs" FOR DELETE TO "authenticated" USING (true);
drop policy if exists "clubs insert" on public.clubs;
CREATE POLICY "clubs insert" ON "public"."clubs" FOR INSERT TO "authenticated" WITH CHECK (true);
drop policy if exists "clubs update" on public.clubs;
CREATE POLICY "clubs update" ON "public"."clubs" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);
drop policy if exists "create matches" on public.matches;
CREATE POLICY "create matches" ON "public"."matches" FOR INSERT TO "authenticated" WITH CHECK (true);
drop policy if exists "duels delete" on public.duels;
CREATE POLICY "duels delete" ON "public"."duels" FOR DELETE TO "authenticated" USING (true);
drop policy if exists "duels insert" on public.duels;
CREATE POLICY "duels insert" ON "public"."duels" FOR INSERT TO "authenticated" WITH CHECK (true);
drop policy if exists "duels update" on public.duels;
CREATE POLICY "duels update" ON "public"."duels" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);
drop policy if exists "join tournament" on public.tournament_players;
CREATE POLICY "join tournament" ON "public"."tournament_players" FOR INSERT TO "authenticated" WITH CHECK (("profile_id" = "auth"."uid"()));
drop policy if exists "tournament_invites delete" on public.tournament_invites;
CREATE POLICY "tournament_invites delete" ON "public"."tournament_invites" FOR DELETE TO "authenticated" USING (true);
drop policy if exists "tournament_invites insert" on public.tournament_invites;
CREATE POLICY "tournament_invites insert" ON "public"."tournament_invites" FOR INSERT TO "authenticated" WITH CHECK (true);
drop policy if exists "tournament_invites read" on public.tournament_invites;
CREATE POLICY "tournament_invites read" ON "public"."tournament_invites" FOR SELECT TO "authenticated" USING (true);
drop policy if exists "tournament_invites update" on public.tournament_invites;
CREATE POLICY "tournament_invites update" ON "public"."tournament_invites" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);
drop policy if exists "update matches" on public.matches;
CREATE POLICY "update matches" ON "public"."matches" FOR UPDATE TO "authenticated" USING (true);
drop policy if exists "update own profile" on public.profiles;
CREATE POLICY "update own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"()));
drop policy if exists "update players" on public.tournament_players;
CREATE POLICY "update players" ON "public"."tournament_players" FOR UPDATE TO "authenticated" USING (true);
drop policy if exists "update tournament" on public.tournaments;
CREATE POLICY "update tournament" ON "public"."tournaments" FOR UPDATE TO "authenticated" USING (true);
drop trigger if exists profiles_private_mirror on public.profiles;
drop function if exists public.profiles_private_mirror();
update public.profiles p set eta = x.eta, citta = x.citta, provincia = x.provincia, regione = x.regione
  from public.profiles_private x where x.id = p.id;
commit;
