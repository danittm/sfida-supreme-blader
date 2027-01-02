# Astrospin Universe: piano delle versioni e roadmap

Confermato da Daniele il 14/12/2026. I tempi li gestisce Claude: se arriva un'idea, si segna in `IDEE.md` e si dice
in quale versione finisce. Non si realizza subito.

## Regola

- **Un solo aggiornamento al mese, il primo martedì.** Dopo il lancio: 2 febbraio, 2 marzo, 6 aprile 2027.
- Fuori da quelle date si pubblicano solo correzioni di errori veri (cose rotte, dati, sicurezza), mai novità.
- Se il tempo non basta si tolgono funzioni, non si sposta la data.
- Prima di ogni uscita Daniele prova la versione nel cantiere e dà il via.

## Verso il lancio

| Quando | Cosa |
|---|---|
| 15 dicembre | Daniele approva tutta la 4.0B e il nome **Astrospin Universe**; compra **astrospin.it** (casella privacy@astrospin.it) |
| 16 dicembre | **Uscita la 4.0B** (anticipata dal 22, su richiesta di Daniele): migrazioni 00–03, funzioni gioca, notify-turn, regia, sito |
| 16 dicembre | 4.0B.1 (Sfide più ordinate). **Da qui blocco fino al lancio del 5 gennaio** (decisione di Daniele): solo idee da affinare e correzioni di comportamenti anomali |
| 16 dicembre | Eccezione chiesta da Daniele: **avversari automatici** (5 bot, vedi `IDEE.md` punto 8) |
| 16 dicembre | 4.0B.2, chiesta da Daniele: Scopri i club con richiesta di accesso, lista dei Custodi da sfidare, correzione del pulsante degli inviti |
| 16 dicembre | 4.0B.3, correzione segnalata da Daniele: «Avvisalo su WhatsApp» tra le Sfide inviate (prima mancava). Solo sito, online alle 17:47 col suo sì |
| 16 dicembre | Richiesta di Daniele: **giocatori online ora** nella pagina «Oggi» della Regia (migrazione `20261223000004_online_ora`, funzione `regia`, pagina Regia; il gioco non cambia). Online alle 22:23 col suo sì |
| 17 dicembre | 4.0B.4, correzione segnalata da Daniele: «login richiesto» salvando l'ordine contro un bot. Accesso rinnovato e mossa ripetuta in automatico; «Esci» chiude solo il dispositivo in uso. Solo sito, online alle 7:20 col suo sì |
| 17 dicembre | Eccezione chiesta da Daniele per i primi tester (GearDrop da Instagram): **distintivo «Pioniere della beta»** per chi ha la skin Cometa Pioniere (migrazione `20261224000000_pionieri`, sito). 4.0B.5, online alle 15:20 col suo sì. Poi, sempre su sua richiesta, visibile da subito a chi ha già finito una partita online (migrazione `20261224000001_pionieri_subito`). La preparazione del trasloco uscirà come 4.0B.6 |
| 17 dicembre | Richiesta di Daniele per la **versione del lancio** (solo cantiere, NON online): «Tocca a te» conta a parte duelli e partite di torneo e si aggiorna da sola in Home; pagina Sfide in una sola pila di schede chiuse (Sfide ricevute, Nuova sfida con tre scelte: giocatore, amico su WhatsApp, link aperto a chiunque; Richieste aperte, Duelli in corso, Duelli finiti). Tornei dentro Sfide: solo anteprima in immagine, da decidere. Da provare da Daniele; esce con il lancio del 5/1 |
| 17 dicembre | Richiesta di Daniele: **versione definitiva del lancio** nel cantiere, «come se fosse il 5 gennaio» (solo cantiere, NON online): Profilo che si apre tutto chiuso, preparazione del trasloco unita (senza indirizzo attivo), **Assistenza** nel gioco e in Regia, numero di versione «4.0», informativa aggiornata. La foto profilo caricata non è mai esistita: Daniele decide di non farla (17/12) |
| 17 dicembre | Richiesta di Daniele: **«Riaccendi il cielo»** (struttura di Leila) in prova nel cantiere su un ramo a parte (`claude/project-thread-q0b6k5`), con ritorno indietro (`supabase/rollback/annulla_cielo.sql`). Stelle al posto dei Punti del mese, capitoli, Fiamma, obiettivo comune. **17/12 21:19 Daniele decide: esce al lancio del 5/1**, unito al cantiere |
| 17 dicembre | Richiesta di Daniele: **revisione grafica di tutto il gioco** (61 schermate) e correzioni: una sola strada per tornare, un solo pulsante nero, scritta sopra il titolo «Sezione · dettaglio», @nome solo in Nuova sfida, via «Aggiorna» da Sfide e Club, schede dei tornei corte, testi (immagine profilo, notifiche doppie, guida del lancio). Ramo `claude/project-thread-dl0mo9`, prima e dopo in `revisione-grafica/` (NON online) |
| 17 dicembre | Richiesta di Daniele: «Come si gioca» più compatta (solo cantiere, NON online): «Guide passo passo» e «Le regole complete» in due riquadri chiusi; la guida di prima si chiama «La prima partita». 18/12, sì di Daniele: guide «Le tue combo» e «Scegliere i pezzi» e riga dei **punti forti** sotto il pezzo scelto nell'editor delle combo (prova `supabase/tests/guide-locale.mjs`). A fine guida si torna all'elenco delle guide, con «✓ Fatta» e «Prossima» |
| 25 dicembre – 4 gennaio | Torneo di Natale come prova vera: solo correzioni |
| 18 dicembre | Decisione di Daniele: la **4.0 esce subito** (non il 5/1), così i tester la conoscono già al lancio. Ordine: manutenzione accesa in Regia, migrazioni `cielo` + `assistenza`, funzioni `gioca` + `regia`, sito su `main`, manutenzione spenta. I link si adattano da soli all'indirizzo (github.io fino al trasloco del 30/12). Le Stelle restano in anteprima fino al 5/1 (`stagione.da` invariata, salvo diversa scelta di Daniele). **Online il 18/12 alle 10:07** |
| 18 dicembre | 4.0.1, correzione segnalata da Daniele: «il tuo accesso è scaduto» salvando l'ordine in un duello online. Se l'accesso non si rinnova (sessione chiusa dal server), il gioco esce da solo su quel dispositivo e prepara l'accesso con l'email già scritta; se si rinnova ma il server dice ancora no, messaggio «non ha riconosciuto, riprova». Solo sito, online col suo sì (prova `supabase/tests/accesso-locale.mjs`) |
| 19 dicembre | Richiesta di Daniele: consigli per un gioco più avvincente e **prova nel cantiere** (ramo `copilot/improve-game-engagement`, NON online): missioni del giorno con stelle, grado di stagione, maestria delle Lame, rivali, festa dopo la vittoria, «Condividi il risultato». Tocca il motore (stelle): se approvato va ripubblicata `gioca`. Il resto dei consigli è in `IDEE.md` punto 11. Da provare e decidere; non prima del 2 febbraio. **19/12 unito nel cantiere** e verificato sul Mac dopo un `db reset`: tutte le prove passano, nuova prova `missioni-locale.mjs` (partite vere con @amico: le stelle scritte dal server sono quelle del sito), foto a 375 px in `foto-missioni/` (chiaro, scuro, riduci movimento). Corretti «Ne manca 1» e la 🔥 che andava a capo da sola. Scelte di Daniele del 19/12: **soglie alzate** (Vortice 45, Titano 70, Orbita 100, Eclissi 160; capitoli 0–50–105–160; migrazione `20261227000000_soglie_cielo`) e **Grado e Titoli distinti** (Titoli solo dal Livello, per sempre). Poi Fase 2 una funzione alla volta, con proposta e sì |
| 19 dicembre | Fase 2, funzione 1, sì di Daniele: **Partita lampo** («⚡ Gioca ora», coda tra chi è online, 30 s per l'ordine e 20 s per lancio, bot dopo 30 s nel limite di 3 al giorno). Solo cantiere, NON online: migrazione `20261227000001_lampo`, funzione `gioca`, sito. Corretto anche un buco: il browser poteva segnare un duello «a tavolino». Poi funzione 2, **Reazioni in partita** (6 faccine fisse, solo chi gioca, una ogni 3 s e 20 a partita, interruttore nel Profilo; migrazione `20261227000002_reazioni`). Poi funzione 3, **Obiettivo di club e sfide tra club** (3 vittorie per membro, nastro «Club in orbita», sfida lunedì-mercoledì con al massimo 5 vittorie a testa, solo per i membri; migrazione `20261227000003_club_settimana`). Poi funzione 4, **Settimane a regola speciale** (a turno normale e speciale: Arena stretta, Notte lunga, Muro; regola salvata in ogni partita; interruttore in regia; migrazione `20261227000004_regole_settimana`, motore rigenerato). Poi funzione 5, **Veto nelle partite a 7** (una combo vietata a testa in segreto, poi 2 combo e Reshuffle ogni 2; migrazione `20261227000005_veto`, motore rigenerato). Poi funzione 6, **Abitudini dell'avversario** (scheda sopra il primo ordine dalle ultime 20 partite finite, da 5 in su; migrazione `20261227000006_abitudini`). Poi funzione 7, **Prima partita guidata** (a 3 punti contro il computer in allenamento prima dell'account, skin «Prima Scintilla» tenuta sul telefono e data dal server una volta per account; migrazione `20261227000007_prima_partita`, motore rigenerato, guida e `tutorial-locale` riscritti). Dalle 11:40 del 19/12 Daniele ha dato il sì in anticipo per il resto. Punto 8, **pass estetico**: solo proposta scritta in `PROPOSTA-PASS.md` (niente codice, da decidere: vendite, prezzi, consenso dell'adulto, consulente). Fase 2 chiusa nel cantiere: tutte le prove ripetute dopo un db reset, ordine di uscita in `supabase/PUBBLICAZIONE.md`, niente pubblicato. Poi, su scelta di Daniele («vendere con le stelle»), **Negozio del cielo**: 3 skin pagate con le stelle guadagnate, la mappa non cala (migrazione `20261227000008_negozio_stelle`, interruttore in regia). Pacchetti di stelle a soldi veri: solo in futuro. Corretta anche la barra in basso a metà schermo su iPhone dopo la tastiera (confermata da Daniele). Poi **Home più compatta** (richiesta di Daniele): «⚡ Gioca ora» grande subito sotto il profilo e sotto «oppure sfida un amico» che apre Sfide › Nuova sfida; regola della settimana più bassa (prova `home-locale.mjs`). Poi **fine partita ridisegnata**: riquadro compatto, statistiche e battle in un pulsante «Statistiche della partita» (schede leggibili; prima l'elenco era schiacciato da uno stile in conflitto), barra delle reazioni sempre in vista scorrendo (prove `partita-stat-locale.mjs`, `reazioni-locale.mjs`). Poi **più Custodi automatici e partite senza limite** (scelta di Daniele): da 5 a 12 avversari automatici (4 per Lega, migrazione `piu_custodi`), partite lampo con loro senza limite al giorno, sfide dirette fino a 10 al giorno; per non premiare troppo chi gioca per ore, **dall'11ª partita del giorno niente XP** (le stelle hanno già il tetto di 6), motore rigenerato (prova `tetto.mjs`). Poi, su richiesta di Daniele, **spiegazioni come bolle** (ogni testo di spiegazione dietro una «i», bolla che si richiude da sola; restano visibili accesso, avvisi e conferme) e **telecronaca leggibile** (frase in primo piano sull'arena, trottole quasi ferme mentre si legge; prove `bolle-locale.mjs`, `cronaca-locale.mjs`). Subito dopo, sempre su sua richiesta: **battle a velocità normale e poi replay al rallentatore** dei momenti chiave con la frase (al massimo 3, circa 12 s a battle), niente riquadro della telecronaca sotto l'arena, **faccine grandi a tutto schermo**, spiegazioni della partita (ordine, lancio, veto, abitudini, orologio) dietro la «i». Poi: schermata del lancio compatta (pulsante senza scorrere, prova `lancio-compatto-locale.mjs`), frasi del replay sotto l'arena, nel replay una ripresa calma che si avvicina piano allo scontro (il sorvolo provato prima distraeva dalla frase; l'arena torna dritta alla fine), e una correzione sul server: le sfide dei bot leggevano al massimo 1000 partite, e con tante partite chi aveva appena giocato con un bot poteva riceverne subito un'altra (ora si legge a pagine), dettaglio della battle a barre sottili. Corretto «Condividi il risultato» che su iPhone non faceva nulla (l'immagine si prepara prima del tocco; senza condivisione del telefono, come su http nel cantiere, apre WhatsApp). Daniele prova tutto nel cantiere nei prossimi giorni |
| 22–23 dicembre | Documento di Daniele (dal ponte di Leila) con via libera alle 20:21 a fare tutto in una notte, logiche decise da Claude: rivincita contro i bot dal server, attesa lampo 15 s, codice email più comodo (Android «Incolla il codice»), Percorso del Custode a 6 tappe (10 ⭐ e skin Nebulosa Aurora), sblocchi graduali per i nuovi (Tornei dopo 2 partite, Club dopo 3), «prima di andare via», guida dei lanci, inglese in prova, titolo di beta tester dalla Regia, «Gioca subito» e «Perché» della battle (GearDrop). **4.1 online** con tutta la Fase 2. 23/12 mattina: prova dal telefono ok, email del codice in due lingue nel pannello Supabase e provata da telefono, titolo a gengischad tolto dalla lista (scelta di Daniele), account di prova del cantiere ricreato. Dominio astrospin.it sempre il 30/12 |
| 23 dicembre | Richiesta di Daniele: **splash all'ingresso e nome grafico** in Home (4.1.1, versione B tra due mockup). Solo sito, online col suo sì delle 6:34 («Voglio anche lo SPLASH subito e andiamo online»), separato dal trasloco del dominio. Alle 6:50 anche icona (scelta la 2) e anteprima dei link con lo stesso nome |
| 25 dicembre | Richiesta di Daniele: in Regia, «Oggi», **chi gioca senza account** (entrati, hanno giocato, poi registrati o no, partite). Solo somme per giorno. Migrazione `20261229000000_ospiti`, funzione `regia`, sito 4.1.3. Online alle 15:59 col suo sì |
| 30 dicembre | Richiesta di Daniele: **convertire in iscritti chi prova** (6 entrati, 3 hanno giocato, 0 iscritti dal 25/12). Sì delle 17:08 e «online» delle 17:09. 4.1.4: una sola schermata prima della partita, fine partita con un solo riquadro, registrazione con nome ed email, premio e «Nuova partita» per chi torna, tre conteggi in più in Regia. Corretti: la guida copriva il campo del nome; il premio spariva riaprendo il gioco. Migrazione `20261230000000_ospiti_passi`, sito. Dopo il lancio: invito a giocare online dopo la seconda vittoria |
| 30 dicembre | 4.1.5, segnalata da Daniele alle 18:14 dalla prova in incognito: nella prima partita guidata il computer vinceva battle ma restava a 2 punti. Ora la battle che gli darebbe la partita non la vince, e i punti tornano sempre. Solo sito. Pronta sul ramo, NON online: aspetta il suo sì |
| 30 dicembre | 4.1.6, segnalata da Daniele: su iPhone deve rifare il codice a ogni rientro. Difetto della 4.0.1: se all'apertura il rinnovo dell'accesso falliva per rete assente o server lento, il gioco lo trattava come accesso chiuso e faceva uscire (più frequente dalla 4.1, che all'avvio chiama il server per il Percorso e i tornei). Ora esce solo se il server rifiuta davvero il rinnovo. Solo sito, prova `accesso-locale.mjs` caso D. Online il 30/12 alle 19:59 col suo sì |
| 30 dicembre | 4.1.7, segnalata da Daniele: iPhone non proponeva il codice dell'email. Email con il codice nell'oggetto (cambiata online da Claude su sua richiesta) e, nel gioco, niente selezione automatica della casella sul telefono (la tastiera non si apriva e il suggerimento non compariva). Daniele ha provato: toccando la casella il codice compare. Solo sito, online il 30/12 col suo sì delle 20:13 |
| 30 dicembre | 4.1.8, richiesta di Daniele del 30/12: ogni pagina in una sola schermata sull'iPhone 12 (accesso, codice, Home, Profilo, Sfide, Tornei, Club, Combo, Il cielo). Regole in GRAFICA.md «Una schermata per pagina». Solo sito, online il 30/12 col suo sì delle 21:03, dopo le prove sul Mac |
| 1 gennaio | Richiesta di Daniele: **rendere il gioco più spettacolare**. Aggiunte tre skill. Primo giro, lancio e battle con le trottole vere (vedi `GRAFICA.md`): solo sito, motore invariato. Secondo giro, su sua richiesta: trottole che entrano volando da fuori dell'arena e, per i nuovi, benvenuto a tutto schermo e prima partita che parte subito dal lancio. Terzo giro: fine partita con la trottola che ha vinto. Quarto giro: iscrizione con la sola email dentro la fine partita, nome già proposto, e appena iscritti subito in partita. Dalla sua prova sul telefono: prima partita a 4 punti, «Tieni il premio» pulsante principale, nomi corti. 18:20: «controllo generale su tutte le funzioni e se passano tutte, pubblicalo». Versione **4.2**, solo sito, pubblicata la sera dell'1/1 dopo le prove: esito nel registro. Alle 18:49, col suo sì, **4.2.1**: punteggio di fine partita nei tornei, sfide dei bot a chi gioca solo tornei (funzione `gioca`), inglese con i numeri |
| 1 gennaio | **Turni da 15 minuti** per un torneo in una sera (a Natale, con turni da 24 ore, 7 iscritti e nessuna partita giocata). Versione 4.3, online l'1/1 alle 19:17 col suo sì. Torneo di Lancio creato (codice NVUVCG), 5/1 ore 21. Passi in `supabase/PUBBLICAZIONE.md` |
| 1 gennaio | Decisione di Daniele: **XP solo dalle battle vinte**. Partita persa: +1 XP per ogni battle vinta, 0 se nessuna; vittorie invariate. Corregge i due test rossi della PR #4. Motore, funzioni `gioca` e `regia`, sito. Versione 4.3.1, sì di Daniele alle 19:32. Esito in `supabase/PUBBLICAZIONE.md` |
| 1 gennaio | 4.3.2, difetto trovato dalle prove della 4.3.1: la Home poteva mostrare meno stelle (mancavano quelle del Percorso del Custode). Corretto anche il lucchetto che restava su Tornei e Club. Solo sito, online l'1/1/2027 col sì di Daniele delle 20:42 |
| 1 gennaio | 4.3.3, trovata nell'audit grafico: nella sala del torneo «Gioca contro…» era in fondo, oltre tre schermate più giù con 16 iscritti. Ora è in alto. Solo sito, online l'1/1/2027 col sì di Daniele delle 21:54 |
| 5 gennaio 2027 | Lancio della 4.0 stabile, XP da zero |
| 2 gennaio | Richiesta di Daniele: **far contare la scelta della Lega**. Sua scelta: almeno una trottola su tre del proprio popolo, la «capitana». Cambio di Lega una volta al mese (suo sì, 9:54). Proposti da Claude: storiella, obiettivo, missione e nomi delle tappe per ogni popolo. Con la nuova grafica è la **5.0**, sul ramo `claude/project-thread-c9emer`. NON online: serve il suo sì. Passi in `PUBBLICAZIONE.md` **5.0 ONLINE alle 12:36** col suo sì, insieme a nuova grafica, musica, passaggi e guide dentro il gioco. |


## Dentro la 4.0B

Costruito tutto nel cantiere il 14/12. **Approvata tutta da Daniele il 15/12**, **uscita il 16/12** (con il nome Astrospin Universe e l'informativa). Resta da fare la migrazione `…04`.

1. Sblocchi veri dei premi, salvati per sempre, con i Punti del mese.
2. Premi nelle partite online (controllo in `gioca`, eccezione per gli amministratori) e nell'editor delle combo.
3. Regalo a chi ha giocato nella beta.
4. XP che ripartono da una data senza cancellare partite: pronto, da accendere il 5 gennaio.
5. «Sfida un amico su WhatsApp», anche per chi non è iscritto (`IDEE.md`, idea 2, fase 1).
6. XP e Punti del mese spiegati: in Home, elenco delle partite con i punti, riepilogo a fine partita (`IDEE.md`).
7. Combo: schede chiuse, pezzi in una riga, miniature da scorrere, premi chiusi in vista, barra a tre colori (`IDEE.md`).
8. Sistema dei nomi, con la proposta automatica in Regia (`NOMI.md`): già nel cantiere.
9. Avvisi che si cancellano, con blocco deciso dalla Regia (`IDEE.md`).
10. Attività in Regia: classifica per partite giocate, più tempo, sezioni e dispositivi come **statistica senza nomi**, con codici casuali che cambiano ogni lunedì (scelta di Daniele del 14/12).
11. Classifica di Lame, Ratchet, Punte e combo più vincenti, ultimi 7 giorni.
12. Fascia d'età e provincia al posto di età esatta e comune.

## Roadmap

Ordine di massima. Le date dopo il lancio sono i primi martedì; cosa entra in ciascuna si decide nel mese prima.

**Adesso – 4 gennaio**
- 16/12: uscita la 4.0B. Poi, dopo qualche giorno senza problemi: migrazione `…04` che cancella età esatta e comune.
- ✅ 16/12: email di accesso con il nome Astrospin Universe (mittente game@astrospin.it via Brevo, modelli tradotti nel pannello Supabase). Resta: Daniele elimina su Brevo il vecchio mittente Gmail «Supreme Blader».
- Controllo dei marchi «Astrospin» nei registri europeo e italiano (EUIPO, UIBM), meglio con un esperto.
- Informativa fatta rileggere a un esperto.
- Torneo di Natale (25/12–4/1): solo correzioni.
- Durante il torneo: preparare il lancio (punti qui sotto).

**Lancio, 5 gennaio 2027**
- XP da zero (`stagione.da`), 4.0 stabile.
- Passaggio a **astrospin.it** (comprato da Daniele il 15/12, casella privacy@astrospin.it): gioco e vetrina; cambiare gli
  indirizzi github.io e tinyurl elencati in `IDEE.md`; il link vecchio deve portare al nuovo.
  **Piano rinforzato in `DOMINIO.md`** (17/12): trasloco la sera del 30/12, annuncio la mattina del 31/12. ✅ Link e notifiche che
  seguono l'indirizzo: online dalla 4.0 (18/12). ✅ 23/12: dominio verificato su GitHub (TXT da non cancellare mai) e Redirect URLs
  astrospin.it aggiunti su Supabase (Daniele). ✅ **Trasloco fatto il 23/12** (4.1.2), in anticipo sul 30/12. Repository privato NON insieme al dominio.
- **Repository GitHub privato**: NON insieme al dominio (vedi `DOMINIO.md`), dopo il lancio. Con l'account gratuito GitHub Pages non pubblica da un repository privato:
  GitHub Pro (a pagamento) oppure un servizio gratuito che pubblica da repository privati, per esempio Cloudflare Pages
  (proposta di Claude). Da scegliere prima del lancio.
- **Strategia per avvisare bene tutti**: campanella, email, vetrina, link vecchio che rimanda al nuovo.
- **Uscita sui social.**
- Vetrina pubblicata (togliere «Bozza» e `noindex`).
- ✅ 17/12 nel cantiere: **Assistenza nel gioco** (scelta di Daniele del 15/12): pulsante «Assistenza» nella guida e nel profilo; riquadro con
  «Problema nel gioco», «Account», «Idea», «Altro» e testo libero; nome, versione e telefono allegati in automatico;
  segnalazioni su Supabase, lette in Regia nella sezione «Segnalazioni» (segna come risolta). Niente Google Moduli.
  Una riga nell'informativa. Assorbe il modulo «Suggerisci un'idea».

**Dopo il lancio**
- **App Android** sul Play Store, se conviene: iscrizione da sviluppatore 25 dollari una volta sola; Google chiede alcuni giorni
  di prova con un gruppo di tester, quindi va preparata in anticipo.
- **iPhone** resta come ora (gioco aggiunto alla Home dal browser) finché non si superano alcune centinaia di giocatori attivi
  e non è chiaro il modello di business.
- 2 febbraio: «Atlante dei mondi», simboli delle Orbite e **«Incolla una sfida ricevuta»** (sì di Daniele del 15/12, da spiegare bene).
- Da mettere nei mesi successivi (`IDEE.md`): **skin a pacchetto** su tutti i pezzi; simboli e personaggi dei popoli Ardax, Petrax, Eonax; club e tornei per provincia;
  classifiche per zona, albo d'oro, torneo della settimana, sfide tra club; risponditore; sigle interne dei pezzi; contenuti a pagamento e modello di business.

## Due versioni, un solo progetto (niente fork)

- **Online** = ramo `main`: quella stabile. Ogni push su `main` pubblica.
- **Cantiere** = ramo `cantiere`: quella nuova, con database e giocatori finti sul Mac. All'uscita si unisce a `main`.
- Una correzione urgente si fa su `main` e poi si riporta nel cantiere.
- Daniele apre il cantiere dall'iPhone con Tailscale (`python3 strumenti/cantiere.py`, con il Mac acceso e
  `supabase start` fatto). Il NAS non serve. Dal cantiere non si possono provare le notifiche sul telefono:
  richiedono un indirizzo https. `supabase db reset --local` cancella anche i dati del cantiere: non farlo nei giorni di prova.
- Per finire una partita vera da soli: `node strumenti/amico.mjs` accende **@amico**, un giocatore finto che accetta le sfide e gioca da solo.
