# Pubblicazione della correzione di sicurezza (dicembre 2026)

## Stato
| Passo | Stato |
|---|---|
| 0. Copia di sicurezza | fatto il 13/12/2026 |
| 1. Database, parte A | fatto e verificato il 13/12/2026 |
| 2. Funzione notifiche (versione 7) | fatto e verificato il 13/12/2026 |
| 3. Sito su `main` (commit 525b37e) | fatto e verificato il 13/12/2026 |
| 4. Database, parte B | fatto il 13/12/2026 (anticipato su richiesta del proprietario) |

Ordine pensato per non rompere il gioco online in nessun momento. Gli utenti non devono
fare nulla: account e accesso restano uguali. Comandi dal Mac in `~/SupremeBlader`, ramo `main`,
con `supabase login` già fatto (il collegamento al progetto non chiede la password).
Lanciati da un assistente AI, i comandi che cambiano il database online vogliono `--yes`:
va aggiunto solo dopo l'ok del proprietario.

## 0. Copia di sicurezza
In `~/SupremeBlader-backup/` (fuori dal repository, contiene dati personali):
`2026-12-13_schema.sql` e `2026-12-13_dati.sql`. Gli account (email) restano su Supabase.

## 1. Database, parte A (compatibile con il gioco di prima)
```bash
supabase link --project-ref mhurjgrusecpkpdvlfvt
supabase migration repair --status applied 20261212000000   # schema di partenza già online
supabase db push --remote --dry-run                         # doveva elencare SOLO ..._sicurezza_a.sql
supabase db push --remote
```
Annullamento (solo prima della parte B): `supabase/rollback/annulla_parte_a.sql`.

## 2. Funzione notifiche
```bash
supabase functions deploy notify-turn --project-ref mhurjgrusecpkpdvlfvt --use-api
```
Annullamento: copia `supabase/backup/notify-turn.online.ts` al posto di
`supabase/functions/notify-turn/index.ts` e rilancia il deploy.

## 3. Sito (GitHub Pages)
Il ramo con le modifiche è stato unito in `main` e pubblicato.
Annullamento: `git revert 525b37e` e push (la parte A va bene anche col sito vecchio).

## 4. Database, parte B
Il file ora è in `supabase/migrations/`. Toglie dalla tabella pubblica le vecchie colonne di età e comune (già vuote) e il meccanismo
di transizione. Prima controllare che il sito funzioni e che nessuno abbia segnalato problemi.
```bash
supabase db query --remote --read-only "select count(*) from public.profiles where eta is not null or citta is not null or provincia is not null or regione is not null"   # deve dare 0
supabase db push --remote --dry-run    # deve elencare SOLO 20261214000000_sicurezza_b.sql
supabase db push --remote
```
Poi verificare sul sito: profilo (età e comune), duello, club, torneo, notifiche.
Dopo questo passo il sito vecchio non va più rimesso online e l'annullamento della parte A non vale più.

## Versione 4.0B: uscita il 16/12/2026, manca solo la `…04` (con il sì di Daniele)

Ordine: backup → migrazioni `20261222000000_nomi`, `20261222000001_premi_veri`, `20261222000002_attivita_avvisi_classifiche`, `20261222000003_fascia_provincia` (**non** la `…04`) → controllare che il server legga i dati protetti (`select has_table_privilege('service_role','public.profiles_private','select')` deve dare `true`, permesso aggiunto nella `…03`) → controllare che `stagione.da` sia il
5 gennaio 2027 (nel cantiere è diversa) → funzioni `gioca` e `regia` → sito → **per ultima** `20261222000004_via_eta_comune`, che cancella età esatta e comune
(il sito vecchio li usa: prima verificare il nuovo; tenerla fuori dalla cartella durante il primo `db push`). Fino alla `…03` il sito vecchio funziona con il database nuovo; dopo la `…04` il suo Profilo no.
Annullamento: sito con `git revert`, funzioni dal commit precedente; le tabelle nuove possono restare. Se Daniele scarta
qualcosa, toglierlo dal cantiere prima di unire.
**Nomi nuovi (Astrospin Universe):** con la 4.0B ripubblicare anche `gioca`, `notify-turn` e `regia`, e cambiare a mano il nome del gioco nelle email di accesso (pannello Supabase, modelli e mittente). `vetrina.html` è una **bozza**: prima di pubblicarla servono i testi approvati e l'informativa pronta. `privacy.html` è una **bozza**: non va online con parti in giallo (`grep 'class="da"' privacy.html` deve essere vuoto). Quando è
definitiva, collegarla con un semplice link da iscrizione, Profilo, Wiki e guida, senza caselle da accettare.

## Avversari automatici (bot)
Ordine: backup → migrazione `20261223000000_bot` (tabella `bot` e 5 profili) → funzioni `gioca` e `torneo`
(`torneo` con `--no-verify-jwt`) → controllo: `gioca` con `{"azione":"sveglia"}` senza segreto → 403; dopo 5 minuti
in `sveglia.esito`/risposta della sveglia c'è anche `bot`. Nessuna modifica al sito.
Spegnere: `update public.bot set attivo = false;` (uno solo: `where profile_id = '…'`). Le sfide dei bot ancora in
attesa restano: si possono rifiutare o cancellare. Annullamento completo: funzioni `gioca` e `torneo` dal commit
precedente.

