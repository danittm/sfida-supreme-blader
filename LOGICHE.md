# Logiche del gioco (documento interno)

Tutte le regole, i numeri e le «sfide» di Astrospin Universe in un posto solo, per tenerle coerenti.
Per i giocatori le stesse regole sono spiegate in `wiki.html` e `inizia.html`; le idee non ancora fatte stanno in `IDEE.md`.

**Regola di lavoro:** chi cambia una logica aggiorna nello stesso lavoro questo file, la Wiki, la guida veloce
e le prove. Se due posti dicono cose diverse, vale il codice e si corregge il resto.
Ultimo aggiornamento: 1/1/2027 (versione 4.3.1).

## 1. Principi

- I giocatori possono essere bambini: niente vantaggi comprati, niente bonus di forza legati all'anzianità.
  I pezzi speciali sono **diversi, non più forti**.
- Una partita vale circa **60% combo e 40% lancio**, più una quota di fortuna nascosta.
- Contano per XP, Punti e classifiche **solo le partite online** (duelli e tornei), non computer o stesso telefono.
- Tutti i giorni si contano sull'**ora italiana**.

## 2. La partita

| Cosa | Regola |
|---|---|
| Deck | 3 combo = Lama + Orbita + Punta; nessun pezzo ripetuto tra le 3. Skin = stessa Lama |
| Tipi | Attacco batte Stamina, Stamina batte Difesa, Difesa batte Attacco |
| Lega (Ardax Attacco, Petrax Difesa, Eonax Stamina) | a fine calcolo: +4% stesso tipo, +2% tipo che la Lega batte, −3% tipo che batte la Lega |
| Capitana (ramo di prova) | chi ha una Lega deve avere **almeno 1 trottola su 3** del tipo della sua Lega; le altre due sono libere. Senza Lega nessun obbligo. Vedi sotto |
| Ordine | segreto, 3 combo a giro; **Reshuffle** ogni 3 battle se nessuno ha vinto |
| Lancio | zona verde 78–92%, ottimo verso 85%, oltre 94% sbanda |
| Tattica | dritto/rovescio × sinistra/piatto/destra: effetto massimo ±5% |
| Colpi finali | Ultimo giro 1, Fuori orbita 2, Esplosione 2, Big Bang 3 (solo Lame d'Attacco, lancio dritto) |
| Fine partita | primo a **4 punti**; finali dei tornei a **7** |

Codice: `index.html` (calcolo battle) e funzione `gioca` sul server, che decide il risultato delle partite online.

### 2 bis. Settimane a regola speciale (nel cantiere dal 19/12, sì di Daniele; non online)

- A turno una settimana **normale** e una **speciale**, da lunedì 00:00 a domenica 23:59 (ora italiana). Il giro parte
  dalla settimana del lancio (4 gennaio 2027 = normale): 11/1 Arena stretta, 25/1 Notte lunga, 8/2 Muro, 22/2 di nuovo Arena…
  Lo decide il database (`regola_settimana`); `regole_calendario` permette di fissare a mano una settimana.

| Regola | Tipo avvantaggiato | Effetto (`REGOLE` nel motore) |
|---|---|---|
| ☄️ Arena stretta (`arena`) | Attacco **+3%** | Ultimo giro solo sotto 7 di scarto (normale 10): più Fuori orbita |
| 🌙 Notte lunga (`notte`) | Resistenza **+3%** | Ultimo giro sotto 14 di scarto: più Ultimo giro |
| 🪨 Muro (`muro`) | Difesa **+1%** | Esplosione solo con 16 di differenza (normale 12); Big Bang con lancio da 90 (normale 80) |

- Il vantaggio si somma alla Lega, come la tattica. La settimana normale è identica a prima (prova in `tattica.mjs`).
- Equilibrio provato su combo, lanci e tattiche a caso (200.000 battle per regola): ogni tipo vince tra il 43% e il 58%
  delle battle (normale: Difesa 57%, Resistenza 49%, Attacco 46%). Gli scontri diretti tra tipi restano sbilanciati come
  sempre (il tipo che batte l'altro vince circa 4 volte su 5): è la regola dei tipi, non cambia.
- **Ogni partita si ricorda la sua regola** (`duels.regola`, `matches.regola`, come `valori_v` per i valori dei pezzi):
  la mette il database alla nascita e non cambia più. Un torneo usa la regola della sua prima partita. Il risultato di ogni
  battle salva `regola` e `reg_mod_a/b`.
- Contro il computer e sullo stesso telefono vale la regola della settimana in corso.
- **Regia**: interruttore «Settimane a regola speciale». Spento, le partite nuove sono normali; quelle iniziate tengono la loro.
- Prove: `supabase/tests/regole.mjs` (database e `gioca`), `regole-locale.mjs` (sito), `tattica.mjs` (equilibrio).

### La capitana (ramo di prova, scelta di Daniele del 2/1/2027)

Motivo: un Ardax poteva giocare con tre trottole Eonax, e scegliere un popolo non cambiava niente.

- Regola nel motore: `capitanaManca(deck)` dà il tipo che manca, o niente. È **fuori da `validateDeck`** apposta: partite e tornei già iniziati con combo vecchie devono poter finire.
- Dove vale: prima di ogni partita nel sito (`deckGate`, editor con `obbligo`), e sul server in `lampo_entra` e `rivincita` (`conCapitana` in `gioca`). I Custodi automatici hanno sempre la capitana.
- **Limite noto:** sfide dirette e tornei sono controllati dal sito, non dal server. Chi aggira il sito gioca con le combo libere di prima, senza altri vantaggi.
- Nell'editor delle combo si può salvare anche senza (si sta ancora costruendo); «Mettila per me» la mette cambiando meno pezzi possibile.
- Equilibrio (2.500 partite simulate per coppia): chi ha il tipo favorito vince il 49–56% con 1 su 3, il 60–71% con 2 su 3, il 95–98% con 3 su 3. Per questo è 1.
- **Cambio di Lega: una volta al mese** (sì di Daniele del 2/1/2027, 9:54), mese di calendario, ora italiana; stelle e premi restano. La prima scelta non conta come cambio, così chi sbaglia può correggere subito.
  Uscire si può sempre, ma entrare in un popolo diverso conta. Lo decide il database (trigger `lega_mese` su `profiles.deck`, tabella `lega_cambi` leggibile solo dal proprietario); il sito lo dice prima (`legaAttesa`).
  Chi ha già una Lega la tiene e ha il primo cambio libero.
- Prove: `capitana.mjs` (motore), `capitana-locale.mjs` (sito).

## 3. XP e Livello

| Voce | Punti |
|---|---|
| Partita persa | **+1 per ogni battle vinta** (1-4 con una battle vinta = 1 XP; nessuna battle vinta = **0 XP**), solo nelle prime **10 partite del giorno** |
| Partita vinta | +1 fisso, più vittoria e scarto qui sotto (invariata) |
| Vittoria | +10 (dal 19/12/2026 solo nelle prime **10 partite del giorno**, vedi sotto) |
| Scarto (vittoria netta) | a 4 punti: (4 − punti avversario) × 3 → massimo +12 col 4-0; a 7 punti: (7 − punti avversario) × 2 |
| Vittoria a tavolino | conta in classifica, **0 XP** |

**Tetto del giorno** (scelta di Daniele del 19/12: «si può giocare sempre, ma dopo un tot non si guadagna più»): dalla
11ª partita del giorno in poi niente XP (né battle vinte, né vittoria, né scarto); le stelle hanno già il loro tetto
(6 al giorno, 3 partite con la stessa persona). Vale dalle partite del 19/12/2026 (`XP_TETTO_DAL` in `xpDettaglio`):
quelle di prima non cambiano. A fine partita, oltre il tetto, il sito lo dice. Prova: `supabase/tests/tetto.mjs`.

**Gli XP nascono solo dalle battle vinte** (decisione di Daniele dell'1/1/2027): prima ogni partita dava +1 anche senza battle
vinte, e le battle vinte in una partita persa non contavano. Si contano le battle (`battles[].winner`), non i punti: un Xtreme da 3
punti è una battle. Una partita persa 0-4 occupa comunque uno dei 10 posti del giorno e dà la sua stella. Gli XP si ricalcolano dalle
partite salvate, quindi la regola vale anche per quelle già giocate. Prova: `supabase/tests/xp-battle.mjs`.

- Livello: soglia del Livello L = `50 × (L − 1)^1,6` XP (L2 50, L3 152, L4 290, L5 459, L10 1.680, L20 5.570). Massimo 200.
- La Regia può correggere gli XP di un giocatore (`xp_correzioni`).
- Barra del Livello: tratto verde = mesi passati, tratto ambra = mese in corso.
- Codice: `xpDettaglio`, `xpThreshold`, `xpBlockHtml` in `index.html`.

## 4. Riaccendi il cielo (Stelle) e Premi

**Online dalla 4.0 (18/12); le Stelle contano dal 5/1/2027.** Struttura di Leila e Daniele:
due numeri soli. XP e Livello = forza del Custode (sezione 3, invariati). **Stelle** = quanto hai riacceso il cielo: sbloccano i premi.
Prendono il posto dei Punti del mese. Per tornare indietro: `supabase/rollback/annulla_cielo.sql` + sito e funzioni di `cantiere`.

| Cosa | Regola |
|---|---|
| Stelle per partita | 1 per aver giocato + 1 se vinci (stesse partite degli XP: online, finite, non a tavolino, dalla data di inizio) |
| Stessa persona | contano solo le prime **3 partite del giorno** con lo stesso avversario (anti-accordi tra due account) |
| Tetto | al massimo **6 stelle al giorno** dalle partite |
| Fiamma 🔥 | giorni di fila con almeno una partita online; la prima partita del giorno dà +1 dal 2° giorno, +2 dal 4°, +3 dal 7° (fuori dal tetto) |
| Missioni del giorno 🎯 (online dalla 4.1) | ogni giorno 3 missioni uguali per tutti, a rotazione su 6 (`CIELO.missioni`): Gioca 2 partite, Vinci 1, Fai almeno 3 punti, Vinci lasciando l'avversario a 1 o meno, Gioca contro 2 Custodi diversi, Vinci 2. **+1 stella** ciascuna, fuori dal tetto (al massimo +3 al giorno). In ogni terna almeno una si fa anche perdendo. Contano solo le partite che danno stelle (non oltre la terza con la stessa persona) |
| Giorno di grazia | un giorno saltato non spegne la Fiamma, al massimo una volta ogni 7 giorni |
| Computer / stesso telefono | niente Stelle né Fiamma (non arrivano al server) |
| Capitoli, ora «tappe» (ramo di prova) | 3: 0–50, 50–105, 105–160. Uguali per tutti, ma il nome segue la Lega: Ardax La Scintilla, Il Braciere, Il Primo Sole; Petrax La Prima Pietra, Le Mura, Il Baluardo; Eonax Il Primo Giro, L'Orbita, Il Grande Orologio; senza Lega nomi neutri (`LEGA_POPOLO.tappe`, `capNome`). Online fino all'uscita: 1 Ardax, 2 Petrax, 3 Eonax (`CIELO` in `index.html`; prima 0–40–80–120, alzati il 19/12 per le missioni), poi capitoli stagionali in arrivo |
| Premi sulla mappa | `premi.stelle` = stelle totali: Supernova Natale 15, Vortice 45, Titano Galassia 70, Orbita 7-70 100, Eclissi (Nettuno) 160 (migrazione `20261227000000_soglie_cielo`; prima 35/55/75/120). **Scelta di Daniele del 19/12**: con le missioni il massimo passa da 9 a 12 stelle al giorno e un giocatore da 2 partite al giorno da ~5,6 a ~7,8; le soglie alzate rimettono la mappa a circa 3 settimane |
| Obiettivo comune | `cielo_comune()` = somma delle stelle di tutti (bot esclusi); a **10.000** il Torneo della Prima Luce (lo crea la Regia) |

- **Missione del popolo** (ramo di prova, scelta proposta da Claude): dal giorno `CIELO.popoloDal` la terza missione del giorno è quella della propria Lega, sempre +1 stella
  e sempre con una trottola del proprio tipo. Ardax: vinci la prima battle. Petrax: perdi una battle e vinci subito la successiva. Eonax: vinci una battle dalla terza in poi.
  Simulate: riescono circa nel 27%, 27% e 22% delle partite. Si legge dalle battle salvate (`popoloFatta`: `lega_mod` 0,04), quindi vale la Lega di quando si è giocato.
  `popoloDal` dev'essere **dopo il giorno di uscita**: le stelle si ricalcolano da zero e quelle già prese non devono cambiare.
- Missioni: `missioniGiorno`, `missioniStato` (motore, due copie). Si decidono solo dai risultati (le colonne che il server legge già):
  il codice di `gioca` non cambia, ma va **ripubblicata** perché usa il motore. Prova: `node supabase/tests/missioni.mjs`; con partite vere e il sito `supabase/tests/missioni-locale.mjs` (stelle del server = stelle mostrate).
- Codice: `cieloDettaglio`, `cieloStato`, `premiMeritati` (motore, due copie). Il server (`assegnaPremi` in `gioca`) ricalcola da zero
  a ogni fine partita e scrive il riepilogo `cielo` (stelle, capitolo, fiamma; leggibile solo dal proprietario). Anche i bot hanno stelle, ma nessun premio.
- Un premio senza stelle segue la regola vecchia (**Punti del mese**: gli stessi punti degli XP del mese in corso, in un mese qualsiasi dalla sua uscita).
  Quello che si sblocca resta per sempre.
- Stati di un premio: `bozza` (invisibile), `anteprima` (si prova contro il computer), poi sbloccabile.
- **Stagione vera dal 5/1/2027** (`stagione.da`): da quel giorno XP e Punti ripartono da zero per tutti e gli sblocchi sono veri.
  Fino ad allora i testi dicono «Ne mancherebbero…».
- Regalo: chi ha giocato online prima del lancio riceve la skin **Cometa Pioniere** (le partite contro il computer non contano).
- **Distintivo Pioniere** (4.0B.5, chiesto da Daniele il 17/12 per i primi tester): chi ha un premio senza Punti del mese (il regalo
  della beta) **oppure** ha finito almeno una partita online prima di `stagione.da` (non a tavolino; bot esclusi) ha «☄️ Pioniere della beta» sotto il nome in Home e Profilo e un alone dorato sull'immagine ovunque.
  Chi è pioniere lo dice la funzione `pionieri()` (solo gli id; `premi_presi` resta privato). Si vede da subito (migrazione `…24000001_pionieri_subito`).
  Dal 23/12 (migrazione `…28000001_pionieri_benvenuto`) il «regalo della beta» è il premio senza punti, senza stelle, **senza prezzo e
  non di benvenuto**: Prima Scintilla, Nebulosa Aurora e le skin del negozio non fanno pionieri.
- **Titolo di beta tester** (chiesto da Daniele il 22/12 per @gengischad): dalla Regia, scheda del giocatore › «Dai il titolo di beta
  tester» (azione `beta_tester` della funzione `regia`, serve il secondo codice). Dà il regalo della beta (Cometa Pioniere) e quindi
  «☄️ Pioniere della beta»; si toglie con lo stesso pulsante o con «Annulla» nel registro. I bot no.
- Il server decide gli sblocchi (`assegnaPremi` in `gioca`); i bot non ricevono premi.

### 4 bis. Negozio del cielo (scelta di Daniele del 19/12 «vendere con le stelle»; online con la 4.1 del 23/12, acquisti dal 5/1)

- Skin con `premi.prezzo` (stelle). Oggi: Supernova Ghiaccio 25, Titano Ametista 35, Cometa Rubino 50 (immagini virate dalle skin
  di prima). Un premio è o della mappa (stelle), o del mese (punti), o di benvenuto, o del negozio: mai due cose insieme.
- **Saldo** = `cielo.stelle` (calcolate dal server) − somma di `spese_stelle`: funzione `stelle_da_spendere()`. Spendere **non**
  abbassa le stelle della mappa: capitoli e premi restano dove sono.
- Compra solo `negozio_compra(premio)`: serve l'account, la stagione iniziata, il negozio acceso in regia (interruttore `negozio`),
  la skin in vendita, non già presa e stelle sufficienti. Scrive `spese_stelle` e `premi_presi` insieme. Il browser non scrive nulla.
- Nel sito: «Negozio del cielo» sotto la mappa, con saldo, prezzo sul pulsante (spento se non bastano) e conferma prima di spendere.
  Niente offerte a tempo, niente sorprese, niente soldi veri.
- **Pacchetti di stelle a soldi veri**: idea di Daniele per il futuro, NON fatti. Prima servono: consenso e pagamento dell'adulto,
  prezzo in euro chiaro, tetto al mese, consulente (vedi `PROPOSTA-PASS.md`).
- Prove: `supabase/tests/negozio.mjs` (server), `negozio-locale.mjs` (sito), `sicurezza.sql`.

## 5. Duelli online

- Sfida per @nome, nome o dalla lista dei Custodi; l'altro accetta o rifiuta.
- A turni, con notifica «È il tuo turno!»; rivincita con un tocco.
- **Rivincita contro un bot** (dal 23/12): la chiede il sito alla funzione `gioca` (`azione: "rivincita"`) e la partita parte subito,
  già accettata (`in_corso`, combo del bot scelte dal server). Se la partita finita era lampo resta lampo (tempi lampo); altrimenti vale
  il limite di 10 sfide dirette ai bot in 24 ore. Se c'è già un duello in corso tra i due si rientra in quello. Solo chi ha giocato
  e solo a partita finita. Contro una persona resta la sfida da accettare. Prima la rivincita a un bot restava «in attesa» (il bot
  accetta le sfide dirette solo al giro della sveglia). Prova: `rivincita-bot-locale.mjs`.
- Link WhatsApp: vale per **una persona** e dura **7 giorni**.
- Sfida a un giocatore già iscritto: in «Richieste aperte» (ex «Sfide inviate») c'è «Avvisalo su WhatsApp» (messaggio con `?apri=sfide`, `sfidaAvvisoWa`); è solo un avviso, la sfida esiste già.

### 5 bis. Partita lampo (nel cantiere dal 19/12, sì di Daniele; non online)

«⚡ Gioca ora» in Home. È un duello normale (`duels.lampo = true`): primo a **4 punti**, stessi XP, stelle, missioni e premi.

| Cosa | Regola |
|---|---|
| Coda | tabella `coda_lampo`, una riga a testa; la scrive solo `gioca` (`lampo_entra`, `lampo_stato` ogni 2 s, `lampo_esci`). Chi non si fa vivo da **10 s** non viene accoppiato |
| Accoppiamento | `lampo_accoppia()` nel database, atomico: chi chiama con chi aspetta da più tempo. Aspettava prima = sfidante |
| Nessuno libero | dopo **15 s** (30 fino al 22/12) gioca un bot, **senza limite al giorno** (dal 19/12, scelta di Daniele: si gioca sempre; oltre il tetto del giorno niente stelle né XP), mai con un bot con cui ha già un duello aperto. Solo se tutti i 12 sono già in partita con lui: «Nessuno libero ora» |
| Tempo | **30 s** per l'ordine, **20 s** per ogni lancio, **+30 s** dopo ogni battle per guardarla (dal 19/12: la telecronaca rallenta l'azione, prima 12 s) (`scade_il`, ora del server) |
| Tempo scaduto | il server gioca per chi manca: ordine a caso, lancio al centro (posizione 50, piatto, dritto). `saltate_a/b` conta le mosse saltate di fila, si azzera quando si gioca |
| Abbandono | **2 mosse saltate di fila**: persa **a tavolino** (`a_tavolino`: niente XP né stelle per nessuno). Se le saltano tutti e due, perde chi ha meno punti (pari: lo sfidante) |
| Chi fa scattare il tempo | il sito chiama `risolvi` quando il tempo finisce; se nessuno ha il gioco aperto ci pensa la sveglia dei 5 minuti |
| Notifiche | nessuna: si gioca in diretta |

Codice: `lampoEntra`, `lampoStato`, `lampoTempo`, `lampoAvanza` in `supabase/functions/gioca/index.ts`; nel sito `lampoEntra` e `lampoTempoDisegna`.
Prove: `supabase/tests/lampo.mjs` (server) e `lampo-locale.mjs` (sito).

### 5 ter. Reazioni in partita (nel cantiere dal 19/12, sì di Daniele; non online)

- Solo **6 faccine fisse**: `applauso` 👏, `wow` 😮, `fuoco` 🔥, `stretta` 🤝, `fiu` 😅, `festa` 🎉. Niente testo libero (giocatori anche bambini).
- Le manda solo `gioca` (azione `reazione`): chi partecipa al duello, mentre è in corso o nei **5 minuti** dopo la fine; **una ogni 3 s** e **20 a partita** a testa. Il database accetta solo le 6 (vincolo sulla colonna).
- Tabella `reazioni`: la leggono solo i due giocatori (RLS); arriva in diretta all'avversario. Solo nei duelli (non nei tornei).
- **Profilo › In partita › Reazioni in partita**: spente, non le vedi e non ne mandi. È una scelta del dispositivo (`localStorage ssb_reazioni`).
- Prove: `supabase/tests/reazioni.mjs` (server) e `reazioni-locale.mjs` (sito).

### 5 quater. Abitudini dell'avversario (nel cantiere dal 19/12, sì di Daniele; non online)

- Funzione del database `abitudini(p_chi)`: totali delle **ultime 20 partite finite** con almeno una battle (duelli e tornei),
  mai le partite una per una, mai partite in corso o ordini. Con meno di **5** partite dà solo `{"partite": n}`.
- Restituisce: combo della prima battle di ogni partita (il sito ne calcola il tipo con il motore: «Apre con Attacco 6 volte su 10»),
  combo più usata, tattica più usata (inclinazione e direzione), precisione media e lanci perfetti, finale più frequente nelle battle vinte.
- Gira con i diritti di chi chiede (le battle delle partite finite sono già leggibili); solo per chi è entrato.
- Nel sito: scheda «Abitudini di …» sopra il **primo** ordine (non al Reshuffle), nei duelli e nei tornei; aperta la prima volta
  per ogni avversario, poi chiusa (`localStorage ssb_abit_visti`).
- Prove: `supabase/tests/abitudini.mjs` (server), `abitudini-locale.mjs` (sito), `sicurezza.sql`.

### 5 quinquies. Prima partita guidata (nel cantiere dal 19/12, sì di Daniele; non online)

- La guida «La prima partita» ha una sola schermata, «Benvenuto in Astrospin!» (▶ Gioca / Ho già un account; con
  l'account «Salta la partita»; dal 30/12), poi una partita **a 4 punti contro il computer** (era a 3 fino all'1/1/2027: cambiata su segnalazione di Daniele, 4.2) prima dell'account. Combo già pronte (le tue salvate, altrimenti a caso), si va dritti all'ordine.
  Dalla 4.2 (1/1/2027): le prime 3 battle hanno l'ordine già deciso dal gioco, così da «▶ Gioca» si arriva subito al lancio; l'ordine si
  sceglie e si spiega al primo Reshuffle, oppure dalla partita dopo.
- Computer in **allenamento** (`CPU_DIFF.allenamento`, non si sceglie): lanci deboli, mai perfetti, tipi e tattica a caso, e i suoi
  punti si fermano a **target − 1**: la partita la chiude sempre il giocatore. Dal 30/12 (4.1.5) non si tagliano più i punti di una
  battle vinta: la battle che gli darebbe la partita non la vince (`battlePrima` la ricalcola prima di mostrarla).
- Vittoria: skin **«Prima Scintilla»** (premio `x-prima-scintilla`, Lama Meteora, `premi.benvenuto = true`). Da ospite resta sul
  telefono (`localStorage ssb_prima_partita = "vinta"`, scheda in Home); con l'account la dà `premio_benvenuto()`, una volta per
  account (`"presa"`). Il server non può verificare una partita giocata sul telefono: è un regalo di benvenuto, chiunque abbia un
  account lo può ricevere una volta. Le partite non lo danno mai (`premiMeritati` salta i premi di benvenuto, anche per i pionieri).
- Senza account, a fine partita c'è solo il riquadro del premio («Tieni il premio») con «Rigioca subito» sotto: nessun fumetto. La guida
  aspetta in silenzio (passo `account`, nascosto) e, entrati con l'account, riprende da profilo, Lega e combo.
- Dalla 4.2 (1/1/2027): appena iscritto, le 3 combo usate da ospite si salvano nell'account e «Sei dentro!» porta subito in partita lampo. Profilo,
  Lega e combo non si chiedono più in fila: restano nel Percorso in Home. Chi arriva da una sfida o da un torneo va dritto lì.
- Chi ha già giocato la prima partita non riceve più la proposta automatica della guida. «Rigioca» è una partita a 4.
- Registrazione: solo nome ed email; il @nome nasce provvisorio dal nome e si sceglie dal Profilo.
- Prove: `supabase/tests/prima-partita.mjs` (server), `tutorial-locale.mjs` (sito), `sicurezza.sql`.

### 5 sexies. Percorso del Custode, sblocchi e «prima di andare via» (dal 23/12, via libera di Daniele del 22/12; logiche decise da Claude)

- **Percorso** (tabella `percorso`, una riga per account; scrive solo `percorso_segna(tappa, esito)`): 6 tappe con le loro stelle
  (`CIELO.percorso`): combo 2, lanci 1, panoramica 1, home 2, notifiche 2, partita 2 = **10 ⭐**, una volta per account.
  **Stelle e non XP**: gli XP misurano la forza e vengono solo dalle partite vere. Le stelle delle tappe si sommano a quelle delle
  partite in `cieloStato(…, extra)` / `premiMeritati(…, extra)` (`percorsoStelle`), nel server (`assegnaPremi`) e nel sito
  (`pcStelle()`); valgono solo dopo `stagione.da`, come le altre. Non contano per il tetto di 6 stelle al giorno delle partite.
- Il server controlla le tappe che può vedere: **combo** (3 combo complete nel profilo) e **partita** (un duello finito, non a
  tavolino). Home, notifiche, panoramica e lanci li segna il telefono: valgono poche stelle. Si saltano solo **home** e **notifiche**
  (computer, telefono senza notifiche); saltata = niente stelle ma conta per finire. Una tappa fatta non torna saltata.
- Finito (tutte e 6) → skin **Nebulosa Aurora** (`x-nebulosa-aurora`, Lama Nebulosa, `benvenuto = true`, esclusa da
  `premio_benvenuto()`), una volta (`percorso.premio_il`).
- **Sblocchi graduali**: solo per account creati dal **23/12/2026 00:00** ora italiana (`PC_DAL`). Tornei dopo **2** partite online
  finite, Club dopo **3** (`PC_SBLOCCO`); sulle voci della barra un lucchetto e «si sblocca tra N partite». Aperti subito con un invito
  ricevuto (torneo o club) o con il percorso finito. La partita contro il computer resta in Sfide. Nessun account esistente perde niente.
  È un blocco del sito, non del server (non serve: non protegge dati, guida soltanto).
- **Guida dei lanci** (`lanciGuida`): 4 pagine con i numeri di `tatticaModifier`; la tappa vale arrivando all'ultima. Parte da sola al
  primo lancio online non lampo (`ssb_lanci_visto`).
- **Prima di andare via** (`viaMostra`): tornando in Home dopo una partita online finita, o su computer col mouse che esce in alto;
  al massimo **una volta per sessione e una al giorno** (`ssb_via`, `ssb_via_giorno`). Invito su WhatsApp (link di sfida),
  notifiche e Home, con le tappe del percorso segnate quando si fanno.
- **Perché della battle** (`rrPerche`): tipo vincente, combo più forte (scarto ≥ 5), lancio perfetto, tattica.
- **Gioca subito** (ospite): la prima partita guidata dalla Home, senza account. Dopo la prima diventa «▶ Nuova partita»: subito
  contro il computer facile, a 4 punti, combo già pronte (`match.veloce`), come «Rigioca subito» a fine partita. Con l'account
  «Rigioca» passa dalle combo, come prima.
- Prove: `percorso-locale.mjs` (40 casi), `sicurezza.sql`.

### 5 septies. Lingua inglese (in prova dal 23/12)

- `assets/lingua.js` + `assets/lingua-en.js`: in italiano non fanno nulla. Con `ssb_lingua = "en"` (pulsante in fondo a Home e
  Profilo, o `?lang=en` nel link) traducono i testi mentre compaiono (dizionario di ~1.850 frasi, pezzi di frase e poche regole con
  i numeri), anche sul canvas e nelle finestre di conferma. Senza scelta resta l'italiano.
- Restano in italiano: nomi di Lame, Punte e Orbite, testi scritti dai giocatori, wiki, guida veloce, email, notifiche, telecronaca
  generata. Le frasi composte nuove vanno aggiunte al dizionario quando si cambiano i testi.

## 6. Tornei online

- Da **4 a 32** giocatori; parte con almeno 4 iscritti, da solo al completo o alla data scelta.
- Accesso: invito o codice, aperto a tutti, oppure solo membri del club.
- Formato **svizzero**; finali a 7 punti.
- Tempo per turno **15 minuti** (`minuti_turno`, torneo in una sera; sul ramo di prova dall'1/1/2027, non online), 1, 2, 3 giorni (`ore_turno`) o senza limite. Con 15 minuti: avviso a chi è iscritto nel
  quarto d'ora prima del via, promemoria negli ultimi 5 minuti del turno, e si va avanti appena finiscono tutte le partite. Durata massima: 75 minuti fino a 8 iscritti, 105 fino a 16, 135 fino a 32: chi non gioca perde a tavolino (passa chi è avanti nei punti,
  poi chi aveva già mosso, poi chi è meglio in classifica).
- Il giro automatico (pg_cron ogni 5 minuti → `torneo`) fa partire i tornei e chiude i turni scaduti.

### 6 bis. Veto nelle partite a 7 (nel cantiere dal 19/12, sì di Daniele; non online)

- Vale nelle partite di torneo **a 7 punti** (eliminazione, terzo posto, finale) nate dopo la migrazione `veto`: `matches.con_veto`
  lo decide il database alla nascita e non cambia.
- Prima del primo ordine ciascuno manda a `gioca` l'azione `veto` con l'indice (0-2) di una combo **dell'avversario** (le combo
  nei tornei sono già visibili; l'ordine resta segreto). Il veto sta in `segreti_partita.veto`; nella riga c'è solo il segno
  `veti = {"a": true}`. Quando hanno scelto tutti e due, `veti = {"a": i, "b": j}` (scoperti insieme). Non si cambia idea.
- Poi ognuno gioca con le sue **2 combo rimaste** (`deckDopoVeto`): ordine segreto di 2 (`perm` [0,1] o [1,0]) e
  **Reshuffle ogni 2 battle** (`onlineBeyForBattle` usa gruppi grandi quanto il deck).
- Tempo: quello del turno, come sempre. **Cambio rispetto alla proposta**: niente veto a caso a tempo scaduto, perché a turno
  scaduto la partita si chiude comunque a tavolino; nell'ordine di chi ha fatto di più conta anche il veto (lancio, poi ordine,
  poi veto). Nei tornei non ci sono avversari automatici, quindi niente veto dei bot.
- Il browser non scrive `veti` né `con_veto` (`veto_guardia`).
- Prove: `supabase/tests/veto.mjs` (server), `veto-locale.mjs` (sito), `sicurezza.sql`.

## 7. Club

- Limiti: proprietario di al massimo **2 club locali e 2 mondiali**; membro di al massimo **5 club di altri**.
- Si entra su **invito** del proprietario o con **richiesta** da Club › Scopri, accettata dal proprietario.
  Accettando una richiesta si chiudono anche gli inviti in sospeso.
- Classifica del club: vittorie nei duelli online tra membri.

### 7 bis. Obiettivo della settimana e sfide tra club (nel cantiere dal 19/12, sì di Daniele; non online)

| Cosa | Regola |
|---|---|
| Settimana | da lunedì 00:00 a domenica 23:59, ora italiana (`settimana_inizio`) |
| Vittorie | duelli online finiti vinti dai membri attuali (proprietario compreso) nella settimana, anche contro i bot (che sono già limitati a 3 al giorno); **non** quelle a tavolino |
| Obiettivo | **3 vittorie per membro**, minimo 10, massimo 60 (`club_traguardo`) |
| Nastro «Club in orbita» | se il club arriva all'obiettivo, a chi ha dato almeno una vittoria quella settimana. Solo un segno nella pagina del club: niente stelle né XP |
| Sfida tra club | la lancia il **proprietario**, da lunedì a mercoledì, verso un club qualsiasi; il proprietario dell'altro club accetta o rifiuta **entro mercoledì**. Una sola sfida (proposta o accettata) per club alla settimana. Una proposta senza risposta decade |
| Punteggio | vittorie della settimana, **al massimo 5 a testa**. Vince chi ne ha di più a fine domenica |
| Chi vede | solo i membri dei club coinvolti (`club_settimana` restituisce nulla agli altri; `club_sfide` con RLS); solo numeri, mai combo o ordini |
| Chi scrive | nessuno a mano: solo le funzioni `club_sfida_lancia` e `club_sfida_rispondi` (controllano proprietario, giorni, sfida unica, regia «club») |

Prove: `supabase/tests/club-settimana.mjs` (database) e `club-settimana-locale.mjs` (sito). Le sfide si lanciano solo
lunedì-mercoledì: negli altri giorni le prove inseriscono la sfida già accettata e controllano che il lancio sia rifiutato.

## 8. Avversari automatici (bot)

Dodici profili che giocano come Custodi veri, quattro per Lega (Leo, Sofi, Fede, Vale in attacco; Giuly, Marco, Bea, Matti
in difesa; Tommy, Ale, Nina, Gio in resistenza; i sette nuovi dal 19/12, migrazione `piu_custodi`): **non dichiarati**, contano come
giocatori normali (XP, classifiche, titoli). Tabella `bot`, spegnimento con `update public.bot set attivo=false`.

| Cosa | Regola |
|---|---|
| Accettano una sfida | **subito** (il database li sveglia alla nuova sfida); riserva: giro dei 5 minuti |
| Limite per giocatore | sfide dirette: **10 partite al giorno** con i bot (tutti insieme, prima erano 3), **una alla volta** con lo stesso bot; le altre aspettano, dopo 12 ore rifiutano. Partite lampo: nessun limite |
| Sfidano i giocatori | tra le 9 e le 21, chi ha giocato negli ultimi 7 giorni, **al massimo una volta ogni 2 giorni**; mai gli amministratori |
| Tra loro | tra le 8 e le 23, in media una ogni 3 ore, **una aperta alla volta, al massimo 4 al giorno**, una battle ogni 5 minuti, nessuna notifica |
| Combo | 3 nuove a caso a ogni sfida, senza pezzi ripetuti |
| Lancio | intorno all'85% (± 9), tattica a caso |

Chi gestisce il gioco (tabella `amministratori`) li riconosce: nel gioco vede 🤖 sulla loro immagine; per gli altri la tabella `bot` è vuota.
Codice: `botSveglia` e `botGioca` in `supabase/functions/gioca/index.ts`. Prova: `supabase/tests/bot.mjs`.
Attenzione: finché il repository è pubblico chi legge il codice può scoprirli (repository privato previsto per il lancio).

## 9. In arrivo (decise, non ancora fatte)

**Bonus di costanza** (`IDEE.md` punto 10, dopo il lancio). *Nella prova del Cielo è sostituito dalla Fiamma, che dà Stelle e non XP: da confermare con Daniele.*
- ogni giorno con almeno una partita online **+1 XP**; al 4° giorno di fila **+2**; al 7° **+5**; poi la serie riparte;
- **giorno di grazia**: un giorno saltato a settimana non azzera la serie;
- **contatore in Home** («🔥 3 giorni di fila · domani +2 XP») e **avviso la sera** verso le 19 a chi non ha ancora giocato;
- **non** legato ai titoli. Vale anche per i Punti del mese.

**Titoli del Custode** (`IDEE.md` punto 9, da definire):
- legati a **XP** (titolo massimo) e **vittorie degli ultimi 30 giorni** (per tenerlo); **non** alla Lega;
- se non si gioca si scende di una fascia per volta; vantaggi preferibilmente solo di aspetto;
- va spiegato bene prima di attivarlo.

**Assistenza nel gioco** (`IDEE.md` punto 7, fatta nel cantiere il 17/12 per il lancio): il giocatore con account manda tipo + testo
con `segnala()` (al massimo 5 in 24 ore; versione e dispositivo li allega il gioco). Non può rileggere, cambiare o cancellare: la tabella
`segnalazioni` la legge solo la funzione `regia`. In Regia: avviso in «Oggi» e lista in Avvisi › Segnalazioni; «Risolta» si annulla.
Dopo 365 giorni si cancellano (all'apertura della Regia); eliminando l'account spariscono subito.

### Chi gioca senza account (25/12/2026, richiesta di Daniele)

La Regia («Oggi» › «Senza account», 7 o 30 giorni) mostra quanti dispositivi entrano, giocano e poi non si registrano, e quante partite fanno.

- Il server tiene solo somme per giorno (`uso_ospiti`, scritte da `ospite_segna()`): nessun codice, niente sul dispositivo. Il telefono
  ricorda in `ssb_ospite` se ha già contato visita, prima partita e iscrizione.
- **Entrato** = primo tocco senza account, una volta per dispositivo. **Ha giocato** = ha iniziato una partita (computer o stesso telefono;
  le prove dei premi no). **Registrato** = account nato dopo la prima visita. Chi aveva già un account ed era solo uscito si toglie dal conto.
- Dal 30/12 (4.1.4) anche dove ci si ferma, una volta per dispositivo: **premio** (tocca «Tieni il premio»), **codice** (chiede il codice
  per registrarsi), **tornato** (riapre e tocca il gioco in un altro giorno, ancora senza account).
- Persone contate nel giorno della prima visita, partite nel giorno in cui si giocano. Limiti: 20 partite per invio, 5000 al giorno per voce.
- Sono dispositivi, non persone: Safari e icona sulla Home contano separati, e cancellare i dati del browser fa ripartire il conto.
- Si comincia dal giorno della pubblicazione: di prima non c'è nulla.

## 9 bis. Grado, maestria, rivali, festa (online dalla 4.1)

Solo aspetto, calcolato nel sito dalle partite finite (come gli XP); niente database, niente forza, niente premi.

| Cosa | Regola |
|---|---|
| **Grado di stagione** | vale per il mese in corso (ora italiana), riparte il primo del mese. Vittoria **+3** (**+4** se l'avversario resta a 1 punto o meno), sconfitta **−1**, mai sotto zero. Bronzo 0, Argento 8, Oro 20, Platino 36, Diamante 56, Cosmo 80. `GRADI`, `gradoStagione` |
| **Maestria delle Lame** | battle online vinte con ogni Lama (skin = la loro Lama): Apprendista 3, Esperto 10, Maestro 25, Gran Maestro 50, Leggenda 100. `MAESTRIA`, `maestriaDi` |
| **Rivali** | i 5 avversari più incontrati con vinte e perse (`rivaliHtml`) |
| **Festa** | stelle che cadono dopo una vittoria (non se vince il computer; niente con «riduci movimento») |
| **Condividi il risultato** | immagine 1080×1080 con il proprio nome, punteggio, Livello e grado + link `?apri=sfide`. **Mai il nome dell'avversario** (possono essere bambini) |

**Deciso da Daniele il 19/12: tenerli tutti e due, ben distinti.** Il **Grado di stagione** è l'unica cosa che sale, scende e riparte ogni mese. I **Titoli del Custode** (punto 9, `IDEE.md` 9, non ancora fatti) vengono **solo dal Livello** e restano per sempre: niente vittorie negli ultimi 30 giorni, non si scende.
Non fatti qui (servono database e funzioni, da provare sul Mac): partita lampo in diretta, reazioni in partita, settimane a regola speciale,
veto nelle finali, obiettivo settimanale di club, pass estetico. Elenco in `IDEE.md` punto 11.

## 10. Numeri da tenere d'occhio insieme

Le «sfide» si sommano: quando se ne aggiunge una, controllare che resti in equilibrio con le altre.

| Fonte | Quanto vale |
|---|---|
| Una vittoria netta 4-0 | 1 + 10 + 12 = **23** |
| Una sconfitta | **1** |
| Una settimana di fila (in arrivo) | 7 + 2 + 5 = **14** |
| Un giorno pieno di sole partite | al massimo **10** dal «gioca» |
| Stelle in un giorno (in prova) | al massimo **6** dalle partite + **3** di Fiamma + **3** di missioni (in prova) |
| Partite con i bot | al massimo **3 al giorno** |

Media di oggi (beta): circa **8 punti a partita**.
