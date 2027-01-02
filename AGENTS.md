# Astrospin Universe (ex Sfida Supreme Blader): istruzioni per chi modifica il progetto (AI o persona)

Gioco web statico (`index.html`, `wiki.html`, `inizia.html`, `sw.js`) pubblicato con
GitHub Pages da `main` su https://astrospin.it/ (file `CNAME`; dal 23/12/2026. Il vecchio
https://danittm.github.io/sfida-supreme-blader/ rimanda lì; procedura e ritorno indietro in `DOMINIO.md`).
La parte online usa Supabase (progetto `mhurjgrusecpkpdvlfvt`): accesso con email + codice
a 6 cifre (nessuna password), tabelle per profili, duelli, tornei, club, notifiche push.

Tutto ciò che sta su Supabase è descritto nella cartella `supabase/` di questo repository:
è la fonte di verità. Non modificare regole o tabelle dal pannello web di Supabase.

Nomi di pezzi, skin e combo: seguono sempre la regola in [`NOMI.md`](NOMI.md).

Grafica, layout e flussi visivi concordati: vedi [`GRAFICA.md`](GRAFICA.md). Va letto prima
di toccare l'aspetto del gioco e aggiornato quando una scelta grafica cambia.

Skill per gli agenti in `.claude/skills/`: `first-session` (primi minuti), `signup` (iscrizione), `onboarding` (dopo l'iscrizione), `game-feel` (impatti e movimento), `rifinire-schermate` (critica e rifinitura),
`web-game-playtest` (partite di prova nel browser). Vengono da progetti esterni: `GRAFICA.md` e questo file hanno la precedenza.

## Chi fa cosa (1/1/2027)

Questo file è il riferimento comune. Nessuno vede le chat degli altri: ciò che non è scritto qui, nei documenti o in una PR, gli altri non lo sanno.

| Chi | Fa | Non fa |
|---|---|---|
| **Daniele** | decide le regole, dà il sì a ogni uscita, post e contatto | |
| **Claude** | codice, logica di gioco, database, documenti, prove, uscite col sì di Daniele | post, messaggi ai club |
| **Copilot** | su incarico (issue): test e controlli in sola lettura, in una PR in bozza da un ramo `copilot/*` | logica di gioco, Supabase, DNS, impostazioni, unire in `main` |
| **Leila** | promozione su Instagram e testi, contatti con i club | codice, regole di gioco, date o promesse non confermate |

- **Unire in `main` = pubblicare**: solo col sì di Daniele, per ogni volta. Vale anche per i soli documenti.
- **Un errore nella logica** trovato da Copilot o da Leila si segnala (issue, oppure a Daniele) con regola attesa e comportamento trovato: lo corregge Claude.
- **Un ramo per lavoro**, partendo da `main` aggiornato; non si tocca il ramo o la PR di un altro. Il risultato va nella PR o nella issue, non solo nella chat.
- **Cosa si può annunciare**: solo ciò che è nelle «Novità» di `wiki.html` su `main`.
- Se due fonti non vanno d'accordo: vale il codice su `main` per come funziona il gioco, e la parola di Daniele per come deve funzionare.

## Regole di sicurezza (obbligatorie)

1. **Ogni tabella ha RLS attiva** e regole che danno accesso solo a chi è coinvolto.
   Mai `USING (true)` o `WITH CHECK (true)` per UPDATE, DELETE o INSERT.
   Esempi già in uso (vedi `supabase/migrations/20261213000000_sicurezza_a.sql`):
   - duelli: solo i due sfidanti (`auth.uid() in (challenger_id, opponent_id)`);
   - tornei, partite, iscritti: solo organizzatore e iscritti (`is_tournament_member(...)`);
   - club: modifica solo il proprietario (`is_club_owner(...)`), si entra solo con invito;
   - chi crea una riga deve essere sé stesso (`challenger_id = auth.uid()`, `owner_id = auth.uid()`...).
2. **Dati personali** (fascia d'età, provincia, e qualsiasi dato nuovo sulla persona; mai età esatta né comune) vanno in
   `profiles_private`, leggibile solo dal proprietario. In `profiles` solo ciò che tutti
   possono vedere (nome, @nome, avatar, deck). I giocatori possono essere bambini.
3. **Il ruolo `anon` non ha permessi** sulle tabelle. Nessun permesso TRUNCATE a nessuno. L'unica cosa che `anon` può scrivere
   passa da `ospite_segna()`: aggiunge a somme per giorno (`uso_ospiti`), con limiti, senza leggere nulla e senza dati sulla persona.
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
   `wins`, `battle_points`, `buchholz`, `eliminated`, `a_tavolino`. Partita lampo: coda (`coda_lampo`), accoppiamento,
   scadenze (`scade_il`, `saltate_*`) e bot li decide solo `gioca`; il browser legge solo la propria riga di coda.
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

12. **Tornei**: avvio, turni, scadenze e date li decide la funzione `torneo` (regole pure in
   `_shared/torneo.js`, vita del torneo in `_shared/tornei-server.ts`). Ogni 5 minuti `pg_cron` la
   sveglia (`sveglia_tornei()`, indirizzo e segreto nella tabella privata `sveglia`). Ogni passo
   deve poter essere ripetuto senza danni. Il trigger `invita_nuovo_iscritto` invita chi si
   registra dopo ai tornei con `invita_nuovi` (lo accende solo la Regia) e non deve mai bloccare la registrazione. Non rimettere accoppiamenti nel browser.
13. **Regia** (`regia.html`, `assets/regia.js`, funzione `regia`): entra solo chi è in
   `amministratori` e ha confermato il codice TOTP nelle ultime 12 ore. Ogni azione nuova va in
   `AZIONI`, si registra in `registro_regia` e, se si può, dice come annullarsi. I dati protetti
   si leggono solo uno alla volta e restano nel registro. `amministratori` si cambia solo a mano.
14. **Valori dei pezzi**: il catalogo in `index.html` è la versione 0; la Regia pubblica versioni
   nuove in `valori_gioco` e ogni partita tiene la sua (`valori_v`). I numeri della Wiki vanno
   aggiornati a mano. Blocchi (sospesi, interruttori, manutenzione): `blocco_regia()` nel database.

15. **Premi** (tabella `premi`, immagini nel deposito pubblico `premi`, solo JPEG scritti dal server): li crea
   la Regia. Nel gioco stanno in `PARTS_EXTRA`, mai in `PARTS`: così computer e combo casuali non li usano. I superpoteri
   sono in `POTERI` e `potereMod` (motore): piccoli e con un punto debole; l'equilibrio si prova con `_shared/premi.js`.
   Le bozze le legge solo chi è in `amministratori` (`sono_amministratore()`), per provarle nel gioco.
   La prova usa `premioTest`, una copia delle combo: non scrivere mai in `myDeck`.
   **Sblocchi** (tabella `premi_presi`, per sempre): li scrive solo `gioca` (`assegnaPremi`: azione «premi» e fine partita), con le
   regole del motore (`xpDettaglio`, `premiMeritati`); giorni e mesi sono quelli italiani. In `ordine` e `mossa` `controllaPremi` rifiuta i premi
   non sbloccati; chi è in `amministratori` può usare quelli in anteprima. Un premio già vinto non si elimina né si nasconde.
   **Data di inizio** (`stagione.da`, 5 gennaio 2027): prima è tutto anteprima; da quel momento, da soli, contano solo le partite
   create dopo e le correzioni XP con `dal` successivo. Le partite vecchie restano. Nel cantiere la data è nel passato, apposta.
   **Sfida con un link** (`sfide_link`, `?sfida=CODICE`): codice creato e consumato solo da `sfida_link_crea/vedi/accetta`; una volta, 7 giorni, 10 al giorno.

16. **Tornei aperti**: `tournaments.aperto` (default spento; mai per i club; lo cambia l'organizzatore finché le iscrizioni
   sono in corso; gli ufficiali per tutti lo hanno sempre). L'elenco viene solo da `tornei_aperti()`: se cambi le regole
   d'iscrizione in `tournament_players_guardia`, cambiale anche lì. Il link condiviso è `?torneo=CODICE`; il testo per WhatsApp
   sta in `condividiHtml` (index.html) e `waT` (regia.js): tienili uguali.

17. **Assistenza** (`segnalazioni`): si scrive solo con `segnala()` (5 al giorno), si legge solo dalla funzione `regia`.
   Niente regole RLS per `authenticated` su questa tabella: i giocatori possono essere bambini e i testi restano privati.
   Il testo va sempre passato per `E(...)`/`esc(...)` prima di finire in pagina.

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
docker exec -i supabase_db_SupremeBlader psql -U postgres -q -t -A < supabase/tests/sicurezza.sql   # dopo un db reset
bash supabase/tests/notify-turn.sh
node supabase/tests/gioca.mjs
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/salva-combo.mjs   # salvataggio delle combo: riapertura, Lega, server che rifiuta
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/torneo-locale.mjs   # torneo completo a 4 (GIOCATORI=5 per il riposo)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lancio-locale.mjs  # anello del lancio contro il computer
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tutorial-locale.mjs  # guida passo passo (ospite, accessi, account)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/notifiche-locale.mjs  # tocco sulle notifiche (?apri=…) e ordine inviti/crea
node supabase/tests/tornei-programmati.mjs   # date, posti, club, inviti in blocco, turni e scadenze dal server
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/turni-brevi.mjs   # torneo in una sera: turni da 15 minuti, avvisi, schermate
node supabase/tests/regia.mjs                # regia: accesso, ogni azione, annullamenti, blocchi, eliminazione
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tornei-schermate.mjs
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tornei-aperti.mjs
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/nome-doppio.mjs   # iscrizione con un nome da giocatore già usato
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/barra-sezioni.mjs   # barra in basso, scelte in alto, pagine senza barra
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/regia-schermate.mjs   # dopo un db reset
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/premi-schermate.mjs   # dopo un db reset
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/premi-veri.mjs        # sblocchi, XP da data, link di sfida, Combo
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/attivita.mjs         # avvisi cancellabili o bloccati, statistiche di uso senza nomi, classifica dei pezzi
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/ospiti.mjs          # chi gioca senza account: solo somme, una volta per dispositivo
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/pionieri.mjs        # distintivo Pioniere: chi lo vede, premi_presi resta privato
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/assistenza.mjs      # Assistenza (segnala) e Profilo che si apre tutto chiuso
node supabase/tests/lampo.mjs              # partita lampo: coda, accoppiamento, tempo scaduto, tavolino, bot e limite
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lampo-locale.mjs   # partita lampo nel sito: Gioca ora, attesa, tempo, bot
node supabase/tests/reazioni.mjs           # reazioni: solo 6 faccine, solo chi gioca, limiti
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/reazioni-locale.mjs   # reazioni nel sito: arrivano all'avversario, interruttore
node supabase/tests/club-settimana.mjs     # obiettivo di club e sfide tra club: conteggio, chi vede, chi sfida
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/club-settimana-locale.mjs   # obiettivo e sfida nella pagina del club
node supabase/tests/regole.mjs             # settimane a regola speciale: giro, regola salvata nella partita, regia
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/regole-locale.mjs   # regola della settimana in Home e in partita
node supabase/tests/veto.mjs               # veto nelle partite a 7: segreto, scoperta insieme, 2 combo, Reshuffle ogni 2
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/veto-locale.mjs   # veto nel sito: scelta, attesa, veti scoperti
node supabase/tests/abitudini.mjs          # abitudini dell'avversario: solo totali, da 5 partite finite
node supabase/tests/prima-partita.mjs      # premio della prima partita guidata: una volta per account, mai dalle partite
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/cronaca-locale.mjs   # battle a velocità normale, poi replay al rallentatore con le frasi
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/battle-arena-locale.mjs  # trottole vere nel lancio e nell'arena, schede sotto, risultato (non serve Supabase)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/reazioni-locale.mjs  # faccine grandi a tutto schermo
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lancio-compatto-locale.mjs  # «Lancia la combo» senza scorrere (390×844 e 375×667)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/bolle-locale.mjs     # spiegazioni dietro la «i», bolle che si richiudono
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/partita-stat-locale.mjs   # fine partita: statistiche in un pulsante, battle leggibili
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/home-locale.mjs      # Home compatta: Gioca ora in evidenza, sfida un amico
node supabase/tests/tetto.mjs              # tetto del giorno: dall'11ª partita niente XP (motore)
node supabase/tests/xp-battle.mjs          # XP solo dalle battle vinte, anche in una partita persa (motore, non serve il database)
node supabase/tests/negozio.mjs            # negozio del cielo: saldo, compra solo il server, la mappa non cala
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/negozio-locale.mjs   # negozio nel sito: saldo, conferma, «È tua»
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/abitudini-locale.mjs   # scheda abitudini sopra l'ordine
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/missioni-locale.mjs   # partite vere con @amico: stelle del server = stelle del sito, grado, maestria, rivali, festa
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/stelle-home-locale.mjs   # stelle in Home, Profilo e Cielo giuste anche se le tappe del Percorso arrivano tardi (non serve Supabase)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/sala-pulsante-locale.mjs   # sala del torneo: «Gioca contro…» in alto, senza scorrere (non serve Supabase)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/splash-locale.mjs   # splash all'ingresso e nome in Home (non serve Supabase)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/fine-sfida-locale.mjs   # fine sfida: stelle a tutto schermo una volta sola, pagina in una schermata (non serve Supabase)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/una-schermata.mjs   # ogni pagina entra in una schermata (iPhone 12 dall'icona)
python3 supabase/scripts/estrai_motore.py --check
node supabase/tests/capitana.mjs  # capitana, missione del popolo, equilibrio tra i popoli (non serve il database)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/capitana-locale.mjs  # capitana, storie, tappe e missione nel sito (non serve Supabase)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/passaggi-locale.mjs  # musica, passaggi fra le sezioni, cambio dei pezzi a tutto schermo (non serve Supabase)
node supabase/tests/prima-battle.mjs  # prima partita guidata: il computer non chiude mai, punti sempre veri (non serve il database)
node supabase/tests/missioni.mjs  # missioni del giorno nel motore (non serve il database)
node supabase/tests/tattica.mjs   # (simulazione casuale: un rosso isolato sul limite di 8 punti va ripetuto)
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/e2e-locale.mjs
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/rivincita-bot-locale.mjs   # rivincita contro un bot: parte subito (anche da lampo), 403/409, contro persone resta la sfida
PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/percorso-locale.mjs   # Percorso del Custode: tappe, controlli del server, stelle, premio, sblocchi, prima di andare via
```
Dopo `supabase db reset --local` fai anche `supabase stop && supabase start`: con la CLI 3.6 il reset fa perdere i modelli
delle email (arriva «Your sign-in link» senza codice e falliscono le prove con l'accesso via email).
Una funzione nuova in `supabase/functions/` la copia locale la vede solo dopo
`supabase stop && supabase start`; una modificata dopo `docker restart supabase_edge_runtime_SupremeBlader`.
Per una regola o tabella nuova aggiungi casi a `supabase/tests/sicurezza.sql`:
almeno uno "estraneo NON può" e uno "chi partecipa può".

## Stato attuale (1/1/2027, sera)

- **Online: 4.3.3** su https://astrospin.it (trasloco fatto il 23/12). Contiene la 4.1 (lampo, club, regole della settimana, Percorso del Custode),
  la 4.2 (trottole vere, prima partita e iscrizione più rapide), i turni da 15 minuti (4.3) e gli XP solo dalle battle vinte (4.3.1),
  le stelle giuste in Home (4.3.2) e «Gioca contro…» in alto nella sala del torneo (4.3.3).
- **Torneo di Lancio:** 5 gennaio 2027, ore 21, turni da 15 minuti, già creato. Da quel giorno XP e Stelle contano (`stagione.da`).
- **Migrazioni online** fino a `20270101190000_turni_brevi`. `20261222000004_via_eta_comune` **non** è applicata: va spostata fuori prima di ogni `db push`.
- **Test delle regole** scritti da Copilot (PR #4): `node --test tests/regole-gioco.mjs`, da far passare prima di ogni uscita, 12 su 12 sulla 4.3.1. I due rossi sugli XP sono stati corretti nella 4.3.1.

Il dettaglio di ogni uscita sta in `supabase/PUBBLICAZIONE.md`. Chi pubblica una versione aggiorna anche questa sezione.

## Piano delle versioni

Prima di ogni lavoro leggi `PIANO.md`: un aggiornamento al mese, novità nel ramo `cantiere`, su `main` solo uscite e correzioni.

## Blocco delle pubblicazioni

**Fino al lancio del 5 gennaio 2027** escono solo correzioni e ciò che Daniele chiede espressamente, sempre col suo sì. Le altre idee si scrivono in `IDEE.md`.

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
aggiornano anche le sezioni toccate di `wiki.html` (Wiki), `inizia.html` (guida veloce) e
`LOGICHE.md` (documento interno con tutte le regole, i numeri e le «sfide» del gioco: XP, Premi, bot, limiti).
Il messaggio di commit dice quali sezioni di Wiki e guida sono state aggiornate, così
l'allineamento resta tracciabile da chiunque. Fonti di verità: questo file per sicurezza
e pubblicazione, `GRAFICA.md` per grafica e UX, `LOGICHE.md` per le regole del gioco.

**Novità per i giocatori:** a ogni versione pubblicata aggiungere in cima al capitolo «Novità» di `wiki.html` (`#novita`) cosa cambia, in parole semplici. Il link «Novità» sta accanto al numero di versione in Home e nel Profilo.