## Pubblicazioni successive
| Data | Cosa | Verifica |
|---|---|---|
| 13/12/2026 | Canali in tempo reale privati (migrazioni `20261215000000`, `20261215000001`, sito `174edf4`) | sconosciuto rifiutato dal canale privato; pagina senza errori |
| 13/12/2026 | Codice email valido 15 minuti invece di 60 (`supabase config push` con la sola voce `auth.email.otp_expiry`) | impostazioni riscaricate e confrontate: cambiata solo quella voce |
| 13/12/2026 | Partite decise dal server: backup `~/SupremeBlader-backup/2026-12-13_pre-punto1_*`, migrazione `20261216000000` (parte A), funzione `gioca`, sito `cd3c382` (anche CSP), migrazione `20261216000001` (parte B, blocco) | funzione senza login → 401; sito online senza errori; trigger `*_guardia` e `matches_classifica` presenti |
| 13/12/2026 | Correzione: permesso a `service_role` su `segreti_partita` (migrazione `20261216000002`; online le tabelle nuove non lo ricevono da sole) e messaggio d'errore nel sito (`79476fe`) | `has_table_privilege` = true; sito senza errori |
| 13/12/2026 | Lancio con l'anello (sito `c3ce2de`, versione 2.4) | prova anello contro il computer sul sito online 8/8 |
| 13/12/2026 | Tattica di lancio (inclinazione e direzione), anello che accelera in 1,5 s: funzione `gioca` e sito (versione 2.6). Nessuna modifica al database: la tattica sta nei JSON di mossa e battle | funzione senza login → 401; prova anello sul sito online |
| 13/12/2026 | Guida passo passo (sito `c542499`, versione 2.7) | prova guida da ospite sul sito online 23/23 |
| 13/12/2026 | Notifiche che portano alla schermata giusta (funzione `notify-turn` con `?apri=…`, `sw.js`), inviti prima di «crea» nelle pagine Duelli, Tornei e Club (versione 2.8) | funzione senza login → 401; sito online senza errori |
| 13/12/2026 | Correzioni grafiche: selezioni nel colore Lega, focus visibile sui select, guida «Gioca!» a punti, indice Wiki a una colonna sotto 400px, tolto CSS delle vecchie pile (versione 2.9) | sito online senza errori |
| 14/12/2026 | Tornei programmati e Regia (versione 3.0): backup `~/SupremeBlader-backup/2026-12-14_pre-regia_*`, migrazioni `20261217000000` e `20261217000001`, funzioni `gioca`, `torneo`, `regia` (le ultime due con `--no-verify-jwt`: controllano da sole chi chiama), poi il sito. Una tantum, a mano: indirizzo della funzione in `sveglia.url` e proprietario in `amministratori` | righe invariate; 0 permessi ad `anon`; funzioni senza login → 401, sveglia senza segreto → 403; primo giro della sveglia senza errori; sito 2.9 provato in locale col database nuovo |
| 14/12/2026 | Invito automatico ai nuovi iscritti per i tornei ufficiali aperti a tutti: backup `2026-12-14_pre-invito-nuovi_*`, migrazione `20261218000000`, funzione `regia`, sito (`regia.js`, Wiki) | prove locali passate; trigger presente online; funzione senza login → 401. Annullamento: `drop trigger invita_nuovo_iscritto on public.profiles` in una migrazione nuova |
| 14/12/2026 | Avvisi nella campanella in Home (versione 3.1): funzione `regia` (notifica con `?apri=avvisi`) e sito. Nessuna modifica al database | prove locali passate; funzione senza login → 401; sito online senza errori |
| 14/12/2026 | Premi in anteprima, creazione dalla Regia, ultimi iscritti (versione 3.2): backup `2026-12-14_pre-premi_*`, migrazione `20261219000000` (tabella e deposito `premi`), funzioni `gioca` (motore rigenerato, esiti identici) e `regia`, sito | prove locali passate; 6 premi online; funzioni senza login → 401; sconosciuti senza accesso alla tabella |
| 14/12/2026 | Premi in bozza visibili nel gioco solo a chi lo gestisce (versione 3.3): backup `2026-12-14_pre-bozze_*`, migrazione `20261220000000`, sito | prove locali passate; funzioni invariate |
| 14/12/2026 | Scelta della combo nella prova dei premi (versione 3.4): solo sito | prove locali passate; database e funzioni invariati |
| 14/12/2026 | Tornei aperti, scelta «Aperto a tutti», condivisione su WhatsApp e link `?torneo=` (versione 3.5): backup `2026-12-14_pre-tornei-aperti_*`, migrazione `20261221000000`, funzione `regia`, sito | prove locali passate; torneo di Natale aperto a tutti, gli altri privati |
| 14/12/2026 | Barra delle sezioni in basso e Home più corta (versione 3.6): solo sito, più un avviso a tutti nella campanella | prove locali passate; database e funzioni invariati |
| 14/12/2026 | Correzione urgente (versione 3.6.1), eccezione «dati persi» al blocco: le combo salvate venivano rimesse a quelle vecchie e, cambiando Lega, sovrascritte sul server. Solo sito, con l'ok di Daniele | `salva-combo.mjs` e prove locali passate; database e funzioni invariati |
| 15/12/2026 | Correzioni (versione 3.7): chi si iscrive con un nome da giocatore già usato entra con un numero accanto, invece di restare fuori; inviti ai tornei mai contati due volte. Solo sito, pubblicato all'1:00 su richiesta di Daniele | prove locali passate; database e funzioni invariati |
| 16/12/2026 | Versione 4.0B, Astrospin Universe: backup `~/SupremeBlader-backup/2026-12-16_pre-4.0B_*`, migrazioni `20261222000000`…`03` (non la `…04`), funzioni `gioca`, `notify-turn`, `regia` (`--no-verify-jwt`), sito `a11ba10` | prove locali passate (unico fallimento: nome «Pulsar» già usato da un premio di prova nel database locale, non un errore); online `has_table_privilege` service_role su `profiles_private` = true, `stagione.da` = 5/1/2027 00:00, 0 permessi ad `anon`, profili e premi invariati; funzioni senza login → 401; pagine online senza errori JavaScript, manifest e icone 200 |
| 16/12/2026 | Sfide online più ordinate (versione 4.0B.1): duelli in corso e finiti in schede chiuse con il numero, «Sfida un giocatore» in evidenza. Solo sito, su richiesta di Daniele | prove locali passate; database e funzioni invariati |
| 16/12/2026 | Avversari automatici, su richiesta di Daniele: backup `2026-12-16_pre-bot_*`, migrazione `20261223000000_bot`, funzioni `gioca` e `torneo`. Sito invariato | prove locali passate (`bot.mjs` 12/0, `gioca`, `e2e-locale`, `premi-veri`, tornei); online 5 bot attivi, tabella `bot` invisibile ai giocatori, sveglia senza segreto → 403 |
| 16/12/2026 | Versione 4.0B.2, su richiesta di Daniele: «Scopri» i club con richiesta di accesso (backup `2026-12-16_pre-club-richieste_*`, migrazione `20261223000001_richieste_club`), lista dei Custodi da sfidare, pulsante degli inviti che non resta più bloccato. Sito | prove locali passate (`club-richieste.mjs` 22/0 e le altre); online `club_richieste` con RLS e 3 regole, niente ad `anon` |
| 16/12/2026 | Bot che accettano subito: funzioni `gioca` e `torneo`, migrazione `20261223000002_bot_subito` (alla nuova sfida a un bot il database chiama `torneo` con `solo_bot`) | `bot.mjs` 14/0, tornei e partite passate; trigger `sfida_a_bot` presente online |
| 16/12/2026 | Bot che si sfidano tra loro (storico): funzione `gioca` | `bot.mjs` 19/0, `gioca.mjs` 30/0 |
| 16/12/2026 | Versione 4.0B.3, correzione segnalata da Daniele: «Avvisalo su WhatsApp» tra le Sfide inviate a un giocatore. Solo sito (`9cb011f`), con il suo sì | pagina senza errori JavaScript, messaggio WhatsApp controllato; database e funzioni invariati |
| 16/12/2026 | Limiti dei bot: 3 partite al giorno per giocatore, una alla volta con lo stesso bot, tra bot una aperta e al massimo 4 al giorno. Funzione `gioca` | `bot.mjs` 23/0 |
| 16/12/2026 | 🤖 sui bot visibile solo agli amministratori: migrazione `20261223000003_bot_regia`, sito | `bot-segno.mjs` 5/0, barra-sezioni 40/0, e2e 47/0 |
| 16/12/2026 | Mittente delle email di accesso: Daniele passa da un indirizzo Gmail a **game@astrospin.it** (Astrospin Universe) via Brevo SMTP, dominio astrospin.it autenticato su Brevo (DKIM, DMARC); risposte inoltrate da Register.it. Pannello Supabase, nessun file | prova di accesso di Daniele: email arrivata da game@astrospin.it |
| 16/12/2026 | Modelli delle email tradotti da Daniele (Authentication > Email Templates): Magic Link, oggetto «Il tuo codice per Astrospin Universe» con il codice ({{ .Token }}) in evidenza; Confirm signup, oggetto «Benvenuto in Astrospin Universe: il tuo codice» con il codice; Invite, Change Email, Reset Password e Reauthentication solo oggetto tradotto. Pannello Supabase, nessun file. Da fare: eliminare su Brevo il vecchio mittente Gmail «Supreme Blader» | fatto da Daniele nel pannello |
| 16/12/2026 | «Online ora» nella pagina Oggi della Regia, su richiesta di Daniele: backup `2026-12-16_pre-online-ora_*`, migrazione `20261223000004_online_ora` (tabella `uso_ora`, `uso_segna`, `regia_online`; tenuta fuori la `20261222000004`), funzione `regia` (`--no-verify-jwt`), sito `0b3b75e` (solo Regia). Online alle 22:23 | prove locali `sicurezza.sql` 38/0, `regia.mjs` 89/0; online funzione senza login → 401, `rpc/regia_online` e `uso_ora` rifiutati ad `anon`, `uso_ora` con RLS, 0 permessi ad `anon`, `authenticated` senza lettura, `service_role` sì |
| 17/12/2026 | Versione 4.0B.4, correzione segnalata da Daniele: «login richiesto» salvando l'ordine contro un bot. Su risposta 401 delle funzioni `gioca`/`torneo` il sito rinnova la sessione e riprova una volta, altrimenti chiede di uscire e rientrare; «Esci» con `scope: "local"`. Solo sito (`bfda9d0`), online alle 7:20 col suo sì | prova locale con server finto (rinnovo, sessione chiusa, doppio 401); sito online risponde 4.0B.4; database e funzioni invariati |
| 17/12/2026 | Versione 4.0B.5, su richiesta di Daniele (primi tester da Instagram): distintivo «Pioniere della beta» per chi ha il regalo della beta. Backup `2026-12-17_pre-pionieri_*`, migrazione `20261224000000_pionieri` (funzione `pionieri()`, solo `authenticated`; tenuta fuori la `20261222000004`), sito `3af068b`. Online alle 15:20 col suo sì | prove locali `sicurezza.sql` 41/0, `pionieri.mjs` 6/0; online `anon` senza permesso, `authenticated` sì, pionieri 0 (sblocchi dal 5/1), `stagione.da` 5/1/2027 |
| 17/12/2026 | Distintivo Pioniere visibile da subito, su richiesta di Daniele: backup `2026-12-17_pre-pionieri-subito_*`, migrazione `20261224000001_pionieri_subito` (pioniere = regalo della beta oppure partita online finita prima di `stagione.da`, non a tavolino, niente bot). Sito invariato, solo Wiki | prove locali `pionieri.mjs` 10/0, `sicurezza.sql` 41/0 |
| 18/12/2026 | **Versione 4.0 online** (decisione di Daniele: esce subito invece del 5/1; il suo «vai» alle 10:04). Manutenzione accesa da Daniele in Regia. Backup `2026-12-18_pre-4.0_*` (10:05), migrazioni `20261225000000_cielo` e `20261226000000_assistenza` (10:06, tenuta fuori la `20261222000004`), funzioni `gioca` e `regia` (10:06), sito `7da31fd` su `main` (10:07). `stagione.da` invariata: Stelle in anteprima fino al 5/1 | prove sul Mac tutte verdi (sicurezza 55, gioca 30, regia 89, assistenza 12, premi-veri 53, pionieri 10, barra 45, guide 31, tutorial 35, e2e 48, motore allineato); online `anon` senza permesso su `segnalazioni` e `cielo`, funzioni 401 senza accesso, sito risponde 4.0 alle 10:08 |
| 18/12/2026 | Versione 4.0.1, correzione segnalata da Daniele: «il tuo accesso è scaduto» salvando l'ordine di un duello. Rinnovo fallito → uscita locale automatica e accesso con email già scritta; rinnovo riuscito ma ancora 401 → messaggio distinto. Solo sito, col suo sì («correggi direttamente online») | prova locale con Supabase finto `accesso-locale.mjs` 18/0 (accesso chiuso, rinnovo ok ma rifiutato, rinnovo ok e salvato); database e funzioni invariati |

