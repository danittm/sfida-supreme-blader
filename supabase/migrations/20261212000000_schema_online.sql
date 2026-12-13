


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."club_invites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "club_id" "uuid" NOT NULL,
    "from_profile" "uuid" NOT NULL,
    "to_profile" "uuid" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."club_invites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."club_members" (
    "club_id" "uuid" NOT NULL,
    "profile_id" "uuid" NOT NULL,
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."club_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."clubs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ambito" "text" DEFAULT 'nazionale'::"text",
    "province" "jsonb" DEFAULT '[]'::"jsonb",
    "regioni" "jsonb" DEFAULT '[]'::"jsonb"
);


ALTER TABLE "public"."clubs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."duels" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "challenger_id" "uuid" NOT NULL,
    "opponent_id" "uuid" NOT NULL,
    "challenger_name" "text" NOT NULL,
    "opponent_name" "text" NOT NULL,
    "challenger_username" "text" NOT NULL,
    "opponent_username" "text" NOT NULL,
    "challenger_bey" "text",
    "opponent_bey" "text",
    "score_a" integer DEFAULT 0 NOT NULL,
    "score_b" integer DEFAULT 0 NOT NULL,
    "target" integer DEFAULT 4 NOT NULL,
    "move_a" "jsonb",
    "move_b" "jsonb",
    "battles" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "winner" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "deck_a" "jsonb",
    "deck_b" "jsonb",
    "orders_a" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "orders_b" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "luck_a" double precision,
    "luck_b" double precision
);


ALTER TABLE "public"."duels" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."matches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tournament_id" "uuid" NOT NULL,
    "phase" "text" DEFAULT 'svizzera'::"text" NOT NULL,
    "round" integer DEFAULT 1 NOT NULL,
    "player_a" "uuid",
    "player_b" "uuid",
    "score_a" integer DEFAULT 0 NOT NULL,
    "score_b" integer DEFAULT 0 NOT NULL,
    "target" integer DEFAULT 4 NOT NULL,
    "move_a" "jsonb",
    "move_b" "jsonb",
    "battles" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "winner" "uuid",
    "status" "text" DEFAULT 'da_giocare'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "deck_a" "jsonb",
    "deck_b" "jsonb",
    "orders_a" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "orders_b" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "luck_a" double precision,
    "luck_b" double precision
);


ALTER TABLE "public"."matches" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "username" "text",
    "deck" "jsonb",
    "avatar" "text",
    "display_name_changed_at" timestamp with time zone,
    "eta" integer,
    "citta" "text",
    "provincia" "text",
    "regione" "text",
    "username_default" boolean DEFAULT false
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_config" (
    "id" integer NOT NULL,
    "public_key" "text" NOT NULL,
    "private_key" "text" NOT NULL
);


ALTER TABLE "public"."push_config" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_log" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "match_id" "uuid" NOT NULL,
    "battle_n" integer NOT NULL,
    "profile_id" "uuid" NOT NULL,
    "sent_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_log" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_log_clubs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "invite_id" "uuid" NOT NULL,
    "sent_count" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_log_clubs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_log_duels" (
    "duel_id" "uuid" NOT NULL,
    "recipient" "uuid" NOT NULL,
    "battle" integer NOT NULL,
    "kind" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_log_duels" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_log_invites" (
    "invite_id" "uuid" NOT NULL,
    "recipient" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_log_invites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "profile_id" "uuid" NOT NULL,
    "endpoint" "text" NOT NULL,
    "p256dh" "text" NOT NULL,
    "auth" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_subscriptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tournament_invites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tournament_id" "uuid" NOT NULL,
    "inviter_id" "uuid" NOT NULL,
    "invitee_id" "uuid" NOT NULL,
    "invitee_username" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "tournament_invites_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text"])))
);


ALTER TABLE "public"."tournament_invites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tournament_players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tournament_id" "uuid" NOT NULL,
    "profile_id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "bey_type" "text" DEFAULT 'Attacco'::"text" NOT NULL,
    "wins" integer DEFAULT 0 NOT NULL,
    "battle_points" integer DEFAULT 0 NOT NULL,
    "buchholz" numeric DEFAULT 0 NOT NULL,
    "eliminated" boolean DEFAULT false NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "deck" "jsonb"
);


ALTER TABLE "public"."tournament_players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tournaments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "organizer" "uuid" NOT NULL,
    "status" "text" DEFAULT 'iscrizione'::"text" NOT NULL,
    "current_round" integer DEFAULT 0 NOT NULL,
    "swiss_rounds" integer DEFAULT 0 NOT NULL,
    "cut_size" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "max_players" integer
);


ALTER TABLE "public"."tournaments" OWNER TO "postgres";


