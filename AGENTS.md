# Sfida Supreme Blader: istruzioni per chi modifica il progetto (AI o persona)

Gioco web statico (`index.html`, `wiki.html`, `inizia.html`, `sw.js`) pubblicato con
GitHub Pages da `main` su https://danittm.github.io/sfida-supreme-blader/.
La parte online usa Supabase (progetto `mhurjgrusecpkpdvlfvt`): accesso con email + codice
a 6 cifre (nessuna password), tabelle per profili, duelli, tornei, club, notifiche push.

Tutto ciò che sta su Supabase è descritto nella cartella `supabase/` di questo repository:
è la fonte di verità. Non modificare regole o tabelle dal pannello web di Supabase.

Grafica, layout e flussi visivi concordati: vedi [`GRAFICA.md`](GRAFICA.md). Va letto prima
di toccare l'aspetto del gioco e aggiornato quando una scelta grafica cambia.

## Regole di sicurezza (obbligatorie)

1. **Ogni tabella ha RLS attiva** e regole che danno accesso solo a chi è coinvolto.
   Mai `USING (true)` o `WITH CHECK (true)` per UPDATE, DELETE o INSERT.
   Esempi già in uso (vedi `supabase/migrations/20261213000000_sicurezza_a.sql`):
   - duelli: solo i due sfidanti (`auth.uid() in (challenger_id, opponent_id)`);
   - tornei, partite, iscritti: solo organizzatore e iscritti (`is_tournament_member(...)`);
   - club: modifica solo il proprietario (`is_club_owner(...)`), si entra solo con invito;
   - chi crea una riga deve essere sé stesso (`challenger_id = auth.uid()`, `owner_id = auth.uid()`...).
2. **Dati personali** (età, comune, e qualsiasi dato nuovo sulla persona) vanno in
   `profiles_private`, leggibile solo dal proprietario. In `profiles` solo ciò che tutti
   possono vedere (nome, @nome, avatar, deck). I giocatori possono essere bambini.
3. **Il ruolo `anon` non ha permessi** sulle tabelle. Nessun permesso TRUNCATE a nessuno.
4. **Nessun segreto nel repository**: solo la chiave pubblica `anon` va in `index.html`.
   La chiave `service_role` e le chiavi private delle notifiche restano su Supabase.
5. **Testo degli utenti** (nomi, @nomi, nomi di club e tornei) va sempre passato per
   `esc(...)` prima di finire in `innerHTML`.
6. **Funzione `notify-turn`**: ogni azione nuova deve verificare l'utente con login
   (`caller`) e che partecipi a ciò che notifica.
7. Le librerie esterne stanno in `assets/vendor/` con la versione nel nome, non da CDN.
8. L'accesso deve restare semplice (email + codice): non aggiungere password o passaggi.
9. **Partite e duelli li decide il server** (funzione `gioca`): il browser manda solo
   l'ordine segreto delle combo e la posizione del lancio. Fortuna, battle, punteggi,
   vincitore e classifica dei tornei li calcolano la funzione e il database; i trigger
   `*_guardia` ignorano questi campi se li scrive il browser. Non rimettere nel sito
   scritture dirette di `battles`, `score_*`, `winner`, `luck_*`, `move_*`, `orders_*`,
   `wins`, `battle_points`, `buchholz`, `eliminated`.
10. **Motore di gioco in due copie**: le regole delle battle stanno in `index.html` e, copiate,
   in `supabase/functions/_shared/motore.js` (le usa il server). Se cambi il motore
   (parti, statistiche, `computeDeckBattle`, `scoreLaunch`...) rigenera la copia con
   `python3 supabase/scripts/estrai_motore.py` e ripubblica la funzione `gioca`.
   `python3 supabase/scripts/estrai_motore.py --check` dice se sono allineate.
   La tattica di lancio (`incl` sx/piatto/dx, `dir` dritto/rovescio) viaggia nella mossa
   come la posizione: la funzione `gioca` la controlla, la tiene segreta fino alla
   risoluzione e la scrive nella battle (`launch_*`, `urti`, `tatt_mod_*`). Se cambi i pesi
   di `tatticaModifier` rilancia `node supabase/tests/tattica.mjs` (equilibrio tra i tipi).