## Lancio del 5/1/2027: uscito come 4.0 il 18/12 (vedi riga sopra)
Da pubblicare insieme, solo col sì di Daniele: migrazione `20261226000000_assistenza` (tabella `segnalazioni`, funzione `segnala`),
funzione `regia` (Avvisi › Segnalazioni, azione `segnalazione`), migrazione `20261225000000_cielo` e funzione `gioca` (Cielo), sito (Sfide in pila, «Tocca a te», Profilo chiuso, Assistenza, versione «4.0»).
Attenzione: `cantiere` contiene già anche la preparazione del trasloco: la **4.0B.6** prima del lancio si pubblica dal ramo
`claude/project-thread-nfhv8l` (solo trasloco), **non** da `cantiere`. Prove nel container cloud: `sicurezza.sql` 50/0, `assistenza.mjs` 12/0;
`regia.mjs`, `regia-schermate.mjs`, `gioca.mjs` ed `e2e-locale.mjs` completo vanno fatti girare sul Mac (qui le funzioni non partono).
17/12 sera: unito anche **«Riaccendi il cielo»** (scelta di Daniele: esce al lancio; migrazione `20261225000000_cielo`, ritorno `supabase/rollback/annulla_cielo.sql`).
Prove sul Mac, cantiere 4d809ff: sicurezza 55/0, gioca 30/0, regia 89/0, assistenza 12/0, premi-veri 53/0, pionieri 10/0, barra-sezioni 45/0, e2e-locale 48/0, motore allineato.

