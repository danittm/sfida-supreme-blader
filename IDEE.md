# Astrospin Universe (ex Sfida Supreme Blader) — Idee annotate e direzione futura

Elenco delle idee ragionate con Daniele e **non ancora implementate**.
Stato al 13/12/2026. Sono solo ragionamenti: **nessuna va implementata senza il via esplicito di Daniele**.
Per sicurezza e pubblicazione valgono `AGENTS.md` e `supabase/PUBBLICAZIONE.md`; per grafica e UX vale `GRAFICA.md`.

## Versione 4.0B: idee da fare tutte insieme

Raccolta aperta il 14/12/2026. Daniele ha chiesto di segnare qui ogni idea nuova e di realizzarle in un'unica
versione, la **4.0B**, invece di pubblicarle una alla volta. Raccolta chiusa mercoledì 16/12 sera: dopo, le idee
vanno nelle versioni mensili successive (`PIANO.md`). Formato: data · idea · note.

- 14/12/2026 · **Far capire XP e Punti del mese** · **Nel cantiere dal 14/12** · segnalata da Daniele provando il cantiere. Oggi i Punti del mese si
  vedono solo dentro «Premi» e non si capisce da quali partite arrivano. Da fare insieme agli sblocchi veri:
  1. in Home **una sola barra, quella del Livello, in due colori** (proposta di Daniele del 14/12): prima la parte
     guadagnata nei mesi passati, nel colore di sempre, poi quella di questo mese in ambra (colore non usato dalle
     Leghe). Al cambio di mese l'ambra prende il colore del resto e i punti nuovi ripartono in ambra. Se nel mese si
     è saliti di livello, la parte piena è tutta ambra. Sotto, una riga con Punti del mese, prossimo premio e quanto
     manca (un tocco apre Premi): la barra misura il livello, non il premio. Stessa barra nel Profilo;
  2. in Premi, «Come li hai guadagnati»: le partite del mese una per una, con i punti di ciascuna e il perché;
  3. a fine partita online, quanto si è guadagnato e quanto manca al prossimo premio;
  4. spiegazione breve: XP = tutta la carriera, Punti del mese = solo questo mese; computer e stesso telefono non valgono.
- 14/12/2026 · **Combo: schede chiuse e modifica sul posto** · **Nel cantiere dal 14/12** · proposta di Daniele, gli piace; seconda prova da guardare nel
  cantiere. Le 3 combo chiuse mostrano solo immagine, nome e natura; un tocco apre una riga sola con Lama, Ratchet e Punta
  (titolo e nome sotto) e i valori. Toccando un pezzo compaiono solo le sue miniature, da scorrere di lato. In fondo alla
  fila i premi ancora chiusi: sbiaditi, con lucchetto e punti che servono. Un pezzo già usato in un'altra
  combo si scambia, invece di lasciarla «Da sistemare». Sotto i pezzi, una **barra divisa in tre colori** (scelta A di
  Daniele) con i tre valori e una frase: «Va decisamente verso l'Attacco», «Va verso la Stamina», «Equilibrata, un po' più
  verso la Difesa». **Confermata il 14/12**.
- 14/12/2026 · **Inviti a tornei già partiti o finiti** · Daniele li vedeva ancora nel cantiere. **Corretto nel cantiere**, esce con la 4.0B.
- 14/12/2026 · **Sistema dei nomi, proposto dalla Regia** · documento di Daniele, ritocchi confermati. **Fatto nel cantiere**:
  regola in `NOMI.md`, migrazione `20261222000000_nomi.sql`, funzioni `regia` e `gioca` da ripubblicare con la 4.0B.
  Da decidere: i simboli dei Ratchet sono ancora alieni e astronavi. «Atlante dei mondi»: aggiornamento del 2 febbraio.

- 14/12/2026 · **Cancellare gli avvisi** · richiesta di Daniele. **Nel cantiere dal 14/12**. Nella campanella «Cancella» e «Cancella tutti».
  Dalla Regia, per ogni avviso: cancellabile subito, dopo 1, 3 o 7 giorni, oppure mai (resta fino alla scadenza dei 14 giorni);
  «Sblocca» lo libera prima. Il blocco lo controlla il database.
