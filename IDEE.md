# Sfida Supreme Blader — Idee annotate e direzione futura

Elenco delle idee ragionate con Daniele e **non ancora implementate**.
Stato al 13/12/2026. Sono solo ragionamenti: **nessuna va implementata senza il via esplicito di Daniele**.
Per sicurezza e pubblicazione valgono `AGENTS.md` e `supabase/PUBBLICAZIONE.md`; per grafica e UX vale `GRAFICA.md`.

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

## 2. Contatto WhatsApp nel profilo

Versione leggera, approvata come idea:
- numero WhatsApp **facoltativo** nella schermata Profilo, con visibilità consigliata **«solo membri dei miei club»**;
- pulsante «Invita su WhatsApp» accanto agli inviti (duello, torneo, club) che apre `wa.me` con messaggio precompilato e link al gioco;
- pulsante «Condividi su WhatsApp» su statistiche e classifica club, con testo già composto.

Scopo: raggiungere chi non ha attivato le notifiche push (specie iPhone senza gioco aggiunto alla schermata Home) e far crescere la community con le condivisioni.

Scartata per ora la versione automatica via WhatsApp Business API (numero business dedicato, modelli approvati da Meta, costi): da rivalutare solo con una community molto più grande.

Privacy: il numero è un dato personale, **mai mostrarlo in chiaro in app**; il link `wa.me` lo rivela a chi invita, da qui la visibilità limitata.

## 3. Classifiche geografiche

I dati di città, provincia e regione raccolti nel Profilo (comune scelto dall'elenco dei comuni italiani) sono già salvati apposta: in futuro potranno nascere **classifiche per zona** (comune, provincia, regione). Non ancora implementate.
Nota: dopo la correzione di sicurezza, età e comune sono in `profiles_private` e li legge solo il proprietario — le classifiche geografiche andranno pensate tenendo conto di questa privacy.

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

## Decisioni aperte collegate

- **Ambito club: etichetta o regola vera?** Per ora l'ambito (🌍 nazionale o LOCAL con regioni/province) è solo un'etichetta informativa e gli inviti non sono bloccati per zona. Da decidere più avanti se i club locali devono accettare solo giocatori con città nelle zone scelte, e cosa fare per chi non ha impostato la città.
- **Licenza/copyright nel repository**: rimandata (nessun file LICENSE/README per ora).
- **Rischio contestazione per plagio**: da valutare più avanti con la consulenza IP, documentando le scelte originali del gioco (calcolo a deck con fortuna, struttura propria, nomi originali) come prova di creazione indipendente.
