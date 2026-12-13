#!/bin/bash
# Test della funzione notify-turn SOLO sulla copia locale (supabase start).
# Crea utenti finti, prova le chiamate e poi cancella tutto.
set -u
cd "$(dirname "$0")/../.."
eval "$(supabase status -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"
case "$API_URL" in http://127.0.0.1:*|http://localhost:*) ;; *) echo "Non è la copia locale: mi fermo"; exit 1;; esac
FN="$API_URL/functions/v1/notify-turn"
PW="Prova-locale-123"
pass=0; fail=0
psqlq(){ docker exec -i supabase_db_SupremeBlader psql -U postgres -q -t -A -c "$1"; }

crea_utente(){ # email -> id
  curl -s -X POST "$API_URL/auth/v1/admin/users" -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
    -H "Content-Type: application/json" -d "{\"email\":\"$1\",\"password\":\"$PW\",\"email_confirm\":true}" | python3 -c 'import sys,json;print(json.load(sys.stdin)["id"])'
}
token(){ # email -> access_token
  curl -s -X POST "$API_URL/auth/v1/token?grant_type=password" -H "apikey: $ANON_KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$PW\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
prova(){ # nome token body atteso
  local code
  code=$(curl -s -o /tmp/nt-body.txt -w "%{http_code}" -X POST "$FN" -H "apikey: $ANON_KEY" -H "Authorization: Bearer $2" -H "Content-Type: application/json" -d "$3")
  if [ "$code" = "$4" ]; then echo "PASS $1 ($code)"; pass=$((pass+1)); else echo "FAIL $1 (atteso $4, ricevuto $code: $(head -c 120 /tmp/nt-body.txt))"; fail=$((fail+1)); fi
}

A=$(crea_utente nt-a@test.local); B=$(crea_utente nt-b@test.local); C=$(crea_utente nt-c@test.local)
psqlq "insert into public.profiles (id, display_name, username) values ('$A','NtA','nta'),('$B','NtB','ntb'),('$C','NtC','ntc');
insert into public.duels (id, challenger_id, opponent_id, challenger_name, opponent_name, challenger_username, opponent_username, status)
  values ('77777777-0000-0000-0000-000000000001','$B','$C','NtB','NtC','ntb','ntc','pending');
insert into public.tournaments (id, code, name, organizer, status) values ('77777777-0000-0000-0000-000000000002','NT1','Torneo NT','$B','svizzera');
insert into public.tournament_players (tournament_id, profile_id, display_name) values ('77777777-0000-0000-0000-000000000002','$C','NtC');"
TA=$(token nt-a@test.local); TC=$(token nt-c@test.local)

DUEL='{"action":"notify_duel","duel_id":"77777777-0000-0000-0000-000000000001"}'
TORN='{"action":"notify","tournament_id":"77777777-0000-0000-0000-000000000002"}'
prova "senza login non parte (duello)" "$ANON_KEY" "$DUEL" 401
prova "senza login non parte (torneo)" "$ANON_KEY" "$TORN" 401
prova "estraneo non notifica un duello altrui" "$TA" "$DUEL" 403
prova "estraneo non notifica un torneo altrui" "$TA" "$TORN" 403
prova "partecipante notifica il suo duello" "$TC" "$DUEL" 200
prova "iscritto notifica il suo torneo" "$TC" "$TORN" 200
prova "chiave pubblica sempre disponibile" "$ANON_KEY" '{"action":"key"}' 200

psqlq "delete from public.tournament_players where tournament_id='77777777-0000-0000-0000-000000000002';
delete from public.tournaments where id='77777777-0000-0000-0000-000000000002';
delete from public.push_log_duels where duel_id='77777777-0000-0000-0000-000000000001';
delete from public.duels where id='77777777-0000-0000-0000-000000000001';
delete from public.profiles where id in ('$A','$B','$C');
delete from auth.users where id in ('$A','$B','$C');"
echo "$pass passati, $fail falliti"
[ "$fail" = 0 ]