**18/12: la 4.0 esce subito (decisione di Daniele), dal ramo `cantiere`.** Ordine, ogni passo col suo sì: (1) manutenzione accesa
dalla Regia (Interruttori › Manutenzione: il gioco mostra «Torniamo tra poco»; allo spegnimento il tempo dei turni si restituisce);
(2) backup in `~/SupremeBlader-backup`, `20261222000004_via_eta_comune` spostata fuori, `supabase db push` (cielo + assistenza);
(3) `supabase functions deploy gioca` e `regia`; (4) push `cantiere:main`; (5) controllo sul sito e manutenzione spenta.
La preparazione del trasloco esce dentro la 4.0 (i link seguono l'indirizzo da soli; nessun file CNAME fino al 30/12).

Nota: le impostazioni di Supabase (auth, ecc.) non stanno in `supabase/config.jsonc`, che è
la configurazione della copia locale. Per cambiarle online: `supabase config pull` in una
cartella temporanea, modificare solo la voce voluta, `supabase config diff`, poi `config push`.

Annullamento del punto "partite decise dal server": la parte B si toglie con una migrazione
nuova che fa `drop trigger` di `duels_guardia`, `matches_guardia`, `tournament_players_guardia`,
`tournaments_guardia` (solo dopo aver rimesso un sito che non usa `gioca`). Il sito si
annulla con `git revert cd3c382`. Il backup dei dati è nella cartella indicata sopra.

Annullamento di "tornei programmati e Regia": il sito si annulla con `git revert` del commit di
unione (il sito 2.9 funziona con questo database); la sveglia si ferma con
`select cron.unschedule('tornei')`. Le tabelle nuove possono restare: senza il sito non fanno nulla.
Il blocco di una persona o di una funzione si toglie anche a mano da `sospensioni` e `impostazioni`.

## Missioni del giorno e compagnia (prova del 19/12/2026, NON online)

Unito nel `cantiere` il 19/12 (ramo `copilot/improve-game-engagement`): missioni del giorno (stelle, motore), grado di stagione,
maestria delle Lame, rivali, festa, «Condividi il risultato». Una sola migrazione (le soglie). Se Daniele lo approva, esce con un
aggiornamento mensile (non prima del 2 febbraio), in quest'ordine e ognuno col suo sì:
1. Database: migrazione `20261227000000_soglie_cielo` (soglie dei premi più alte, scelta del 19/12; cambia solo i valori ancora uguali a quelli di prima). Le missioni non hanno bisogno di altro: si calcolano dalle colonne che `gioca` legge già.
2. Funzione: `supabase functions deploy gioca` (usa il motore nuovo: senza, il server scriverebbe meno stelle di quelle che mostra il sito).
3. Sito: unione su `main`.
Partita lampo (19/12, stesso pacchetto o uscita successiva): nel passo 1 anche `20261227000001_lampo` (colonne nuove di `duels`,
tabella `coda_lampo` con RLS e `grant` a service_role, `lampo_accoppia`, guardia che ignora anche `a_tavolino`): compatibile con il sito
già online, che non usa le colonne nuove. Nel passo 2 la stessa `gioca`. Prove: `lampo.mjs`, `lampo-locale.mjs`, `sicurezza.sql`.
Reazioni (19/12): nel passo 1 anche `20261227000002_reazioni` (tabella `reazioni` con RLS, solo le 6 faccine, aggiunta al
tempo reale), dopo `lampo`. Nel passo 2 la stessa `gioca`. Prove: `reazioni.mjs`, `reazioni-locale.mjs`, `sicurezza.sql`.
Club (19/12): nel passo 1 anche `20261227000003_club_settimana` (tabella `club_sfide` con RLS, funzioni `club_settimana`,
`club_sfida_lancia`, `club_sfida_rispondi`), dopo `reazioni`. Nessuna funzione Edge. Prove: `club-settimana.mjs`, `club-settimana-locale.mjs`, `sicurezza.sql`.
Regole della settimana (19/12): nel passo 1 anche `20261227000004_regole_settimana` (colonne `regola` in duels e matches,
`regola_settimana`, `regole_calendario`, interruttore `regole`), dopo `club_settimana`. Nel passo 2 `gioca` **e `regia`**
(interruttore nuovo) con il motore rigenerato (`estrai_motore.py --check`); nel passo 3 anche `assets/regia.js`.
Attenzione: il sito vecchio con il database nuovo gioca contro il computer senza regola, ed è giusto così.
Prove: `regole.mjs`, `regole-locale.mjs`, `tattica.mjs`, `sicurezza.sql`.
Veto (19/12): nel passo 1 anche `20261227000005_veto` (colonne `con_veto` e `veti` in matches, `segreti_partita.veto`,
`veto_guardia`), dopo `regole_settimana`. Nel passo 2 `gioca` e `torneo` (usa `torneo.js` per il tavolino) con il motore
rigenerato. Attenzione all'ordine: le partite a 7 nate dopo la migrazione chiedono il veto, quindi sito e `gioca` nuovi
vanno pubblicati subito dopo il database (meglio senza finali di torneo in corso). Prove: `veto.mjs`, `veto-locale.mjs`, `sicurezza.sql`.
Abitudini (19/12): nel passo 1 anche `20261227000006_abitudini` (solo la funzione `abitudini`), dopo `veto`. Nessuna
funzione da pubblicare; nel passo 3 il sito. Se il sito esce prima del database la scheda semplicemente non compare.
Prove: `abitudini.mjs`, `abitudini-locale.mjs`, `sicurezza.sql`.
Prima partita guidata (19/12): `20261227000007_prima_partita` (colonna `premi.benvenuto`, premio `x-prima-scintilla`,
funzione `premio_benvenuto`) va **dopo** la `gioca` nuova (motore rigenerato: `premiMeritati` salta i premi di benvenuto; con la
`gioca` di prima i pionieri della beta riceverebbero la skin dalle partite): vedi il riassunto qui sotto. Nel passo 3 il sito con
`assets/premio-prima-scintilla.jpg`. Prove: `prima-partita.mjs`, `tutorial-locale.mjs`, `sicurezza.sql`.
Funzione e sito vanno pubblicati a pochi minuti di distanza: in mezzo, sito e server contano le stelle in modo diverso.
Prove sul Mac dopo `db reset` (19/12): vedi la riga in `PIANO.md`.

### Ordine di uscita della Fase 2 (riassunto del 19/12, niente è stato pubblicato)

Tutto con il sì di Daniele, non prima del 5/1, possibilmente senza finali di torneo in corso. Prima la copia di sicurezza (passo 0).

1. **Database, prima parte**, in quest'ordine: `20261227000000_soglie_cielo`, `…01_lampo`, `…02_reazioni`, `…03_club_settimana`,
   `…04_regole_settimana`, `…05_veto`, `…06_abitudini`. Il sito di prima continua a funzionare, tranne le partite a 7 nate da qui
   in poi, che aspettano il veto: per questo i passi 2 e 4 vanno fatti subito dopo.
2. **Funzioni**: `gioca`, `torneo`, `regia` (tutte con il motore rigenerato: `python3 supabase/scripts/estrai_motore.py --check`).
3. **Database, seconda parte**: `20261227000007_prima_partita`, `…08_negozio_stelle` e `…09_piu_custodi`. Vanno **dopo** `gioca`: la `gioca` di
   prima darebbe la skin «Prima Scintilla» e le skin del negozio ai pionieri della beta come se fossero il loro regalo.
4. **Sito**: unione su `main`, con `assets/regia.js`, `assets/premio-prima-scintilla.jpg` e le 3 immagini del negozio
   (`premio-supernova-ghiaccio`, `premio-titano-ametista`, `premio-cometa-rubino`). Pochi minuti dopo il passo 2.
5. Controllo: le prove in sola lettura e una partita vera per tipo (duello, lampo, torneo con finale a 7) dal telefono.

Il pass estetico (`PROPOSTA-PASS.md`) non esce: è solo una proposta.

### 4.1.1, splash e nome grafico (23/12/2026, sì di Daniele alle 6:34)

Solo sito: nessuna migrazione, nessuna funzione. Commit a sé, prima del trasloco del dominio (che esce dopo, come 4.1.2).
Prova: `splash-locale.mjs` 24/0. Per tornare indietro basta un `git revert` del commit della 4.1.1.
Poi, stesso giorno e stesso numero: icona nuova (scelta di Daniele alle 6:50) e anteprima dei link `anteprima-nome.jpg`. Solo immagini.

### Uscita della 4.1 (notte tra il 22 e il 23/12, via libera di Daniele del 22/12 alle 20:21)

Daniele ha chiesto di pubblicare tutto stanotte, quindi la regola «non prima del 5/1» qui sopra è superata. `stagione.da` online resta
il 5/1/2027: stelle, negozio e premi del percorso contano da quel giorno. Ordine seguito:

0. Copia di sicurezza in `~/SupremeBlader-backup` (schema e dati in sola lettura).
1. Migrazioni `20261227000000` … `…06_abitudini` (la `20261222000004_via_eta_comune` resta fuori: non è mai stata applicata online e
   si decide a parte).
2. Funzioni `gioca`, `torneo` e `regia` (queste due con `--no-verify-jwt`), con il motore rigenerato.
3. Migrazioni `…07_prima_partita`, `…08_negozio_stelle`, `…09_piu_custodi`, `20261228000000_percorso`, `20261228000001_pionieri_benvenuto`.
4. Sito: `cantiere` su `main` (con `assets/lingua.js`, `assets/lingua-en.js`, `assets/premio-nebulosa-aurora.jpg`).
5. Controlli in sola lettura.

**Esito del 23/12 mattina (Daniele):** partite vere dal telefono (duello, lampo, torneo) provate, tutto ok; email del codice in due
lingue: modelli «Magic link» e «Confirm signup» aggiornati nel pannello e provati da telefono; titolo di beta tester a @gengischad **non dato**, voce eliminata
su sua richiesta; account di prova daniele@test.local ricreato nel cantiere.

**Da fare a mano da Daniele** (servono il pannello o il secondo codice, che Claude non ha; stato sopra):
- Email del codice in due lingue con il codice su una riga da solo: copia il contenuto di `supabase/templates/codice.html` (senza
  il commento iniziale) nel pannello di Supabase › Authentication › Emails, nei modelli «Magic link» e «Confirm signup». (Superato il 30/12: `config push`
  con dichiarate solo le voci da cambiare, CLI 3.6.0, lascia intatte le altre; verificato prima e dopo, vedi sotto.)
- Titolo di beta tester a @gengischad: Regia › Giocatori › gengischad › «Dai il titolo di beta tester».

### Trasloco su astrospin.it (23/12/2026, anticipato su richiesta di Daniele delle 6:32)

- 6:40-7:03: Muse (per Daniele) cambia la zona DNS su Register.it (A @ → 4 indirizzi GitHub, tolto 195.110.124.133; www → danittm.github.io;
  email e TXT intatti) e Site URL di Supabase = https://astrospin.it. Controllo di Claude da Google e Cloudflare: tutto OK.
- **7:04: 4.1.2 su `main` e `cantiere`** (commit 62c46e0: file `CNAME`, link, Novità). Certificato https già valido alle 7:05.
- Controlli in sola lettura (`strumenti/controlla-dominio.sh`, Playwright senza login su gioco, Wiki, guida, Regia, vetrina): nessun errore;
  il vecchio indirizzo rimanda al nuovo.
- 7:18: «Enforce HTTPS» attivo (Muse per Daniele). 7:20 controllo completo 19 OK su 19: http e vecchio link finiscono su https.
- 7:21: funzioni con `SITO` = https://astrospin.it/ pubblicate dal Mac (sì di Daniele delle 7:20), dal commit a6692d0, nessuna migrazione:
  notify-turn 10, gioca 12, torneo 5, regia 10. Tornare indietro: ripubblicarle dal commit 6ed3b93.
- 7:24: Daniele approva il testo dell'annuncio ai tester (Bacheca Regia, Bacheca WhatsApp, storia Instagram), lo pubblica lui:
  «Da oggi Astrospin ha casa sua: astrospin.it 🪐 Apri il gioco dal nuovo indirizzo e rientra con la tua email e il codice: account e
  progressi ci sono tutti. Poi riaggiungilo alla schermata Home, cancella la vecchia icona e riattiva le notifiche. Il 5 gennaio lancio
  ufficiale e Torneo di Lancio per i beta tester.» Link su Instagram, WhatsApp e itch.io (`?lang=en`): Muse.
- Cuscinetto: pulizia delle notifiche doppie (iscrizioni push di prima delle 7:04 per chi ne ha una nuova) dal 3/1, col sì di Daniele.
- Tornare indietro: `git revert 62c46e0` su `main` (solo il trasloco); il TXT `_github-pages-challenge-danittm` non si tocca mai.

### Chi gioca senza account in Regia, 4.1.3 (online dal 25/12/2026 alle 15:59, sì di Daniele delle 15:51)
Ordine: backup; `20261222000004_via_eta_comune` spostata fuori; `supabase db push` (solo `20261229000000_ospiti`); funzione `regia`
(`--no-verify-jwt`); sito su `main`. La funzione va **dopo** la migrazione: senza la tabella la Regia non si apre.
Tornare indietro: ripubblicare `regia` e il sito di prima; la tabella può restare.

**Esito del 25/12:**
- Prove sul Mac, senza reset del database locale: sicurezza 103/0, regia 95/0, ospiti 19/0, attivita 26/0, gioca 30/0, motore allineato.
- 15:54-15:57: backup `2026-12-25_pre-ospiti_*` (schema e dati).
- 15:57: dry-run con la sola `20261229000000_ospiti`, poi migrazione applicata (`20261222000004_via_eta_comune` tenuta fuori e rimessa a posto).
- 15:58: funzione `regia` versione 11; subito dopo il sito, commit 48ec84e su `cantiere` e `main`. 15:59: astrospin.it risponde 4.1.3.
- Controlli online: `regia` senza login → 401; `uso_ospiti` rifiutata ad `anon` (401), RLS attiva, `service_role` legge; `ospite_segna`
  vuota con la chiave `anon` → 204 e nessuna riga aggiunta; index, Regia, Wiki e informativa identici a `main`.
- Non provato: la pagina «Oggi» online con l'accesso vero (serve il codice di Daniele).
- Con la CLI 3.6 i comandi verso il database online vogliono `--remote`, altrimenti lavorano sulla copia locale; i due `db dump` vanno
  fatti uno dopo l'altro (insieme si annullano la password temporanea).

### Chi prova senza account, 4.1.4 (sì di Daniele del 30/12/2026, 17:08 «fai tutto direttamente» e 17:09 «online»)
Ordine: backup; `20261222000004_via_eta_comune` spostata fuori; `supabase db push` (solo `20261230000000_ospiti_passi`, compatibile con il
sito di prima); sito su `main`. Nessuna funzione da ripubblicare. Tornare indietro: `git revert` del commit del sito; la migrazione può restare.

**Esito del 30/12:**
- Prove in una copia locale completa nel cloud, tutte verdi (sicurezza 103, regia 95, ospiti 22, tutorial 39, e2e 48, gioca 30 e le altre schermate). In
  `accesso-locale` 2 casi rossi (B e C, numero di tentativi) c'erano già identici nella 4.1.3: da rivedere a parte.
- 17:44: backup `2026-12-30_pre-ospiti-passi_*`. 17:46:32: migrazione applicata, dry-run con quella sola.
- 17:54:53: sito, commit fac2351 su `cantiere` e `main`. 17:55:47: astrospin.it risponde 4.1.4; pagine identiche a `main`.
- Non provato online con un telefono vero, per non falsare i conteggi.

### Rete assente durante il rinnovo dell'accesso, 4.1.6 (sì di Daniele del 30/12/2026, 19:58, dalla scheda)
Segnalazione: su iPhone il codice va rifatto a ogni rientro. Difetto della 4.0.1: un rinnovo fallito per rete (AuthRetryableFetchError, 5xx)
era trattato come accesso chiuso e faceva uscire. Ora si esce solo se il server rifiuta il rinnovo. Solo sito, tornare indietro: `git revert`.
Nota: la prova `accesso-locale` rossa dalla 4.1.3 era un difetto della prova (il 401 finto colpiva la chiamata «premi» all'avvio), corretta.

**Esito del 30/12:** prove locali `accesso-locale` 23/0 (nuovo caso D, rete assente), `guide-locale` 31/0. Database e funzioni invariati.

### Email del codice per iPhone (30/12/2026, richiesta di Daniele delle 19:58 «i cambi li devi fare tu»)
Segnalazione: iPhone non propone più il codice sopra la tastiera (all'inizio sì, con l'email standard di Supabase). Oggetto di «Magic link» e
«Confirm signup» ora «{{ .Token }} è il tuo codice Astrospin · your code»; testo da `supabase/templates/codice.html` (523705c) con il codice una volta sola.
Fatto dal Mac con `supabase config push` (CLI 3.6.0) con dichiarate SOLO quelle 4 voci: «4 properties pushed», poi «Nothing to push»; le altre
impostazioni confrontate prima e dopo sono uguali. Copia dei testi vecchi: `~/SupremeBlader-backup/2026-12-30_pre-email-codice.json`
(oggetti vecchi: «Il tuo codice di accesso» e «Benvenuto in Astrospin Universe: il tuo codice»). Tornare indietro: ripubblicare quei 4 valori.
Da provare da Daniele sull'iPhone.

### Codice dall'email su iPhone, 4.1.7 (sì di Daniele del 30/12/2026, 20:13)
Causa trovata con Daniele: il gioco selezionava da solo la casella del codice; su iPhone così la tastiera non si apre e il codice proposto
(che compare sopra la tastiera, anche da Gmail con iOS 26 e notifiche attive) non si vede. Toccando la casella funziona (provato da Daniele).
Ora sul telefono (`pointer: coarse`) niente focus automatico. Solo sito, tornare indietro: `git revert`.
**Esito del 30/12:** prove locali `guide-locale` 31/0, `accesso-locale` 23/0. Database e funzioni invariati.

### Ogni pagina in una schermata, 4.1.8 (sì di Daniele del 30/12/2026, 21:03)
Richiesta di Daniele del 30/12 (iPhone 12). Solo sito: `index.html`, `assets/lingua-en.js`, `wiki.html`, `inizia.html`. Nessuna migrazione, nessuna
funzione. `20261222000004_via_eta_comune.sql` resta fuori. Tornare indietro: `git revert` dei commit della 4.1.8.
**Prove sul Mac (caratteri Apple, funzioni locali):** `una-schermata` 37/0 (nuova), `club-richieste` 22/0 (prova aggiornata: account «di prima»), `e2e-locale` 48/0,
`missioni-locale` 16/0, `percorso-locale` 40/0, `premi-veri` 57/0, `premi-schermate` 31/0, `tornei-schermate` 15/0, `negozio-locale` 8/0, `lampo-locale` 13/0,
`torneo-locale` 8/0, `rivincita-bot-locale` 20/0, `reazioni-locale` 13/0, `veto-locale` 9/0, `cronaca-locale` 14/0, `tutorial-locale` 40/0, `barra-sezioni` 44/0.
Nel cloud anche `accesso-locale` 23/0, `guide-locale` 31/0, `ospiti` 22/0, `tornei-aperti` 37/0. Dopo le prove sul Mac è stata accorciata solo l'etichetta
della regola della settimana («REGOLA · fino a dom»), riprovata nel cloud.

### Trottole vere, arrivo e iscrizione, 4.2 (sì di Daniele dell'1/1/2027, 18:20, a prove tutte verdi)
Solo sito: `index.html`, `assets/lingua-en.js`, `wiki.html`. Nessuna migrazione, nessuna funzione (motore invariato, `estrai_motore.py --check` allineato).
`20261222000004_via_eta_comune.sql` resta fuori. Tornare indietro: `git revert` dei commit dopo e7af976.
**Prove sul Mac (versione 4.2):** tutte verdi tranne una: `e2e` 48/0, `tutorial` 45/0, `gioca` 30/0, `lampo` 33/0, `torneo` 8/0, `tornei-programmati` 56/0, `tornei-aperti` 37/0,
`premi-veri` 57/0, `premi-schermate` 31/0, `percorso` 40/0, `regia` 95/0, `regia-schermate` 75/0, `sicurezza.sql` 103/0, `una-schermata` 37/0, `battle-arena` 30/0 e le altre. L'unica rossa,
`club-richieste`, è un difetto della prova (cerca «Ospite» tra i primi 10 e nel database locale ce ne sono 11): rossa uguale sulla 4.1.8, 22/0 cercando il nome intero.
Giro a mano senza errori JavaScript: ospite, iscrizione, partita lampo, duello, torneo (turno 1), club, combo, negozio, Profilo, Assistenza, inglese. Non provato: iPhone vero, notifiche ed email vere.
**Da correggere dopo (già presenti nella 4.1.8):** nei tornei la scritta di fine partita può dare il punteggio al contrario («Hai vinto tu! 1 – 4»); `gioca` cerca `matches.updated_at`, che non esiste,
per scegliere chi far sfidare dai bot; in inglese restano «matches giocate» e «Missing … XP».

### Tre correzioni, 4.2.1 (sì di Daniele dell'1/1/2027, 18:47)
Punteggio di fine partita nei tornei, sfide dei bot a chi gioca solo tornei, frasi inglesi con i numeri. Nessuna migrazione; `20261222000004_via_eta_comune.sql` resta fuori.
Ordine: 1) funzione `gioca` dal Mac (`supabase functions deploy gioca`, dal commit che si pubblica); 2) sito. L'ordine non è critico: sono indipendenti.
Tornare indietro: ripubblicare `gioca` da f3687fe e `git revert` dei commit dopo f3687fe.
**Prove sul Mac (02481a8):** `gioca` 30/0, `lampo` 33/0, `bot` 25/0 (con la prova corretta), `rivincita-bot` 20/0, `veto` 20/0, `veto-locale` 11/0, `torneo-locale` 8/0, `tornei-programmati` 56/0, `inglese-locale` 10/0, `club-richieste` 22/0.
**Esito dell'1/1/2027:** sito online (ae55a16) e `gioca` versione 13 alle 18:49 (era la 12, copia in `~/SupremeBlader-backup/2027-01-01_pre-4.2.1_gioca`). `verify_jwt` invariato, rifiuti come prima (401/401/403),
sveglie delle 18:50 e 18:55 senza errori: sparito «matches.updated_at does not exist».