ALTER TABLE ONLY "public"."club_invites"
    ADD CONSTRAINT "club_invites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."club_members"
    ADD CONSTRAINT "club_members_pkey" PRIMARY KEY ("club_id", "profile_id");



ALTER TABLE ONLY "public"."clubs"
    ADD CONSTRAINT "clubs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."duels"
    ADD CONSTRAINT "duels_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_config"
    ADD CONSTRAINT "push_config_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_log_clubs"
    ADD CONSTRAINT "push_log_clubs_invite_id_key" UNIQUE ("invite_id");



ALTER TABLE ONLY "public"."push_log_clubs"
    ADD CONSTRAINT "push_log_clubs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_log_duels"
    ADD CONSTRAINT "push_log_duels_unique" UNIQUE ("duel_id", "recipient", "battle", "kind");



ALTER TABLE ONLY "public"."push_log_invites"
    ADD CONSTRAINT "push_log_invites_unique" UNIQUE ("invite_id", "recipient");



ALTER TABLE ONLY "public"."push_log"
    ADD CONSTRAINT "push_log_match_id_battle_n_profile_id_key" UNIQUE ("match_id", "battle_n", "profile_id");



ALTER TABLE ONLY "public"."push_log"
    ADD CONSTRAINT "push_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_endpoint_key" UNIQUE ("endpoint");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tournament_invites"
    ADD CONSTRAINT "tournament_invites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tournament_players"
    ADD CONSTRAINT "tournament_players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tournament_players"
    ADD CONSTRAINT "tournament_players_tournament_id_profile_id_key" UNIQUE ("tournament_id", "profile_id");



ALTER TABLE ONLY "public"."tournaments"
    ADD CONSTRAINT "tournaments_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."tournaments"
    ADD CONSTRAINT "tournaments_pkey" PRIMARY KEY ("id");



CREATE UNIQUE INDEX "club_invites_one_pending" ON "public"."club_invites" USING "btree" ("club_id", "to_profile") WHERE ("status" = 'pending'::"text");



CREATE UNIQUE INDEX "profiles_display_name_unique" ON "public"."profiles" USING "btree" ("lower"("display_name"));



CREATE UNIQUE INDEX "profiles_username_lower_idx" ON "public"."profiles" USING "btree" ("lower"("username"));



CREATE UNIQUE INDEX "tournament_invites_unique" ON "public"."tournament_invites" USING "btree" ("tournament_id", "invitee_id");