11. **CSP**: `index.html` dichiara da dove può caricare script, immagini e connessioni
   (meta `Content-Security-Policy` in cima). Una risorsa esterna nuova va aggiunta lì,
   altrimenti il browser la blocca. Niente `eval`/`new Function` nel codice del gioco.

## Come si modifica il database

- Su Supabase online le tabelle nuove NON danno permessi in automatico (in locale sì):
  ogni tabella nuova usata dalle funzioni deve avere il suo `grant ... to service_role`.

- Ogni cambiamento di tabelle o regole = **un nuovo file** in `supabase/migrations/`
  (`AAAAMMGGhhmmss_descrizione.sql`). Mai modificare un file di migrazione già applicato online.
- Si prova **prima in locale**, poi si pubblica (vedi sotto). Mai provare sul database vero.

## Prove in locale (Mac, con OrbStack acceso)

```bash
cd ~/SupremeBlader
supabase start                 # copia locale di Supabase con dati finti
supabase db reset --local      # ricrea il database dalle migrazioni
python3 -m http.server 8765    # sito su http://127.0.0.1:8765 (usa Supabase locale)
```
Le email con i codici arrivano su http://127.0.0.1:54324. Aperto da `127.0.0.1` o
`localhost` il gioco usa da solo la copia locale, mai i dati veri.

Test (devono passare tutti prima di pubblicare):
```bash
docker exec -i supabase_db_SupremeBlader psql -U postgres -q -t -A < supabase/tests/sicurezza.sql
bash supabase/tests/notify-turn.sh
node supabase/tests/gioca.mjs
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/torneo-locale.mjs   # torneo completo a 4 (GIOCATORI=5 per il riposo)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lancio-locale.mjs  # anello del lancio contro il computer
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tutorial-locale.mjs  # guida passo passo (ospite, accessi, account)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/notifiche-locale.mjs  # tocco sulle notifiche (?apri=…) e ordine inviti/crea
python3 supabase/scripts/estrai_motore.py --check
node supabase/tests/tattica.mjs   # tattica di lancio: regole, limiti ±5%, simulazione di equilibrio
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/e2e-locale.mjs
```
Una funzione nuova in `supabase/functions/` la copia locale la vede solo dopo
`supabase stop && supabase start`; una modificata dopo `docker restart supabase_edge_runtime_SupremeBlader`.
Per una regola o tabella nuova aggiungi casi a `supabase/tests/sicurezza.sql`:
almeno uno "estraneo NON può" e uno "chi partecipa può".

## Stato attuale (13/12/2026)

La correzione di sicurezza è completamente online (parti A e B del database, funzione
`notify-turn`, sito). Online anche: canali in tempo reale privati, partite decise dal
server (funzione `gioca` + migrazioni `20261216*`) e CSP. Dettagli in `supabase/PUBBLICAZIONE.md`. Le prossime modifiche al
database partono da `supabase/migrations/` come descritto sopra.

## Pubblicazione

Si pubblica dal Mac in `~/SupremeBlader` (lì c'è il login alla Supabase CLI), con l'ok del
proprietario per ogni passo. Comandi verso il database online con `--remote`; prima sempre `--dry-run`.
Vedi `supabase/PUBBLICAZIONE.md`. In breve: prima il database (solo modifiche compatibili
con il gioco già online), poi la funzione, poi il sito (`main`), e solo alla fine le
modifiche che rompono la versione vecchia (togliere colonne, ecc.).
Chiedi sempre conferma al proprietario prima di ogni passo online.

### Wiki e guida allineate al gioco

Quando cambia una logica del gioco (regole delle battle e punti, dati del profilo, notifiche
e link `?apri=…`, ordine delle schermate Duello/Tornei/Club), **nello stesso commit** si
aggiornano anche le sezioni toccate di `wiki.html` (Wiki) e `inizia.html` (guida veloce).
Il messaggio di commit dice quali sezioni di Wiki e guida sono state aggiornate, così
l'allineamento resta tracciabile da chiunque. Fonti di verità: questo file per sicurezza
e pubblicazione, `GRAFICA.md` per grafica e UX.