### Turni da 15 minuti per i tornei (1/1/2027, versione 4.3, sì di Daniele dell'1/1/2027, 18:56)
Motivo: il Torneo di Natale (turni da 24 ore) ha avuto 7 iscritti e nessuna partita giocata; serve un torneo che si chiuda in una sera.
Ordine: 1) migrazione `20270101190000_turni_brevi.sql` (solo aggiunte; prima spostare fuori `20261222000004_via_eta_comune.sql`, poi `--dry-run`);
2) funzioni `torneo` e `regia`; 3) sito (`index.html`, `assets/regia.js`, `assets/lingua-en.js`, `wiki.html`). `gioca` e motore invariati. Tornare indietro: `git revert` e ripubblicare le due funzioni; la colonna può restare.
Per il Torneo di Lancio crearlo dalla Regia con «Invita subito tutti»: chi si registra dopo riceve l'invito e trova Tornei già aperto
(altrimenti la sezione si apre dopo 2 partite online).
**Prove nel cloud (Supabase locale, funzioni comprese):** `turni-brevi` 18/0 (nuova), `tornei-programmati` 56/0, `tornei-schermate` 15/0, `torneo-locale` 8/0,
`tornei-aperti` 37/0, `regia` 96/0, `regia-schermate` 75/0, `sicurezza.sql` 103/0. Non provato: notifiche vere, iPhone vero, una serata con persone vere.
**Esito dell'1/1/2027 (ora italiana):** 19:03 backup `~/SupremeBlader-backup/2027-01-01_pre-4.3_*` (schema, dati, funzioni). 19:05 migrazione `20270101190000_turni_brevi`, dry-run con quella sola
(`20261222000004` sempre non applicata). 19:06 `torneo` versione 6 e `regia` versione 12, senza accesso 401 come prima. 19:16 sito 512a514 su `cantiere` e `main`, online alle 19:17, file identici al commit.
Il primo invio del sito è fallito per un errore nel comando: per circa 10 minuti server nuovo e sito 4.2.1, compatibili. Non provato online: un torneo vero da 15 minuti e le notifiche sui telefoni.
19:23: «Torneo di Lancio» creato da Claude direttamente nel database, su richiesta di Daniele delle 19:21 («Crea tutto tu»), con gli stessi dati che scriverebbe la Regia: codice NVUVCG, 16 posti, 15 minuti, iscrizioni fino al 5/1 20:55, inizio 21:00, 27 inviti (12 a Custodi automatici). Da lì non partono le notifiche sul telefono.