- 14/12/2026 · **Attività in Regia** · richiesta di Daniele. **Nel cantiere dal 14/12**. Giocatori → Attività: chi ha finito più partite online
  negli ultimi 7 giorni, poi tempo al giorno, accessi, sezioni e dispositivi di tutti insieme. **Scelta di Daniele del 14/12:** il tempo è una
  statistica, non un dato del singolo. Tabelle `uso_gioco` (somme di
  tutti per giorno) e `uso_accessi` (singoli accessi, 90 giorni) con un **codice casuale per dispositivo**, creato sul telefono, che cambia ogni lunedì
  e all'uscita: mai salvato con l'account, né con l'ora esatta, perché dalle partite si capirebbe chi è. Informativa come link, **senza caselle da accettare**: l'accesso deve restare semplice.
- 14/12/2026 · **Pezzi e combo più vincenti** · richiesta di Daniele. **Nel cantiere dal 14/12**. Home → Classifiche → «Pezzi e combo»: prime 3 combo,
  Lame, Ratchet e Punte per battle vinte negli ultimi 7 giorni, con la percentuale. Le skin contano come la loro Lama.

- 14/12/2026 · **Età e comune: a che cosa servono** · Daniele: il comune per club e tornei su base locale, l'età per capire come sviluppare il gioco.
  **Fatto nel cantiere:** solo **provincia** e **fascia d'età**, facoltative, con i conteggi in Regia. Nessuna funzione usa ancora la provincia;
  i club oggi non si possono cercare (si entra su invito): «club e tornei della mia zona» va progettato.
- 14/12/2026 · **Vetrina del gioco e dominio** · Daniele: pagina pubblica con storia, schermate e accesso al gioco; storia da studiare insieme. Dominio `astrospin.it` da collegare a GitHub Pages.
  **Storia scelta da Daniele il 14/12:** le stelle si accendono giocando (il Grande Silenzio spegne le stelle, gli scontri nell'Arena le riaccendono),
  con le tre Leghe legate dal patto «niente guerre, solo sfide». I Custodi racchiudono nelle trottole l'energia dei corpi celesti (Lama), la direzione delle orbite (Orbita) e il carattere degli elementi (Punta);
  gli scontri nelle Arene spaziali creano l'energia che tiene in vita l'universo. **Bozza in `vetrina.html`**, schermate in `assets/vetrina/`.
- 14/12/2026 · **I popoli delle Leghe** (Ardax, Petrax, Eonax) · fatto nel cantiere. Da valutare dopo il lancio: un simbolo e personaggi propri per ogni popolo.
- 14/12/2026 · **Cambiare i nomi troppo vicini a giochi in commercio** · Daniele: «Blader» va cambiato, «trottole» e «Punta» restano.
  **Confermati da Daniele il 14/12 e fatti nel cantiere:** gioco **Astrospin Universe**, giocatori **Custodi**, Ratchet → **Orbita**, finish Spin → **Ultimo giro**, Over → **Fuori orbita**,
  Burst → **Esplosione**, Xtreme → **Big Bang**. Gli id interni non cambiano. Prima di pubblicare: ricerca nei registri dei marchi (EUIPO, UIBM).
  **15/12: Daniele sceglie Astrospin Universe** al posto del nome con «SB» (troppi battle royale con «Universe»). Ricerca veloce: nessun gioco con questo nome; negli USA una domanda ASTROSPIN (classe 28, giocattoli) del 2025 risulta abbandonata. Registri europei e italiani da controllare.

- 15/12/2026 · **Skin a pacchetto** · idea di Daniele. Una skin può essere un pacchetto che cambia l'aspetto di tutti i pezzi
  (Lama, Orbita e Punta) insieme, non solo della Lama. Solo aspetto: valori e classifiche restano quelli dei pezzi veri.
  **Da valutare**: troppo grande per la 4.0B, candidata a un aggiornamento mensile. Si lega alla visione «motore + skin» (idea 1).
- 15/12/2026 · **Immagine del profilo caricata dal giocatore** · idea di Daniele: oltre alle 9 immagini pronte, caricarne una propria;
  ogni caricamento viene segnalato alla Regia. **Scelta di Daniele del 15/12:** l'immagine si vede **subito** e la Regia la toglie dopo, se serve (tornando a un'immagine pronta).
  Al caricamento l'avviso «niente foto di persone». Va aggiunta all'informativa (dove si salva, per quanto).
  **17/12: Daniele decide di NON farla.** Restano solo le immagini pronte.