ALTER TABLE ONLY "public"."club_invites"
    ADD CONSTRAINT "club_invites_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."club_invites"
    ADD CONSTRAINT "club_invites_from_profile_fkey" FOREIGN KEY ("from_profile") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."club_invites"
    ADD CONSTRAINT "club_invites_to_profile_fkey" FOREIGN KEY ("to_profile") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."club_members"
    ADD CONSTRAINT "club_members_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."club_members"
    ADD CONSTRAINT "club_members_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."clubs"
    ADD CONSTRAINT "clubs_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."duels"
    ADD CONSTRAINT "duels_challenger_id_fkey" FOREIGN KEY ("challenger_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."duels"
    ADD CONSTRAINT "duels_opponent_id_fkey" FOREIGN KEY ("opponent_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."duels"
    ADD CONSTRAINT "duels_winner_fkey" FOREIGN KEY ("winner") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_player_a_fkey" FOREIGN KEY ("player_a") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_player_b_fkey" FOREIGN KEY ("player_b") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_winner_fkey" FOREIGN KEY ("winner") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_log_duels"
    ADD CONSTRAINT "push_log_duels_duel_id_fkey" FOREIGN KEY ("duel_id") REFERENCES "public"."duels"("id");



ALTER TABLE ONLY "public"."push_log_duels"
    ADD CONSTRAINT "push_log_duels_recipient_fkey" FOREIGN KEY ("recipient") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."push_log"
    ADD CONSTRAINT "push_log_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_log"
    ADD CONSTRAINT "push_log_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tournament_invites"
    ADD CONSTRAINT "tournament_invites_invitee_id_fkey" FOREIGN KEY ("invitee_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."tournament_invites"
    ADD CONSTRAINT "tournament_invites_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."tournament_invites"
    ADD CONSTRAINT "tournament_invites_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id");



ALTER TABLE ONLY "public"."tournament_players"
    ADD CONSTRAINT "tournament_players_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."tournament_players"
    ADD CONSTRAINT "tournament_players_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tournaments"
    ADD CONSTRAINT "tournaments_organizer_fkey" FOREIGN KEY ("organizer") REFERENCES "public"."profiles"("id");



ALTER TABLE "public"."club_invites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "club_invites delete" ON "public"."club_invites" FOR DELETE TO "authenticated" USING (true);



CREATE POLICY "club_invites insert" ON "public"."club_invites" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "club_invites read" ON "public"."club_invites" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "club_invites update" ON "public"."club_invites" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



ALTER TABLE "public"."club_members" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "club_members delete" ON "public"."club_members" FOR DELETE TO "authenticated" USING (true);



CREATE POLICY "club_members insert" ON "public"."club_members" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "club_members read" ON "public"."club_members" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "club_members update" ON "public"."club_members" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



ALTER TABLE "public"."clubs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "clubs delete" ON "public"."clubs" FOR DELETE TO "authenticated" USING (true);



CREATE POLICY "clubs insert" ON "public"."clubs" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "clubs read" ON "public"."clubs" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "clubs update" ON "public"."clubs" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



CREATE POLICY "create matches" ON "public"."matches" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "create tournament" ON "public"."tournaments" FOR INSERT TO "authenticated" WITH CHECK (("organizer" = "auth"."uid"()));



ALTER TABLE "public"."duels" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "duels delete" ON "public"."duels" FOR DELETE TO "authenticated" USING (true);



CREATE POLICY "duels insert" ON "public"."duels" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "duels read" ON "public"."duels" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "duels update" ON "public"."duels" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



CREATE POLICY "insert own profile" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "join tournament" ON "public"."tournament_players" FOR INSERT TO "authenticated" WITH CHECK (("profile_id" = "auth"."uid"()));



ALTER TABLE "public"."matches" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "own subs delete" ON "public"."push_subscriptions" FOR DELETE TO "authenticated" USING (("profile_id" = "auth"."uid"()));



CREATE POLICY "own subs insert" ON "public"."push_subscriptions" FOR INSERT TO "authenticated" WITH CHECK (("profile_id" = "auth"."uid"()));



CREATE POLICY "own subs read" ON "public"."push_subscriptions" FOR SELECT TO "authenticated" USING (("profile_id" = "auth"."uid"()));



CREATE POLICY "own subs update" ON "public"."push_subscriptions" FOR UPDATE TO "authenticated" USING (("profile_id" = "auth"."uid"())) WITH CHECK (("profile_id" = "auth"."uid"()));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_config" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_log" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_log_clubs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_log_duels" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_log_invites" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_subscriptions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "read matches" ON "public"."matches" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "read players" ON "public"."tournament_players" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "read profiles" ON "public"."profiles" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "read tournaments" ON "public"."tournaments" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."tournament_invites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "tournament_invites delete" ON "public"."tournament_invites" FOR DELETE TO "authenticated" USING (true);



CREATE POLICY "tournament_invites insert" ON "public"."tournament_invites" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "tournament_invites read" ON "public"."tournament_invites" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "tournament_invites update" ON "public"."tournament_invites" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



ALTER TABLE "public"."tournament_players" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tournaments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "update matches" ON "public"."matches" FOR UPDATE TO "authenticated" USING (true);



CREATE POLICY "update own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"()));



CREATE POLICY "update players" ON "public"."tournament_players" FOR UPDATE TO "authenticated" USING (true);



CREATE POLICY "update tournament" ON "public"."tournaments" FOR UPDATE TO "authenticated" USING (true);



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."club_invites" TO "anon";
GRANT ALL ON TABLE "public"."club_invites" TO "authenticated";
GRANT ALL ON TABLE "public"."club_invites" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."club_members" TO "anon";
GRANT ALL ON TABLE "public"."club_members" TO "authenticated";
GRANT ALL ON TABLE "public"."club_members" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."clubs" TO "anon";
GRANT ALL ON TABLE "public"."clubs" TO "authenticated";
GRANT ALL ON TABLE "public"."clubs" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."duels" TO "anon";
GRANT ALL ON TABLE "public"."duels" TO "authenticated";
GRANT ALL ON TABLE "public"."duels" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."matches" TO "anon";
GRANT ALL ON TABLE "public"."matches" TO "authenticated";
GRANT ALL ON TABLE "public"."matches" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_config" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_config" TO "authenticated";
GRANT ALL ON TABLE "public"."push_config" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log" TO "authenticated";
GRANT ALL ON TABLE "public"."push_log" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_clubs" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."push_log_clubs" TO "authenticated";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."push_log_clubs" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_duels" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_duels" TO "authenticated";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_duels" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_invites" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_invites" TO "authenticated";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_log_invites" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT SELECT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."tournament_invites" TO "anon";
GRANT ALL ON TABLE "public"."tournament_invites" TO "authenticated";
GRANT ALL ON TABLE "public"."tournament_invites" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."tournament_players" TO "anon";
GRANT ALL ON TABLE "public"."tournament_players" TO "authenticated";
GRANT ALL ON TABLE "public"."tournament_players" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."tournaments" TO "anon";
GRANT ALL ON TABLE "public"."tournaments" TO "authenticated";
GRANT ALL ON TABLE "public"."tournaments" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