### XP solo dalle battle vinte, 4.3.1 (sì di Daniele dell'1/1/2027, 19:32, a prove sul Mac tutte verdi)
Ramo `claude/project-thread-pzmhym`, con PR su `main`. Corregge le due discrepanze trovate dai test della PR #4: una partita persa senza battle vinte dava 1 XP (ora 0);
le battle vinte in una partita persa non contavano (ora **+1 XP ciascuna**; misura confermata da Daniele l'1/1/2027 alle 18:46). Vittorie, tetto di 10 partite, livelli e stelle invariati.
File: `index.html` e la copia `_shared/motore.js` (`gamesOfPlayer`, `xpDettaglio`), `gioca/index.ts` (legge anche `battles`), Wiki, guida, `LOGICHE.md`, testi inglesi in `assets/lingua-en.js`. Nessuna migrazione.
**Ordine di uscita:** funzioni `gioca` e `regia` (usano il motore), poi subito il sito (`main`): unire la PR pubblica il sito.
Tornare indietro: `git revert` e ripubblicare le due funzioni; nessun dato viene scritto.
**Prima di uscire** unire il `main` più recente nel ramo: `regia` e `index.html` vecchi cancellerebbero le novità pubblicate dopo.
**Effetto su chi ha già giocato** (calcolo in sola lettura sui dati online, 1/1/2027): 6 giocatori su 10 scendono di 2-10 XP (esempio 427 → 417), nessuno cambia livello. Dal 5/1 gli XP ripartono comunque da zero.
**Prove (nel cloud):** `tests/regole-gioco.mjs` della PR #4 12/12 (prima 10/12), `xp-battle` 9/0, `tetto` 6/0, `missioni` 19/0, `tattica` 29/0, `estrai_motore.py --check` allineato.
**Prove sul Mac (8f2d3f0):** 57 su 58 verdi, tra cui `gioca` 30/0, `regia` 96/0, `lampo` 33/0, `missioni-locale` 16/0, `turni-brevi` 18/0, `tornei-programmati` 56/0, `e2e` 48/0, `inglese-locale` 10/0, `sicurezza.sql` 103/0.
Rossa `premi-veri` 55/2, per un difetto già presente nella 4.3 (riprodotto su `main`): vedi sotto. Non provato: telefoni veri, notifiche ed email vere.
**Esito dell'1/1/2027:** `gioca` versione 14 (`verify_jwt` true) e `regia` versione 13 (`--no-verify-jwt`) online alle 20:06, rifiuti 401/401/403, sveglia delle 20:10 senza errori; poi il sito, unendo la PR #5.
Funzioni di prima in `~/SupremeBlader-backup/2027-01-01_pre-4.3.1_funzioni`.
**Da correggere dopo (già presente nella 4.3):** a volte la Home si disegna prima che arrivino le tappe del Percorso del Custode e non si aggiorna: mostra 2-4 stelle in meno. XP e stelle salvate dal server sono giuste.

### Stelle in Home, 4.3.2 (sì di Daniele dell'1/1/2027, 20:42)
Le tappe del Percorso del Custode arrivano dal server dopo che Home e Profilo sono già disegnati, e il totale delle stelle non si aggiornava. Ora `pcDisegna` chiama `pcStelleMostra`, che ridisegna il totale in Home, Profilo e Cielo.
Stessa causa per il lucchetto che restava su Tornei e Club a percorso finito: ora `pcDisegna` chiama anche `sbloccoAggiorna`.
Solo sito (`index.html`, `wiki.html`): nessuna migrazione, nessuna funzione, motore invariato. Online unendo la PR #6. Tornare indietro: `git revert`.
**Prove nel cloud (Supabase finto):** `stelle-home-locale` 9/0 (nuova; sulla 4.3.1 dà 6/3), `accesso-locale` 23/0, `splash-locale` 24/0, motore allineato.
**Prove sul Mac (a6a1a22):** `premi-veri` 57/0, `percorso-locale` 40/0, `stelle-home-locale` 9/0, `e2e` 48/0, `una-schermata` 37/0, `barra-sezioni` 44/0, `tornei-schermate` 15/0, `tornei-aperti` 37/0, `club-settimana-locale` 8/0, `notifiche-locale` 16/0.
`percorso-locale` e `tornei-aperti` vanno lanciate separate: un torneo aperto a tutti toglie il lucchetto ai nuovi. Non provato: telefoni veri.

### Pulsante della partita in alto nella sala del torneo, 4.3.3 (sì di Daniele dell'1/1/2027, 21:54)
«Gioca contro…» stava in fondo alla sala: con 16 iscritti a 2673 punti dall'alto, oltre tre schermate. Ora è a 155 punti, sotto nome e fase. Grigio se la partita è finita o si riposa.
Solo sito (`index.html`, `wiki.html`): nessuna migrazione, nessuna funzione, motore invariato. Online unendo la PR #8. Tornare indietro: `git revert`.
**Prove nel cloud (Supabase finto):** `sala-pulsante-locale` 17/0 (nuova; sulla 4.3.2 dà 12/5), `stelle-home-locale` 9/0, `battle-arena-locale` 30/0, `splash-locale` 24/0, `accesso-locale` 23/0, `regole-gioco` 12/12, motore allineato.
**Prove sul Mac (eff8d3f):** `sala-pulsante-locale` 17/0, `torneo-locale` 8/0, `turni-brevi` 18/0, `tornei-schermate` 15/0, `tornei-aperti` 37/0, `veto-locale` 11/0, `notifiche-locale` 16/0, `una-schermata` 37/0, `barra-sezioni` 44/0, `inglese-locale` 10/0, `e2e` 48/0. Non provato: telefoni veri.

### 5.0: nuova grafica, popoli e capitana (ramo `claude/project-thread-c9emer`, sì di Daniele del 2/1/2027, 12:32: «Vai pubblica»)
**ONLINE dal 2/1/2027, 12:36** (`96df5f9`). Backup `2027-01-02_pre-5.0_schema.sql` e `_dati.sql`; migrazione `20270102100000_lega_mese`; funzioni `gioca` v15, `regia` v14, `torneo` v7; `main` e `cantiere` in avanzamento semplice.
Controllato dal vivo: versione 5.0, file identici al commit, `lega_cambi` chiusa a chi non ha accesso. Non provata una partita vera online (niente dati finti): la fa Daniele.
Le prove nel cloud erano tutte verdi; il controllo «1 telefono online» di `sicurezza.sql` è rosso solo su un database già usato dalle altre prove.
Richieste di Daniele del 2/1/2027: 9:17 far contare la Lega; 9:23 «Almeno una, la capitana»; 9:54 sì al cambio di Lega una volta al mese, e «ora verifico (…) lo caricherei subito». Il via alla pubblicazione lo dà dopo la verifica sul cantiere.
Il ramo contiene tutta la grafica «Cielo acceso» (`fdbccf7`): escono insieme. Con loro anche le richieste del 2/1: stelle a tutto schermo e fine sfida in una schermata, musica che si spegne, passaggi fra le sezioni, pezzi delle combo a tutto schermo, guide dentro il gioco.
**Prima di uscire:** controllare che `CIELO.popoloDal` (ora `2027-01-05`) sia **dopo il giorno di uscita**, e la stessa data nella Wiki; poi `estrai_motore.py`. Con un giorno già passato cambierebbero stelle già prese.
Mettere la data vera nelle Novità della Wiki. `20261222000004_via_eta_comune.sql` resta fuori.
**Ordine:** 1) backup; 2) migrazione `20270102100000_lega_mese.sql` (solo aggiunte, `--dry-run` prima); 3) funzioni `gioca`, `regia` (`--no-verify-jwt`) e `torneo`; 4) subito il sito.
Sui telefoni con la pagina vecchia aperta, chi ha una Lega e nessuna capitana vede il messaggio del server.
**Effetto su chi gioca già** (sola lettura dei dati online, 2/1/2027, ore 10): 8 giocatori veri hanno una Lega e **tutti hanno già la capitana**; l'unico iscritto al Torneo di Lancio pure. Nessuno resta bloccato.
Partite e tornei iniziati finiscono comunque con le combo di prima.
Tornare indietro: `git revert`, ripubblicare le tre funzioni, `supabase/rollback/annulla_lega_mese.sql`. Dopo `popoloDal` il ritorno cambierebbe le stelle prese con la missione del popolo: i premi già sbloccati restano.