- 15/12/2026 · **Lancio spiegato nel tour** · richiesta arrivata a Daniele dai giocatori. **Fatto nel cantiere, esce con la 4.0B**: il tour,
  la guida e la Wiki dicono che il verde è la potenza tra il 78% e il 92% (lancio perfetto, migliore verso l'85%), prima è più debole, dopo sbanda.
- 15/12/2026 · **«Incolla una sfida ricevuta»** · **Sì di Daniele del 15/12, «ma bisogna spiegarla per bene»**. Su iPhone il link di WhatsApp
  si apre in Safari, dove non si è entrati; nella sezione Sfide un pulsante incolla il link copiato e apre la sfida nel gioco della Home.
  Spiegazione: nel tour, nella guida, nella Wiki e nella pagina che si apre in Safari («Hai il gioco sulla Home? Copia il link e usa Incolla
  una sfida ricevuta»). Aggiornamento del **2 febbraio**.

- 15/12/2026 · **Cronologia delle novità** · sì di Daniele. **Fatto nel cantiere, esce con la 4.0B**: capitolo «Novità» nella Wiki dalla 3.7, link accanto alla versione.
- 15/12/2026 · **Icona sulla Home** · Daniele ha proposto un'immagine natalizia; scelta finale: la Lama Titano con il nome dentro l'icona. **Fatto nel cantiere** (`GRAFICA.md`).

Da valutare insieme a queste: condivisione su WhatsApp anche di club e sfide (idea 2) e la parte di gennaio sui
premi (sblocchi veri, Punti del mese, azzeramento XP), descritta in `AGENTS.md`.

## 1. File unico dei nomi/testi (visione «motore + skin»)

Portare alle estreme conseguenze la separazione già esistente tra id interni e nomi mostrati: **un unico file di riferimento** con tutti i nomi e i testi del gioco (Lame, Ratchet/razze, Punte, tipi, Leghe, finish, nomi greci, telecronache, etichette, titolo) e il codice che legge solo da lì.

Scopi:
- tenere i nomi attuali durante lo sviluppo;
- in futuro, commercializzare il **motore** con un file nomi diverso e senza attinenza con le trottole (identità propria, temi tipo draghi o astronavi);
- file modificati dalla community («skin») potrebbero poi cambiare nomi e grafiche secondo il tema preferito dagli utenti.

Visione collegata: costruito un bacino di utenti, il gioco diventa scaricabile, magari a pagamento, con identità propria; gli utenti potrebbero acquistare su un marketplace — anche su siti non legati a Daniele — delle skin che cambiano del tutto grafica e nomi.

Avvertenze annotate:
- il file attivo nella versione pubblica deve restare quello con **nomi originali**: nomi simili a quelli ufficiali nella build pubblica esporrebbero subito, e il cambio futuro non protegge la fase attuale;
- il modello «motore + file della community» va validato nella **consulenza IP** (possibile profilo di agevolazione);
- la posizione legale cambia in base alla distanza: skin vendute su siti terzi senza coinvolgimento = distanza massima e nessun ricavo dalle skin; marketplace proprio con commissioni = ricavi ma obblighi (moderazione, segnalazione/rimozione su richiesta dei titolari) e la commissione su skin «di marca» è il punto fragile (conoscenza + profitto). In mezzo: supporto ufficiale alle skin con sistema di segnalazione e rimozione rapida;
- nota tecnica: la ristrutturazione conviene farla presto se si decide, perché ogni funzione nuova aggiunge testi nel codice.

## 2. Inviti e condivisione via WhatsApp

Aggiornata il 13/12/2026 (approvata come idea da Daniele). Sostituisce la versione precedente
con il numero WhatsApp nel profilo, **scartata**: è un dato personale da proteggere e non serve,
perché chi invita ha già i contatti in WhatsApp.

Come funziona: link `wa.me` o menu «Condividi» del telefono con messaggio già scritto e link al
gioco. Sceglie chi invita, dai suoi contatti; il gioco non legge contatti e non manda nulla da solo.
Gratis, nessun dato nuovo salvato.

A cosa serve:
- **portare gente nuova** (punto principale): oggi si invita solo chi è già iscritto, per @nome;
- **sveglia manuale** a chi non riceve le notifiche push (es. iPhone senza gioco nella Home);
- **passaparola** nei gruppi: vittorie, classifica club, tornei aperti.

Giro di crescita: sfida su WhatsApp → l'amico tocca il link → si iscrive → trova la sfida che lo
aspetta → gioca → sfida altri. Il link porta dritto alla sfida (stesso meccanismo `?apri=…` delle notifiche).

Fasi:
1. «Sfida un amico su WhatsApp»: sfida aperta con link; il primo che accetta diventa l'avversario
   (è il lavoro vero: invito a chi non ha ancora un account);
2. «Invita su WhatsApp»: fatto per i tornei (3.5); da fare per club e sfide;
3. «Condividi» su risultati e classifiche.

Rischi da gestire:
- link inoltrati a sconosciuti: link valido una sola volta e con scadenza (es. 7 giorni);
- minori: nessun numero salvato, nessun contatto tra sconosciuti; solo inviti tra persone che si conoscono;
- testo del messaggio: solo nomi originali del gioco (vedi idea 1 e 5).

Scartata per ora la versione automatica via WhatsApp Business API (numero business dedicato,
modelli approvati da Meta, costi): da rivalutare solo con una community molto più grande.

## 3. Classifiche geografiche

La provincia scelta nel Profilo (con la sua regione) è salvata apposta: in futuro potranno nascere **classifiche per zona** (provincia, regione). Non ancora implementate.
Nota: dopo la correzione di sicurezza, fascia d'età e provincia sono in `profiles_private` e li legge solo il proprietario — le classifiche geografiche andranno pensate tenendo conto di questa privacy.

## 4. Risponditore AI alle domande sul gioco

Idea del 13/12/2026, solo schema ragionato:
- pannello «Chiedi alla Wiki» nel gioco (nella scheda «Come si gioca»), con risposte **solo** da Guida veloce e Wiki;
- la chiave AI (piano gratuito di Google AI Studio / Gemini) sta in una **Edge Function Supabase** (modello `notify-turn`), mai nel sito: il repository contiene solo la chiave pubblica `anon`;
- la funzione seleziona le sezioni pertinenti della Wiki (ricerca per parole chiave), le passa al modello con istruzioni rigide (italiano, breve, solo dal contesto, altrimenti rimanda alla Wiki);
- protezioni: utente loggato, limite di domande per utente/giorno, lunghezza massima, log minimo;
- fallback gratuito: se la quota AI è esaurita, ricerca semplice nelle sezioni della Wiki.

## 5. Release pubblica e monetizzazione (direzione futura)

Modello preferito: **release pubblica GRATUITA** del gioco (crescita e community prima), con guadagni da **azioni laterali**, non dall'accesso al gioco.

Idee laterali da sviluppare più avanti:
- tornei esclusivi (a iscrizione o riservati, magari con premi);
- contenuti cosmetici premium (avatar e illustrazioni esclusive);
- funzioni club avanzate;
- pass stagionali ed eventi speciali;
- merchandising e oggetti fisici legati al gioco (es. trofei stampati in 3D);
- eventi sponsorizzati nella community.

Presupposto invariato per qualsiasi passo pubblico/commerciale: prima la **pulizia IP** (niente «Beyblade», termini e nomi originali, verifica legale).

Strategia annotata: per ora il gioco resta volutamente «ancorato» al mondo di riferimento, perché è quell'ancoraggio che attrae il tipo di giocatore a cui è rivolto; la pulizia completa si fa solo al momento dell'eventuale release pubblica/commerciale.

## 6. Community a costo zero

Idea del 13/12/2026, stato: **da valutare**.

Fuori dal gioco:
- **WhatsApp Community** (già esistente) organizzata meglio: canale annunci (scrivi solo tu) +
  sottogruppi (generale, tornei, uno per club). Primo passo consigliato: costo zero, la gente c'è già;
- **Canale WhatsApp** per le novità, a senso unico;
- **Discord** solo se la community cresce e WhatsApp diventa caotico (dai 13 anni; un bot può
  pubblicare i risultati in automatico);
- **GitHub Discussions** solo per Daniele e chi aiuta a sviluppare (serve un account GitHub);
- **Telegram**: alternativa più ordinata, ma è un'app in più.

Dentro il gioco (con GitHub Pages e Supabase gratuito), da preferire perché tiene la community a casa propria:
1. **Bacheca novità**: «Cosa c'è di nuovo» all'apertura dopo un aggiornamento, da un file nel repository;
2. **Torneo della settimana**: torneo aperto che parte da solo ogni lunedì, titolo al vincitore;
3. **Albo d'oro**: pagina pubblica con vincitori dei tornei e club migliori;
4. **Combo della settimana**: la combo più usata o più vincente, in Home;
5. **Sfide tra club**: club contro club con punteggio di squadra;
6. **Proposte dei giocatori**: modulo «Suggerisci un'idea» che arriva solo a Daniele (niente da moderare).

Attenzione ai minori: le chat aperte tra sconosciuti vanno moderate; gli strumenti nel gioco
(bacheca, tornei, albo) non hanno chat libera e sono più sicuri.

## 7. Assistenza nel gioco (decisa il 15/12/2026, per il lancio del 5 gennaio)

Pulsante «Assistenza» nella guida e nel profilo che apre un riquadro con poche scelte (Problema nel gioco, Account, Idea,
Altro) e uno spazio per scrivere. Il gioco allega nome, versione e tipo di telefono. Le segnalazioni restano su Supabase
(tabella con RLS, scrive solo il giocatore autenticato, legge solo la Regia) e si leggono in Regia, sezione «Segnalazioni».
Scartati Google Moduli (servizio in più nell'informativa, dati fuori UE, risposte anonime e spam) e il solo link email.
Contiene anche le «Proposte dei giocatori» del punto 6.
**Fatta nel cantiere il 17/12** (esce con il lancio): tabella `segnalazioni`, funzione `segnala` (massimo 5 al giorno), pulsante nel Profilo
e in «Come si gioca», Regia › Avvisi › Segnalazioni con «Risolta»/«Riapri». Si risponde con un avviso al giocatore. Cancellate dopo un anno.

## 8. Avversari automatici (deciso e fatto il 16/12/2026)
   - 16/12: accettano **subito** (il database li sveglia alla nuova sfida). **Si sfidano anche tra loro** per creare storico: tra le 8 e le 23, in media una sfida ogni ora e mezza, al massimo 2 aperte; una battle ogni 5 minuti, nessuna notifica. A ogni sfida ogni bot sceglie 3 combo nuove a caso.
   - 16/12, limiti (i bot contano come giocatori veri, quindi si limita quanto si gioca con loro): ogni giocatore al massimo **3 partite al giorno con i bot** (tutti insieme) e **una alla volta con lo stesso bot**; le sfide in più restano in attesa e dopo 12 ore il bot rifiuta. Tra bot: **una partita aperta alla volta, al massimo 4 al giorno**, in media una ogni 3 ore.

Cinque profili che giocano da soli e sembrano giocatori veri (scelta di Daniele: servono a provare il gioco e a
renderlo più vivo): Leo @leo_spin, Giuly @giuly_star, Tommy @tommy_vortice, Sofi @sofi_orbita, Marco @marco_titano.
Accettano le sfide dopo qualche minuto, fanno la loro mossa subito (chi gioca non aspetta), non prendono premi e
tra le 9 e le 21 sfidano chi ha giocato negli ultimi 7 giorni, al massimo una sfida ogni 2 giorni a testa (mai chi
gestisce il gioco). Elenco nella tabella `bot`, che vedono solo il server e la Regia. Claude ha consigliato di
dichiararli; Daniele ha deciso di no. Nota: finché il repository è pubblico, chi legge il codice può scoprirli.

## 9. Titoli del Custode per fasce di Livello (idea del 16/12/2026, da valutare dopo il lancio)

**19/12, deciso da Daniele:** i Titoli vengono **solo dal Livello e restano per sempre** (la tenuta con le vittorie degli ultimi 30 giorni
qui sotto è superata). La parte che sale, scende e riparte ogni mese la fa il **Grado di stagione** (`LOGICHE.md` 9 bis).

**17/12, struttura «Riaccendi il cielo»:** propone titoli legati **solo al Livello** (non scendono). Qui sotto c'era anche la tenuta con
le vittorie degli ultimi 30 giorni: Daniele deve scegliere quale delle due tenere. Non ancora fatti.

**17/12:** primo titolo già fatto, fuori dalle fasce: **Pioniere della beta** (distintivo per chi ha la skin Cometa Pioniere,
4.0B.5, vedi `LOGICHE.md` punto 4). I titoli per fasce potranno riusare lo stesso aspetto (riga sotto il nome, alone sull'immagine).

Idea di Daniele: ogni fascia di Livello dà al Custode un **titolo** (tipo Novizio, Iniziato, Veterano,
Pacificatore…), legato agli XP. Resta da capire quali **vantaggi o peculiarità** dà.

Bozza di partenza (da discutere). Il Livello segue `50 × (L−1)^1,6` XP; oggi una partita online vale in media ~8 punti:

| Titolo (provvisorio) | Livelli | XP circa | Partite circa |
|---|---|---|---|
| Novizio | 1–4 | 0–449 | fino a ~55 |
| Iniziato | 5–9 | 459–1.679 | ~55–210 |
| Custode | 10–14 | 1.680–3.419 | ~210–430 |
| Veterano | 15–24 | 3.420–9.000 | ~430–1.100 |
| Pacificatore | 25–39 | 9.000–17.500 | ~1.100–2.200 |
| Leggenda | 40+ | oltre 17.500 | oltre 2.200 |

Proposte sui vantaggi, da scegliere:
- **Solo di aspetto** (consigliato, i giocatori possono essere bambini e la partita deve restare alla pari):
  titolo sotto il nome, cornice dell'immagine del colore della fascia, distintivo nelle classifiche e nelle sfide.
- **Peculiarità di gioco leggere, non di forza**: più club o tornei creabili, più combo salvate,
  accesso a tornei «solo Veterani», nome nel club evidenziato.
- **Da evitare**: bonus sulle statistiche o sui lanci (romperebbero l'equilibrio delle Leghe).

**16/12, orientamento di Daniele:**
- **Non legato alla Lega**: cambiare Lega dovrebbe azzerare il titolo, troppo complicato.
- **Legato a XP e Vittorie in una finestra di tempo**: il titolo non è definitivo, se non si gioca si scende.
  È una dinamica seria: va spiegata bene (Wiki, guida, scheda Premi) prima di attivarla.

Proposta da discutere:
- Gli **XP** decidono il titolo **massimo raggiungibile** (la tabella sopra).
- Le **vittorie online degli ultimi 30 giorni** decidono se lo si **tiene**: per esempio servono
  3 vittorie per Iniziato, 5 per Custode, 8 per Veterano, 12 per Pacificatore, 15 per Leggenda.
- Chi non le raggiunge **scende di una fascia per volta**, mai sotto Iniziato una volta raggiunto,
  e risale subito quando torna a vincere. Avviso qualche giorno prima di scendere.
- Accanto al titolo, nel Profilo: «Ti servono ancora 2 vittorie entro il 20 per restare Veterano».

Le vittorie contro i bot contano come le altre (16/12, Daniele: i bot sono giocatori come gli altri; si limitano le partite con loro, vedi punto 8).
Domande aperte: Il passaggio di titolo ha una scena e una notifica?
Dal 5/1 gli XP ripartono da zero: i titoli partono con la stagione vera.

## 10. Bonus di costanza: giorni di fila (idea del 16/12/2026, da valutare)

**17/12, prova del Cielo:** nella struttura «Riaccendi il cielo» (Leila) i giorni di fila diventano la **Fiamma**, che dà **Stelle e non XP**
(+1 dal 2° giorno, +2 dal 4°, +3 dal 7°, un giorno di grazia a settimana). In prova nel cantiere, vedi `LOGICHE.md` punto 4: da confermare.

Idea di Daniele: premiare chi gioca **tutti i giorni**.
- **Ogni giorno** con almeno una partita online: **+1 XP**.
- **4° giorno di fila**: **+2 XP** in più.
- **7° giorno di fila** (una settimana): **+5 XP** in più.
- Poi la serie **riparte**: ogni settimana di fila vale di nuovo così, e lo stesso vale quando si riprende dopo una pausa.

In una settimana piena: 7 + 2 + 5 = **14 XP**, cioè meno di una vittoria e mezza (una vittoria vale 10 più lo scarto):
spinge a tornare ogni giorno senza scavalcare chi vince.

Come si legherebbe a quello che c'è:
- oggi ogni partita dà già 1 punto «gioca» (le prime 10 del giorno), 10 per la vittoria e lo scarto: il bonus si aggiunge
  una volta al giorno, sulla prima partita; contano anche i Punti del mese;
- il conto dei giorni va fatto sull'ora italiana, come il resto degli XP;
- le partite con i bot contano (vedi punto 8, massimo 3 al giorno).

**Deciso da Daniele (16/12):**
- **Giorno di grazia**: un giorno saltato a settimana non azzera la serie (il giorno saltato non conta come giorno di fila,
  ma la serie continua); due giorni saltati, o due nella stessa settimana, la fanno ripartire.
- **Contatore in Home**, vicino alla barra del Livello: «🔥 3 giorni di fila · domani +2 XP».

- **Avviso la sera** (notifica, solo a chi ha una serie in corso e oggi non ha ancora giocato), verso le 19, una volta sola.
- **Non legato ai titoli** del punto 9: sono due cose separate.

## 11. Gioco più avvincente (consigli del 19/12/2026)

Daniele ha chiesto consigli guardando ai giochi di maggior successo e poi di provarli nel cantiere.
**Fatto in prova** (ramo `copilot/improve-game-engagement`, da unire al cantiere e provare; regole in `LOGICHE.md` punti 4 e 9 bis):
missioni del giorno con stelle, grado di stagione, maestria delle Lame, rivali, festa dopo la vittoria, «Condividi il risultato».

**Non fatto**, perché serve database o funzioni e va provato sul Mac con la copia locale:
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 5 bis). **Partita lampo**: pulsante «Gioca ora», coda tra chi è online, partita in diretta in 2–3 minuti; se non c'è nessuno, un avversario automatico.
  Servono una tabella per la coda (RLS: ognuno vede solo la sua riga), una funzione che accoppia e un tempo massimo per mossa.
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 5 ter). **Reazioni in partita**: poche faccine già pronte, niente testo libero.
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 2 bis). **Settimane a regola speciale** (per esempio arena stretta): cambia il motore, quindi equilibrio da riprovare con `tattica.mjs`.
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 6 bis). **Veto** di una combo avversaria nelle finali a 7.
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 7 bis). **Obiettivo settimanale di club** e sfide tra club (punto 6).
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 5 quater). **Abitudini dell'avversario** prima dell'ordine: da pensare bene, non deve svelare l'ordine segreto.
- ✅ 19/12 fatta nel cantiere (sì di Daniele, regole in `LOGICHE.md` 5 quinquies). **Prima partita guidata** con vittoria e premio prima dell'email.
- 📝 19/12 proposta scritta in `PROPOSTA-PASS.md`; Daniele ha scelto di vendere con le stelle (✅ negozio nel cantiere, `LOGICHE.md` 4 bis) e in futuro pacchetti di stelle. **Pass estetico e pacchetti di skin** (punto 5): solo aspetto, acquisti con il consenso di un adulto, niente casse a sorpresa.

## Decisioni aperte collegate

- **Ambito club: etichetta o regola vera?** Per ora l'ambito (🌍 nazionale o LOCAL con regioni/province) è solo un'etichetta informativa e gli inviti non sono bloccati per zona. Da decidere più avanti se i club locali devono accettare solo giocatori con città nelle zone scelte, e cosa fare per chi non ha impostato la città.
- **Licenza/copyright nel repository**: rimandata (nessun file LICENSE/README per ora).
- **Rischio contestazione per plagio**: da valutare più avanti con la consulenza IP, documentando le scelte originali del gioco (calcolo a deck con fortuna, struttura propria, nomi originali) come prova di creazione indipendente.
