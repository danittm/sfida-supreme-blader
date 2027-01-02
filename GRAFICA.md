# Astrospin Universe (ex Sfida Supreme Blader): scelte grafiche e UX concordate

Documento di riferimento per chi lavora alla grafica del gioco (persona o agente AI).

**Stato:** versione 2.9, 13/12/2026.

Questo file descrive solo grafica, layout e flussi visivi già concordati con Daniele.
Per sicurezza, database e pubblicazione valgono [`AGENTS.md`](AGENTS.md) e
[`supabase/PUBBLICAZIONE.md`](supabase/PUBBLICAZIONE.md), che hanno la precedenza.

## Principio generale

- App mobile-first, pensata per essere usata da telefono.
- Il linguaggio visivo dominante è quello delle **schede impilate e leggermente sovrapposte**:
  da chiusa ogni scheda mostra icona/titolo e una riga di riepilogo; al tocco si svela;
  aprirne una chiude le altre.
- Le schermate devono restare pulite e leggibili: niente viste affollate, niente testo
  spezzato, niente controlli ambigui. Se manca spazio si riducono gli elementi decorativi
  (es. la ragnatela), non il testo.
- Le etichette dei pulsanti devono dire cosa succede davvero (niente «Pronti» generici ripetuti).
- Numero di versione visibile in fondo a Home e Profilo (costante `APP_VERSION` in
  `index.html`): a ogni modifica pubblicata si sale di +0,1.

## Cielo acceso e Custodi (2/1/2027, solo cantiere: scelta di Daniele, non ancora online)

Dove questa sezione e quelle sotto non vanno d'accordo, vale questa.

- **Tutto in `assets/cielo/`**: `cielo.css` (colori, carattere Saira, piastre, pulsanti), `cielo.js` (`window.CUSTODI`) e le figure.
  Si toglie cancellando le sette righe con `assets/cielo/` in cima a `index.html`: ogni aggancio nel gioco controlla `window.CUSTODI`.
- **Un tema solo**, cielo serale blu-viola. `cielo.js` fa valere sempre le regole scure già scritte. La Lega colora accenti e anelli, non lo sfondo.
- **Arancione solo per l'azione principale**, una per schermata. Secondari blu, angoli tagliati. Barra in basso con targa dorata.
- **Custodi:** Ardax, Petrax, Eonax, lei e lui (disegni di Daniele). La figura viene dalla Lega del giocatore o, se non l'ha scelta, dal tipo
  della trottola. Lei o lui si sceglie nel lancio («Cambia») o in Profilo › La mia Lega; resta su quel telefono (`ssb_custode`). Per gli altri
  esce dal nome, sempre uguale. Rappresenta la Lega, non la persona: nomi e avatar restano.
- **Lancio:** stesse regole di prima; il Custode sta dietro l'anello e, letto l'esito, scaglia la trottola (0,8 s). Con «riduci movimento» niente scena.
- **Battle:** sotto l'arena i due Custodi cambiano posa coi colpi, poi lasciano il posto al replay. Nel risultato e a fine partita esulta chi ha vinto.
- **Scene (`scene.css`, `scene.js`):** dietro il lancio c'è il mondo della Lega. I quattro finali stanno dietro l'annuncio della telecronaca,
  stessa durata e stesso tocco per saltarli: supernova (Big Bang), orbita in fuga (Fuori orbita), frantumi (Esplosione), ultima orbita (Ultimo giro).
- **Suoni:** tutti calcolati al momento, nessun file; rispettano «Audio: OFF». Uno nuovo va in `SUONI`.
- **Premi (2/1/2027, richiesta di Daniele):** a fine sfida o partita di torneo le stelle si accendono **a tutto schermo** (`CUSTODI.premi`, `.cu-stelle`),
  circa un secondo dopo «Hai vinto tu!»: una alla volta, poi la barra degli XP, poi il livello e i premi nuovi. Un tocco salta alla fine, il
  successivo chiude. Una volta sola per partita e solo se è finita da meno di 10 minuti (`ssb_stelle_viste`). Anche se si perde, se ci sono stelle o XP.
- **Torneo:** «Custode contro Custode» prima della partita (2,3 s, un tocco salta, una volta per partita), tabellone che si accende, coppa al campione.
- **Capitana e popoli (2/1/2027):** nella scelta della Lega, sotto la figura: motto, storiella di tre righe e riquadro con obiettivo e missione, tutto in una schermata anche a 375×667
  (il volto non va mai coperto). In Combo la trottola del proprio tipo porta «★ Capitana Ardax» nel colore della Lega; se manca, avviso e «Mettila per me».
- **Disegni dei popoli (Daniele, 2/1/2027):** `popoli.webp` all'ingresso, dietro le trottole che si scontrano; `meta-ardax/petrax/eonax.webp` a tutto schermo appena si entra in un popolo
  (un tocco su «Cominciamo» la chiude) e in cima alla Mappa; `stemma-…webp` accanto al nome del popolo e alla capitana. I visi non vanno mai coperti da testo o trottole.
- **Lega:** si sceglie a tutto schermo; salva solo il pulsante. Durante la guida si sceglie dalla scheda, come prima.
- **Musica (`musica.js`, 2/1/2027, richiesta di Daniele):** sottofondo calcolato al momento, nessun file: accordi larghi, un basso, poche note leggere a caso e
  ogni tanto un giro senza. In partita resta il giro con un battito basso. Parte al primo tocco, si abbassa durante lancio, finali e premi, tace quando il gioco
  non è davanti. Si spegne con «Musica: ON» in fondo alla Home (`ssb_musica`, resta sul telefono); «Audio: OFF» spegne tutto.
- **Passaggi fra le sezioni (`passaggi.js`, 2/1/2027, richiesta di Daniele):** Home, Sfide, Tornei, Club, Combo, Profilo, Cielo. Un secondo la prima volta, poi mezzo;
  un tocco la toglie. La pagina nuova è già pronta sotto. Mai in partita, nelle partite lampo, nella guida, sopra le stelle o con «riduci movimento».
- **Cambio dei pezzi a tutto schermo (`CUSTODI.officina`, 2/1/2027, richiesta di Daniele):** toccando Lama, Orbita o Punta la scheda prende tutto lo schermo: pezzo scelto
  grande, gli altri due ai lati, che cosa sale e scende, miniature, «Fatto». Se manca la capitana lo dice in alto. Il salvataggio resta «Salva le combo».
  Nella guida si cambia dalla scheda, come prima. Prova: `supabase/tests/passaggi-locale.mjs`.
- **Guida veloce, Wiki, Privacy (`pagine.css`, 2/1/2027, segnalazione di Daniele):** stessa grafica del gioco e barra fissa «Torna al gioco». Dal gioco si aprono dentro
  (`paginaApri`, link con `data-pagina`), con la barra delle sezioni sotto: mai in una finestra nuova, perché dall'icona dell'iPhone lì l'accesso non c'è.
  I link al gioco in queste pagine sono relativi (`./`), così dal cantiere non si finisce sul sito online.
- **Combo aperta:** Punta, Orbita e Lama si montano nella testata della scheda; si muove solo il pezzo cambiato.
- **Con «riduci movimento»** le scene sono ferme o non compaiono. Le altezze sono tarate su «Una schermata per pagina».

## Regole comuni (revisione grafica di Daniele del 17/12)

- **Una sola strada per tornare:** dove c'è la barra in basso non ci sono «Indietro» e «Home» in alto (anche in
  Combo quando la barra si vede). In fondo alla pagina niente secondo «Indietro» uguale a quello in alto. In
  «In che ordine lanci?» c'è solo «Indietro».
- **Un solo pulsante nero per schermata**, quello principale. «Manda su WhatsApp», «Copia il link» e «Attiva
  notifiche» (fuori dal Profilo) sono grigi.
- **Scritta blu sopra il titolo:** sempre «Sezione · dettaglio» (es. «Sfide · primo a 4 punti», «Tornei · da 4 a 32
  giocatori», «Combo»). La Home tiene il nome grafico del gioco.
- Il proprio @nome si mostra in Sfide › Nuova sfida › Sfida un giocatore (e nel Profilo), non in cima a Sfide o Tornei.
- Niente «Aggiorna» dove la pagina si aggiorna da sola (Sfide, Club).
- Schede dei tornei aperti corte (`torneoRighe`): posti e chi può entrare in una riga, poi chi organizza, inizio,
  chiusura iscrizioni.

## Una schermata per pagina (dalla 4.1.8, richiesta di Daniele del 30/12)

- **Misura di riferimento:** iPhone 12 con il gioco aperto dall'icona, cioè 390×797 punti sotto la barra di stato, più 34 in
  basso. La parte principale di ogni pagina deve starci senza scorrere. Prova: `supabase/tests/una-schermata.mjs`.
- **Possono scorrere solo** gli elenchi che crescono (duelli, tornei, membri, classifiche, storia delle stelle) e la mappa
  del cielo, purché in cima si veda già la parte principale. In Safari, con le sue barre, alcune pagine scorrono di poco.
- **Per far entrare le cose, in quest'ordine:** togliere spazi vuoti, togliere i doppioni (secondo «Indietro»), mettere le spiegazioni
  dietro la «i», affiancare due pulsanti brevi, dividere la pagina in pillole. Mai testo più piccolo di quello delle righe grigie.
- **Una scheda aperta alla volta, da sola** (`.una-aperta`): in Profilo, pagina del club e Nuova sfida, aprendo una scheda le altre si
  nascondono; il titolo della scheda la richiude.
- **Accesso un passo alla volta** (`codicePasso`): dopo l'invio resta solo il passo del codice, con l'email scritta, «Entra con il
  codice» e sotto, affiancati, «Cambia email» e «Invia un nuovo codice». Sul telefono la casella non si seleziona da sola
  (4.1.7): con la tastiera aperta casella e pulsante restano in vista.
- **Home:** logo e pulsanti in alto sulla stessa riga; Il cielo, Statistiche, Classifiche e Come si gioca sono 4 riquadri affiancati;
  la spiegazione della regola della settimana sta dietro la «i». Pallino rosso su «Il cielo» quando c'è un premio nuovo.
- **Il cielo in 4 pillole:** Oggi · Mappa · Negozio · Le mie stelle (`data-cielo`). «Tutti insieme» sta sotto la Mappa.
- **Combo:** mentre si sceglie un pezzo restano in vista solo la combo aperta e «Salva».
- **Fine della sfida** (2/1/2027, richiesta di Daniele): duello e partita di torneo finiti stanno in una schermata (`.finita`): figura, esito, «Rivincita»,
  stelle e XP con «Condividi» accanto, reazioni, statistiche chiuse. Spariscono i doppioni: tabellone, regola, «Aggiorna», «Torna ai duelli»
  (c'è «Indietro»). Prova: `supabase/tests/fine-sfida-locale.mjs`.
- **Scelta dell'ordine online** in una schermata: nomi solo nel tabellone, regola accanto al titolo, combo su tre righe senza andare a capo,
  niente «Torna ai duelli» in fondo.
- Le regole CSS stanno in fondo allo stile, sotto `.compatta`: una schermata nuova con la barra in basso deve avere quella classe.

## Colori e identità visiva

- **Colori Lega definitivi:** Attacco = rosso, Difesa = verde, Stamina = blu. Non invertirli mai.
  Le Leghe si scrivono «Ardax · Attacco», «Petrax · Difesa», «Eonax · Stamina»; nel Profilo sono tre schede a tutta larghezza con una riga di carattere.
- Il colore della Lega del giocatore tinge sfondo e parti salienti di tutta l'app (chiaro e
  dark mode). L'appartenenza a una Lega è sempre visibile con un **anello nel colore della
  Lega** attorno all'immagine profilo, anche in Home, Profilo, partite, club, ricerche e inviti.
- **Pioniere della beta** (4.0B.5): alone dorato `#FFD60A` *fuori* dall'anello della Lega (box-shadow, l'immagine taglia
  tutto ciò che sta dentro) e riga «☄️ Pioniere della beta» sotto il @nome in Home e Profilo, grigia, 14px.
- Anche i fondi e gli aloni delle selezioni (parti, opzioni, avatar, riquadri informativi)
  sono tinte di `--accent` (`color-mix`), mai un azzurro fisso. Le tinte blu fisse restano
  solo dove indicano proprio la Lega Stamina.
- **Focus da tastiera** sempre visibile: campi e select mostrano bordo + anello nel colore Lega.
- Gli stessi colori tornano nella ragnatela delle combo: lettere, valori e vertici colorati
  per natura (A rosso, D verde, S blu).
- Nomi mostrati originali, id interni invariati:
  - **Lame:** Supernova, Cometa, Meteora, Titano, Nebulosa, Luna
  - **Orbite** (nel codice `ratchet`): Orbita Bassa 3, Orbita Bassa 4, Orbita Media 5, Orbita Alta 9
  - **Combo:** «[Punta] di [Lama]»; pezzi nuovi secondo `NOMI.md`
  - **Punte:** Fiamma, Fulmine, Aria, Acqua, Terra, Luce
- La parola «Beyblade» non deve comparire nel gioco.
- Asset da usare, mai reinventare:
  - illustrazioni Lame in `assets/lama-*.jpg` (supernova, cometa, meteora, titano, nebulosa, pulsar — è la Luna);
  - 9 avatar in `assets/avatars/avatar-1.jpg … avatar-9.jpg`.
- La scheda di una combo ha come copertina l'illustrazione della sua Lama, con anello
  luminoso nel colore dell'elemento della Punta e distintivo dell'Orbita.

## Home

- In alto la scheda giocatore snella: avatar (con anello Lega), nome, @nome, Livello/XP in
  vista; il resto è collassato.
- **Barra delle sezioni, fissa in basso** (`#tabbar`, dalla 3.6): **Home · Sfide · Tornei · Club · Combo**, un tocco
  e si è dentro. Numero rosso su Sfide (ricevute), Tornei (a cui ci si può iscrivere) e Club (inviti). Le pagine
  principali delle sezioni non hanno «Indietro» e «Home» in alto. La barra sparisce nelle partite e quando ci sono
  combo modificate e non salvate (`TAB_DI` e `tabAggiorna`: una schermata nuova va aggiunta lì).
- **Scelte in alto di una sezione** (`.subtabs.seg` + `.seg-grid`): pillole che mostrano una sola scheda, già aperta.
  Sfide: Online · Computer · Stesso telefono. Tornei: Aperti · I miei · Inviti. Club: I miei club · Inviti · Scopri (tutti i club, «Chiedi di entrare»).
- **«⚡ Gioca ora»** (partita lampo, cantiere 19/12): pulsante nero sotto la scheda del giocatore, con una riga grigia
  «Un avversario in pochi secondi · partita in diretta di 2–3 minuti». L'attesa è una schermata senza barra (`screen-lampo`):
  fulmine che pulsa (fermo con «riduci movimento»), conto alla rovescia, le proprie combo, «Annulla»; «Riprova» solo se nessuno è libero.
  In partita, sotto il tabellone, la scheda del tempo (`#duel-lampo`): cosa tocca fare, secondi che restano in arancione (rossi sotto i 5) e barra.
- **Reazioni** (cantiere 19/12): nel duello online, sotto il lancio, «Reazioni» e una scheda con 6 tondi grigi da 46 px con la
  faccina; dopo un tocco restano spenti 3 secondi. La faccina arriva come bolla bianca con ombra sopra l'angolo del riquadro di
  chi l'ha mandata, 3 secondi (senza animazione con «riduci movimento»). Nel Profilo la scheda «In partita» con un interruttore verde.
- **Regola della settimana** (cantiere 19/12): in Home, tra la scheda del giocatore e «⚡ Gioca ora», un riquadro a
  colori con testo bianco: «REGOLA DELLA SETTIMANA · fino a dom», nome con l'icona e una frase. Arancione per Arena stretta,
  viola per Notte lunga, grigio per Muro. Nella settimana normale non c'è. In partita, sotto il tabellone, una pillola
  arancio chiaro con icona e nome (`#duel-regola`).
- **Prima partita guidata** (cantiere 19/12): a fine partita, sopra «Rigioca», la scheda del premio (immagine tonda con alone oro,
  «IL TUO PREMIO», «Skin «Prima Scintilla»», «Tieni il premio» e la riga «Bastano nome ed email. Niente password.»).
  Immagine: `assets/premio-prima-scintilla.jpg` (la Cometa Pioniere ruotata e virata all'oro).
- **Abitudini dell'avversario** (cantiere 19/12): scheda bianca (scura nel tema scuro) richiudibile sopra il primo ordine,
  titolo «Abitudini di … · ultime N partite», righe con l'etichetta a sinistra e il valore in grassetto a destra, sotto la frase
  grigia «Solo dalle battle già giocate e finite…». Aperta la prima volta per avversario.
- **Veto** (partite a 7, cantiere 19/12): nella partita del torneo, prima dell'ordine, «Veto · una combo di …», una frase e
  le 3 combo dell'avversario come schede toccabili con «Vieta» a destra; quella scelta ha il bordo rosso e «Vietata» in rosso;
  sotto «Conferma il veto» (spento finché non scegli). Poi l'attesa e, scoperti, la scheda «Veti scoperti» sopra l'ordine di 2 combo.
- **Pagina del club** (cantiere 19/12): sopra la pila delle schede, «Obiettivo della settimana · solo per i membri» (numero
  grande con 🎯, 🏅 se raggiunto, barra verde, pillole grigie con le vittorie a testa, al massimo 4 più «+N altri») e
  «Sfida tra club» (Noi in blu contro loro in arancione, oppure la frase sullo stato e i pulsanti Accetta/Rifiuta o «Sfida un club»
  con la ricerca e la lista dei club). Chi non è membro non vede nessuna delle due.
- **«Tocca a te»** è la prima scheda in Home e c'è solo se un duello o una partita di torneo aspetta la tua mossa.
  Il sottotitolo li conta a parte («Da giocare: 1 duello e 2 partite di torneo», richiesta di Daniele del 17/12);
  in Home il conto si rinnova ogni minuto e quando si torna nell'app, perché i turni dei tornei li apre il server.
- **Prima ciò che aspetta te, poi il resto:** le pagine mostrano in cima ciò che è in attesa, e solo dopo la
  possibilità di creare cose nuove. **Sfide** (scelta di Daniele del 17/12, vale più della regola sopra): una sola pila
  di schede chiuse (`#duel-folds`), se ne apre una alla volta, e si entra sempre con tutto chiuso. Ordine:
  Sfide ricevute (solo se ci sono; numero rosso; unica che si apre da sola) → **Nuova sfida**: dentro, tre scelte una
  sotto l'altra (Sfida un giocatore: ricerca per nome e lista richiudibile dei Custodi; Sfida un amico su WhatsApp;
  Link aperto a chiunque, con link visibile, «Copia», scadenza e «una persona sola»), sotto si vede solo il pannello
  scelto; si parte sempre da «Sfida un giocatore» (le ultime due usano la stessa sfida con link) → **Richieste aperte** (sfide mandate a giocatori e link ancora validi,
  con il numero; ogni sfida a un giocatore ha «Avvisalo su WhatsApp» e «Annulla la sfida») → Duelli in corso (numero)
  → Duelli finiti. Le schede vuote non compaiono. Nella guida si apre «Nuova sfida». Il riquadro delle
  notifiche sotto la pila c'è solo finché non sono attive. Tornei e Club: «Inviti» porta il numero accanto e si
  apre da sola quando si arriva da una notifica.
- **Notifiche:** toccandole si arriva alla schermata giusta: sfida ricevuta → Duelli;
  turno in un duello → quel duello; turno in un torneo → quella partita; invito a un
  torneo o a un club → scheda Inviti aperta.
- Le sezioni sono schede impilate con apertura esclusiva: Statistiche,
  Classifiche, Come si gioca.
- La sezione «Richieste in arrivo» in Home non esiste più: gli inviti ai tornei si gestiscono
  dal menu Tornei e quelli ai club dal menu Club.
- «Tocca a te» è una scheda di navigazione: porta alla schermata con l'elenco delle
  partite da riprendere, con ingresso diretto a ciascuna.
- «Premi» è una scheda di navigazione: riquadro scuro «Anteprima», Punti del mese con la stessa barra degli XP,
  elenco dei traguardi e scheda del singolo premio (immagine grande, valori, superpotere, punto debole e «La combo di prova» con i menu a tendina).
  Le skin sono immagini quadrate come quelle delle Lame; Orbite e Punte nuove hanno un'emoji.
- La scheda «Come si gioca» (17/12, scelta di Daniele: tutto più compatto) ha due riquadri
  **chiusi**: «Guide passo passo» (elenco: «La prima partita», «Le tue combo», «Scegliere i pezzi») e «Le regole
  complete» (regole, punti dei colpi finali, chi batte chi). Sotto, sempre visibili, i link
  «Guida veloce» (`inizia.html`), «Wiki completa» (`wiki.html`) e «Assistenza».

### Home dal 23/12/2026 (4.1)

- Sotto «⚡ Gioca ora» il riquadro **Percorso del Custode** (solo con l'account e finché non è finito): titolo, barra delle tappe,
  la prossima tappa con le sue stelle e «Tutte le tappe ›». Si apre in un foglio (`#pc-ov`, sopra la barra) con le 6 tappe; quelle
  saltabili hanno «Salta». Oro esplicito `#F5A800` / `#B07A00` (la variabile `--gold` qui risulta blu).
- Da ospite che ha già giocato: «▶ Nuova partita» (arancione), sotto il riquadro «Il tuo premio è ancora qui» con «Tieni il premio» (nero), poi Accedi / Crea un account.
- Fine partita sul telefono (30/12): esito, eventuale riquadro del premio, «Rigioca», «Torna alla home», e i numeri nel pulsante «📊 Statistiche della partita» chiuso. Senza account l'unico pulsante arancione è «Tieni il premio»; «Rigioca subito» e «Torna alla home» stanno sotto, grigi e affiancati (1/1/2027, dalla 4.2).
- Da ospite, sopra «Accedi / Crea un account», il pulsante **«▶ Gioca subito»** con la riga «Senza registrarti: la prima partita, con un premio».
- Barra in basso per i nuovi: Tornei e Club con lucchetto (`tab-lock`), toccandoli si legge «si sblocca tra N partite».
- Nel lancio, sotto le 6 frecce, il pulsante a pillola **«Quale freccia conviene?»** (`.ring-aiuto`) apre la guida dei lanci.
- Nel riquadro del risultato della battle una riga **«Perché: …»** (`.rr-perche`) sotto le barre.
- In fondo a Home e Profilo, accanto a versione e Novità, la pillola **«🇬🇧 English» / «🇮🇹 Italiano»** (`.lingua-btn`).

## Profilo

Il Profilo è una pila di schede impilate, stessa logica della Home, con riepilogo vivo da chiuse:

1. **Dati del giocatore** (chiusa di partenza come le altre, scelta di Daniele del 17/12): nome mostrato, fascia d'età e provincia
   (due menu a tendina, salvati appena scelti).
2. **La mia Lega**: scelta tra Attacco/Difesa/Stamina.
3. **Il mio @nome**: incluso il flusso del @nome provvisorio assegnato dal gioco,
   sostituibile da qui.
4. **Immagine profilo**: scelta tra i 9 avatar o «Solo iniziale».
5. **Le mie statistiche**.
6. **Notifiche**: attivazione e stato.

Sotto la pila, pulsante grigio **«Assistenza»** (anche in fondo a «Come si gioca», come terzo collegamento):
apre un riquadro come quello degli Avvisi con quattro scelte (Problema nel gioco, Account, Idea, Altro), testo libero e «Invia».
Per l'ospite il riquadro dice solo di entrare con l'account.

Le statistiche stanno in entrambe le viste: scheda nel Profilo e sezione Statistiche in Home.
Non toglierle da una delle due.

## Le mie combo (editor del deck)

- Scelta di Daniele del 14/12/2026 (versione 4.0B), al posto della vecchia modifica guidata a passi.
- **Schede chiuse:** immagine con l'aura della natura, nome, distintivo, «+». Un tocco apre, una alla volta.
- **Scheda aperta:** Lama, Orbita e Punta in una riga sola. Toccando un pezzo compaiono le sue miniature, da
  scorrere di lato; sotto il nome, la natura o «È nella 2ª». Un pezzo di un'altra combo si scambia.
- **Premi chiusi** in fondo alla fila: grigi, con lucchetto e punti che servono. Quelli sbloccati stanno con gli altri.
- **Punti forti** (18/12, richiesta di Daniele): sotto le miniature, riquadro grigio col pezzo scelto: «Nome · Attacco · Difesa ·
  Stamina · peso» e una frase corta («Molto forte in Attacco, debole in Difesa, pesante»; «Equilibrata»; superpotere dei premi).
- **Tendenza:** barra divisa in tre colori (rosso, verde, blu) con i tre valori e una frase; peso con il pesetto.
- Il deck si può salvare anche incompleto o «Da sistemare»; il controllo «deck completo e
  senza doppioni» avviene a inizio partita, per tutte le modalità.
- Le 3 combo insieme sono il deck. Non esiste e non va disegnata nessuna scelta di una
  singola combo per partita.

## Sfida rapida

- Sezione **Sfide** con tre scelte in alto: Online (pagina dei duelli), Computer, Stesso telefono. Chi non ha
  l'account parte da Computer. Sotto, «Partite in attesa» (elenco delle partite da riprendere).
- Nella scheda «Contro il computer» la **difficoltà è sempre da scegliere e sempre visibile**:
  Facile / Normale / Difficile, con una riga che spiega cosa cambia. Non è solo grafica: ha
  effetti reali sul computer.
  - **Facile:** lanci deboli e tipo scelto quasi a caso.
  - **Normale:** comportamento storico del computer (lanci variabili, qualche lancio
    perfetto, tipo scelto con un po' di strategia).
  - **Difficile:** lanci precisi molto più spesso e tipo scelto per contrastare il giocatore.
- Nelle schede «Contro il computer» e «Online contro un amico» c'è il riquadro
  **«Il tuo deck»**: frase «Giochi con il tuo deck: le 3 combo salvate in "Le mie combo"»,
  elenco non interattivo delle 3 combo (nome e pezzi; «Da costruire» se il deck non è
  salvato) e collegamento attivo «Modifica il deck →».
- Il collegamento al deck deve chiudere il giro: apre l'editor combo e, salvando o
  annullando, si rientra esattamente alla schermata e alla scheda di partenza, con l'elenco
  aggiornato. Andata e ritorno devono essere chiari e univoci.

## Tornei

- Sezione Tornei: si apre su **Aperti**, con «Iscriviti» già in vista; accanto I miei (prima quelli in corso) e Inviti.
  Sotto, la scheda «Sullo stesso telefono». Chi non ha l'account vede la scelta online / stesso telefono.
- «Tornei aperti» e la pagina del link (`?torneo=CODICE`) usano la stessa scheda (`torneoScheda`): nome, posti liberi,
  date, «Iscriviti» e sotto «Manda su WhatsApp» e «Copia il link» affiancati (`condividiHtml`, anche nella sala).
- **Sala del torneo** (4.3.3): «Gioca contro…» sta subito sotto il nome e la fase del torneo, prima del codice, e si vede senza scorrere
  anche con 16 iscritti. Se la partita è finita o riposi, lo stesso posto lo dice in grigio. Prova: `sala-pulsante-locale.mjs`.
- L'anteprima del link nelle chat è `assets/anteprima-nome.jpg` (1200×630, scritte al centro; dal 23/12/2026 col nome grafico, si rifà con `strumenti/icona.mjs`). Se cambia l'immagine va cambiato anche il nome del file: WhatsApp ricorda quella vecchia.
- Dentro «I miei», parte «In corso», se i tornei attivi sono più di uno, ci sono sotto-tab, una per
  torneo, con lo stesso stile visivo; ogni sotto-tab ha la sua sala d'attesa/iscritti e le
  sue azioni.
- Date, chiusura iscrizioni, club e tempo per turno si leggono con le stesse righe in invito, sala,
  «Tornei in corso» e pagina del club (`tourneyInfoHtml`). Un solo modulo di creazione: dalla pagina
  del club si apre lo stesso, con il club già scelto.
- Avvisi della Regia: **campanella** tonda nella testata della Home, accanto alla «i», solo per chi ha
  fatto l'accesso, con badge rosso dei non letti (massimo «9+»). Toccandola si apre una finestra sopra la
  pagina (`#avvisi-ov`) con gli avvisi degli ultimi 14 giorni; aprirla li segna come letti. Ogni avviso ha «Cancella»;
  quelli bloccati dalla Regia mostrano invece «📌 Importante» e fino a quando restano. Nessun avviso
  occupa spazio in Home. Sospensione e manutenzione restano schede bianche in cima alla Home (`#regia-box`).
- Classifiche in Home: in alto la scelta «Giocatori | Pezzi e combo». Il podio dei pezzi (`rankPezzi`, `.rp-*`) usa righe con posizione,
  miniatura, nome e battle vinte, con la percentuale sotto.
- `regia.html` (pannello del proprietario): stessi colori e caratteri del gioco, cinque voci in basso
  (Oggi, Giocatori, Partite, Gioco, Avvisi), dettagli in un foglio dal basso, «Annulla» dopo ogni azione annullabile.
- La creazione di un torneo non è una scheda: si apre dal pulsante **«+» in alto a destra**
  nella schermata Tornei, stesso stile del «+» dei Club.

## Club

- Sezione Club: I miei club · Inviti.
- La creazione di un club si apre dal pulsante **«+» in alto a destra** nella schermata Club
  (stesso stile degli altri «+»), in posizione meno facile da toccare per sbaglio. Non va
  rimessa come scheda/modulo nella pila.
- La pagina di un club usa la stessa logica a schede: Membri, Classifica del club, Sfide tra
  membri, Dettagli e ambito (con lascia/rimuovi/sciogli dove previsti).
- Etichetta ambito del club: 🌍 nazionale oppure LOCAL con regioni/province scelte; per ora
  è solo un'etichetta informativa, nessun blocco grafico o funzionale agli ingressi basato
  sulla zona.

## Flusso di partita e schermata di battle

- Le schermate «Passa il telefono» con occhio sbarrato e frasi tipo «gli altri non devono
  guardare lo schermo» esistono **solo** nella modalità «Sullo stesso telefono». Contro il
  computer e online non devono comparire.
- Flusso contro il computer: visualizzazione del deck come conferma grafica con tutte le
  info → ordine di lancio → partita. Pulsanti contestuali: «Scegli l'ordine di lancio» dopo
  la conferma del deck e «Gioca» dopo la scelta dell'ordine.
- **Lancio con l'anello (proposta B):** dopo «Gioca» (o «Lancia la combo» sullo stesso
  telefono, nei duelli e nei tornei) la schermata è **vuota**: solo un anello al centro e
  una riga di istruzione sotto.
  1. **Tattica:** dentro l'anello 6 frecce in griglia 3×2: riga alta = **dritto** (verso
     l'avversario: ↖ ↑ ↗), riga bassa = **rovescio** (la trottola si allontana: ↙ ↓ ↘);
     colonne = inclinazione sinistra · piatto · destra. Un tocco sceglie, la freccia si
     illumina di verde e la griglia sparisce. Si sceglie a ogni lancio, in segreto.
  2. **Conto:** 3-2-1 al centro dell'anello, già visibile, con l'istruzione sotto; il tocco
     non vale.
  3. **Lancio:** al via spariscono numero e istruzione e l'anello si riempie nel colore del
     giocatore, **partendo lento e accelerando** (quanto accelera cambia a ogni lancio); si
     ferma **toccando lo schermo in qualsiasi punto**. La zona verde «PERFETTO» e la zona
     finale «troppo forte» sono segnate sull'anello. La corsa completa dura **1,5 secondi**
     (costante `LAUNCH_SECONDS` in `index.html`): se scade è «Tempo scaduto!».
  4. **Esito:** «Perfetto!» e sotto «Potenza X% · freccia + tattica» restano al centro un
     istante, poi parte lo scontro. Telecronaca e spiegazione «(\*)» citano la tattica dei due
     giocatori («traiettorie incrociate», «si sfiorano»).
- A fine scontro la telecronaca collassa in un **pulsante tondo a forma di speaker**
  (altoparlante), in sovrimpressione al centro sotto i nomi dei due giocatori; toccandolo la
  telecronaca si rivede in sovraimpressione.
- Contemporaneamente i segnapunti si dividono in due: uno a sinistra e uno a destra dello speaker.
- A fine scontro si vedono in chiaro solo: **tipo di vittoria** (es. «Fuori orbita»), **nome
  del vincitore** e **punteggio guadagnato**. Questi tre elementi vanno bene così e non vanno
  ridisegnati.
- Niente ripetizione testuale della cronaca nel riepilogo di fine scontro.
- Tabella del round e spiegazione del calcolo (combinazioni, lanci, prestazione, effetto
  Lega) sono nascoste dietro un piccolo **«(\*)»** in basso: si aprono solo al tocco e si
  richiudono; a ogni nuova battle tornano chiuse.

## Guida passo passo (tutorial)

- Guida sulle **schermate vere**, non pagine a parte: ogni passo evidenzia l'elemento da
  toccare (riquadro chiaro con bordo nel colore d'accento, resto dello schermo scurito) e un
  fumetto spiega cosa fare. Il passo avanza da solo quando l'azione è fatta; i passi già
  fatti (account, Lega, combo valide) si saltano.
- Percorso (dal 30/12): benvenuto con «▶ Gioca» → prima partita → account (senza fumetto sopra i campi) → profilo e Lega →
  Combo → Sfide (dalla barra in basso) → contro il computer fino alla fine della partita, oppure
  online fino alla prima sfida inviata → «Sei dentro!».
- Fumetto: «Guida passo passo» in piccolo, titolo, testo breve, × per chiudere; pulsanti
  «Avanti» nei passi da leggere, «Salta questo passo» in quelli da fare. Sta sotto o sopra
  l'elemento evidenziato; senza elemento sta **in alto** (in basso coprirebbe Salva/Gioca).
  Durante il lancio sta in alto e non blocca i tocchi.
- **Benvenuto a tutto schermo** (1/1/2027, dalla 4.2): spazio scuro, nome del gioco, due Lame vere che si scontrano, titolo, una frase e
  due pulsanti: «▶ Gioca», arancione come «Gioca subito» in Home, e «Ho già un account», trasparente. Per rimandare basta la ×. Ferme con «riduci movimento».
- Il fumetto del lancio dice una cosa alla volta: prima la freccia, poi il tocco nel verde. Durante la battle nessun fumetto: «Lo scontro» aspetta il risultato, in basso.
- Fine al centro, con fondo scuro. Prima guida: «▶ Gioca», «Ho già un account» (chi ha già l'account trova «Salta la partita» e «Più tardi»); le altre: «Iniziamo», «Più tardi».
- Mentre si scrive (registrazione) nessun fumetto: non deve mai coprire un campo.
- Si propone da sola ai **primi 3 accessi** sul dispositivo, finché non è completata o
  rifiutata; si riapre sempre da Home → «Come si gioca» → «Guide passo passo» → «La prima partita».
- Altre guide, solo da quell'elenco (mai proposte da sole, non toccano il ricordo della prima):
  «Le tue combo» (Combo → apri una combo → tocca un pezzo → scegline un altro → punti forti → scheda → Salva) e
  «Scegliere i pezzi» (Combo → apri una combo → Lama → punti forti → chi batte chi → coerenza → peso → 3 combo diverse).
  In alto nel fumetto «Guida · nome della guida».
- **Fine di ogni guida** (18/12, Daniele): pulsante «Torna alle guide» → Home, «Come si gioca» aperta con
  «Guide passo passo» aperte, così si passa alla prossima (o si esce a giocare). Le guide fatte hanno «✓ Fatta»,
  la prima ancora da fare «Prossima» (ricordo nel dispositivo, `ssb_tutorial.fatte`). «Scegliere i pezzi» chiede di
  salvare prima di uscire dall'editor.

## Scelte superate: da NON reintrodurre

- Editor combo con pile/Dock e combo in linea a posizioni fisse: giudicato «troppo
  incasinato» da Daniele; vale la Proposta C.
- Scheda «Crea un torneo» o modulo di creazione club dentro le pile: la creazione sta sul
  «+» in alto a destra.
- Sezione «Richieste in arrivo», barra dei contatori e schede SFIDA RAPIDA / TORNEO / CLUB / Le mie combo in
  Home: sostituite dalla barra in basso (3.6). «Tocca a te» è tornata solo come nome della scheda delle partite
  da riprendere, approvata da Daniele il 14/12/2026.
- Qualsiasi selettore che lasci intendere la scelta di una combo singola per la partita: si
  gioca con il deck intero.
- Schermate di privacy/passaggio telefono fuori dalla modalità sullo stesso telefono.
- Pulsanti «Pronti» generici nei passaggi deck → ordine → partita.
- Spiegazione del calcolo sempre visibile a fine scontro: sta dietro il «(\*)».
- Barra orizzontale del lancio con conto alla rovescia a schermo pieno e poco tempo per
  toccare: sostituita dall'anello (proposta B); scartata anche la proposta A (barra con
  conto sopra).
- Colori Lega invertiti (Difesa blu / Stamina verde): i colori giusti sono Difesa verde e
  Stamina blu.

## Mockup di riferimento

- `mockup-le-mie-combo`: tre proposte per l'editor combo; scelta definitiva = C «Modifica guidata».
- `mockup-sezioni-app-a-schede`: applicazione della logica a schede a Profilo, Sfida rapida,
  Tornei e Club, approvata da Daniele con le correzioni su deck, «+» di Tornei e Club e
  difficoltà sempre visibile.
- `Partenza del match` (https://claude.ai/artifact/RsmWVa1Mazj55hMuqGzaM2): proposte A
  (barra con conto sopra) e B (anello); scelta definitiva = B.

**Regola di lavoro concordata:** per i redesign grossi prima i mockup, Daniele decide, poi si
implementa nel gioco vero.

## Livello, Punti del mese e premi

**«Riaccendi il cielo» (online dalla 4.0, sostituisce quanto segue dove non coincide):** la barra del Livello torna di **un colore solo** (niente ambra) e sotto c'è
la riga del cielo «⭐ 16 stelle · Cap. 1 Ardax · 🔥 4» con quanto manca al prossimo premio (oro `#FFD60A`). La scheda «Premi» in Home
diventa **«Il cielo»**: stelle e capitolo, Fiamma, mappa a capitoli con i premi sulla strada, «Tutti insieme» (Torneo della Prima Luce),
«Come le hai riaccese». La barra in basso resta a 5 voci (una sesta non sta su iPhone piccolo).

**Home compatta** (cantiere 19/12, richiesta di Daniele): profilo più piccolo (cerchio 52 px, nome 21 px, senza «Tocca per il
profilo»), sotto la barra del Livello solo «Mancano N XP al Livello X». Subito dopo il profilo il pulsante **«⚡ Gioca ora»** grande
e arancione (sfumatura `#FF5A3C → #FF9500`, ombra), con la riga piccola «Un avversario in pochi secondi · 2–3 minuti» dentro;
sotto il link «oppure **sfida un amico** ›» che apre Sfide › Nuova sfida. La regola della settimana viene dopo, più bassa (16 px).

**Spiegazioni come bolle** (cantiere 19/12, richiesta di Daniele): nessun testo di spiegazione resta fisso sullo schermo.
Ogni spiegazione sta dietro una piccola «i» tonda (28 px, accanto al titolo di sezione quando c'è, 24 px): toccandola si apre
una bolla bianca con freccina e ombra sotto la «i», che si richiude da sola (6–16 s secondo la lunghezza) o toccando altrove.
Anche la «i» grande delle schermate si richiude allo stesso modo. Restano sempre visibili solo i testi che servono per forza:
istruzioni per entrare, avviso di non scrivere dati personali, conferme (attributo `data-resta`).

**Battle e replay al rallentatore** (cantiere 19/12, richiesta di Daniele): lo scontro scorre a velocità normale (circa 5 s) senza
scritte sopra. Subito dopo tornano in **replay** al rallentatore al massimo 3 momenti chiave (i primi due urti raccontati e il colpo
finale), ognuno con la sua frase in un riquadro scuro arrotondato **sotto l'arena** (l'arena resta libera), con l'etichetta gialla «⏪ REPLAY»
e «tocca per saltare»; ogni momento dura il tempo di leggere la frase (18 caratteri al secondo, tra 1,2 e 2,4 s). Poi l'esito in
sovraimpressione per 3,5 s, solo colpo finale e battuta (le frasi chiave le ha già mostrate il replay). Il riquadro «Telecronaca»
sotto l'arena non si mostra più. Una battle intera dura circa 12 s. Nel replay una **ripresa calma** (dopo la prova del sorvolo, che
attirava troppo l'occhio e faceva perdere la frase): la camera si avvicina piano allo scontro (fino a +14%, in poco più di un secondo)
e si inclina appena (10%), senza giri né stacchi tra un momento e l'altro; il punto inquadrato segue lo scontro con dolcezza.
L'inquadratura è rotonda (niente bordi dritti). Finito il replay la camera torna indietro in mezzo secondo e l'arena resta dritta e
intera con la posizione finale. Con «riduci movimento» niente movimento di camera.

**Lancio e battle con le trottole vere** (1/1/2027, dalla 4.2):
- **Lancio:** schermata sempre scura con le stelle, anche in tema chiaro. Al centro dell'anello c'è la Lama della combo (skin compresa): gira sempre più
  forte mentre l'anello si riempie, con un rombo che sale; con «Perfetto!» due onde verdi; poi scatta verso l'alto. L'esito sta **sotto** l'anello.
- **Arena:** nebulosa e stelle sul fondo. Le trottole sono le illustrazioni delle Lame, con bordo e alone nel colore del giocatore. Se l'immagine
  manca resta la trottola disegnata. Agli urti: attimo di fermo (0,06 s, 0,12 s il colpo finale), onda di luce, lampo, suono metallico.
- **Ingresso e uscita:** le trottole arrivano volando da fuori dell'arena (la tua dal basso, l'avversaria dall'alto), grandi perché in alto, e atterrano
  con onda, scintille e tonfo. Chi viene sbalzato fuori vola oltre il bordo dello schermo. In volo si disegnano su `#arena-volo`, un foglio a tutto
  schermo che non riceve tocchi e si spegne appena sono a terra. Scia: un nastro solo che sfuma (`disegnaScie`), nel colore dell'elemento.
- **Tabellone durante la battle:** su telefono nomi interi e niente miniature (le trottole sono già sotto l'arena).
- **Sotto l'arena** due schede: immagine, giocatore, combo, tipo, «Lancio N%» (★ verde se perfetto). Spariscono quando arriva la frase del replay.
- **Risultato:** l'arena si toglie, in cima la trottola che ha vinto; «Prossima battle» è l'unico pulsante pieno, «Torna alla home» è grigio.
- Con «riduci movimento»: trottola ferma nell'anello, niente onde, fermo o scatto. Prova: `supabase/tests/battle-arena-locale.mjs`.
- Parti ferme e aloni si disegnano una volta sola (`fondoArena`, `aloneArena`, `lamaArena`): non ridisegnare sfumature a ogni fotogramma.

**Dettaglio della battle a barre** (il «(*)» sotto il risultato): al posto della tabella, i due giocatori con pallino del loro colore
e combo su una riga, poi Combo, Lancio e Prestazione come coppie di barre sottili (6 px) nei colori dei due lati, numero a destra,
chi vince in grassetto. Sotto resta la riga di spiegazione del calcolo.

**Schermata del lancio compatta** (duello online e torneo): il pulsante «Lancia la combo» si vede senza scorrere anche su 375×667.
Titolo 28 px su una riga, schede dei giocatori con le combo su una riga, orologio della partita lampo più basso, sopra il lancio
solo «Battle N · combo (tipo)», «Lancia la tua combo!» a 26 px con la «i» accanto; se l'avversario ha già lanciato, una pillola
verde «⚡ L'avversario ha già lanciato» al posto del riquadro.

**Ordine delle combo** (1/1/2027, dalla 4.2): trottola grande (68 px), nome, tipo col pallino e numeri, pezzi sotto, posto 1-2-3 a destra
(`ordineRigaHtml`, uguale in partita e nei duelli online). Finché non sono scelte tutte il pulsante dice «Tocca le tue 3 trottole» e il tabellone non mostra combo.

**Spiegazioni nella partita**: anche ordine delle combo, lancio, veto, abitudini dell'avversario e orologio della partita lampo
hanno la loro spiegazione dietro la «i», accanto al titolo (della sezione, del riquadro che si apre o della riga con l'orologio).
Restano scritti solo gli stati («In attesa che…», «Lancio registrato»).

**Iscrizione dentro la fine partita** (1/1/2027, dalla 4.2): nel riquadro del premio c'è la casella dell'email; «Tieni il premio» manda il codice e
apre la casella delle 6 cifre. Il nome da giocatore è già proposto (`nomeProposto`) con «Cambia» accanto.
Dopo il codice: schermata «Sei dentro!» come il benvenuto, con «⚡ Gioca ora» e «Vai in Home» (`iscrittoPronto`). Nella prima partita, al lancio, parla solo il fumetto.

**Fine partita con la trottola che ha vinto** (1/1/2027, dalla 4.2): riquadro scuro `.fine-eroe`, al posto della coppa la Lama del vincitore che
atterra e gira. Se vinci: raggi dorati, onda, titolo in oro. Se perdi: trottola più piccola, niente raggi, «Ci riprovi?» (o «Per un soffio!» con un punto
di scarto) e un consiglio preso dalla partita. Stesso riquadro a fine duello e partita di torneo online (`fineScenaOnline`), con i testi di prima.

**Fine partita ridisegnata** (cantiere 19/12, richiesta di Daniele): riquadro compatto «🏆 Duello finito · 4 – 2 / Hai vinto tu! /
una riga», poi Rivincita e stelle/XP. **Tutte le statistiche** (schede delle battle e grafici) stanno in un solo pulsante chiuso
«📊 Statistiche della partita · N battle». Ogni battle è una scheda grigia con bordo a sinistra verde (vinta) o rosso (persa):
sopra «Battle N» e l'esito colorato, sotto le due combo con la miniatura, «vs» in mezzo. Vale per duelli e partite di torneo.
La **barra delle reazioni** resta in fondo allo schermo mentre si scorre (sticky, con ombra); le faccine in arrivo compaiono
**grandi a tutto schermo** (fino a 260 px, con un leggero velo scuro e il nome di chi la manda in una pillola, «Tu» per le mie),
per 2,2 s; non bloccano i tocchi.

**Negozio del cielo** (cantiere 19/12): nel cielo, dopo la mappa, «Negozio del cielo»: frase «Hai ⭐ N da spendere…» e righe con
immagine tonda, nome, «Skin: cambia solo l'aspetto di …» e a destra il pulsante nero «⭐ prezzo» (grigio e spento se non bastano);
presa: «È tua» in verde. Conferma con la finestra del sistema prima di spendere.

**Missioni, grado, maestria, festa (online dalla 4.1):**
- sotto la riga del cielo una seconda riga uguale, col pallino nel colore della Lega: «🎯 Missioni di oggi: 1 su 3» e sotto la prossima da fare
  (un tocco apre Il cielo). In «Il cielo», dopo la Fiamma, la scheda «Missioni di oggi» con tre righe (fatta = grigia con ✓);
- accanto a «Livello N» il **grado di stagione** in piccolo e grigio («🥉 Bronzo»); stessa icona dopo il nome nelle Classifiche;
- in «Le mie statistiche» tre schede chiuse in più, stesso stile: «Grado di stagione», «Maestria delle Lame», «Rivali»;
- **festa**: stelle che cadono per circa 2 secondi dopo una vittoria, sopra tutto e senza bloccare i tocchi; niente con «riduci movimento»;
- a fine partita online, nel riquadro delle stelle, il pulsante **grigio** «Condividi il risultato» (il nero resta «Rivincita»). L'immagine è
  blu notte con stelle, «Vittoria!» in oro `#FFD60A`, punteggio grande, il proprio nome, Livello e grado. Mai il nome dell'avversario.

- **Una sola barra, quella del Livello, in due colori**, in Home e nel Profilo: mesi passati nel colore di sempre, mese in
  corso in **ambra `#FF9F0A`** (colore non usato dalle Leghe). Se nel mese si è saliti di livello è tutta ambra.
- Sotto la barra una riga con i Punti del mese e quanto manca al prossimo premio: un tocco apre Premi.
- L'ambra vuol dire sempre «questo mese»: anche in Premi e a fine partita.

## Splash all'ingresso e nome grafico (4.1.1, 23/12/2026)

- **Splash** (`#splash`, versione B scelta da Daniele tra due mockup; scartata la A, Lama sopra e nome sotto): fondo blu notte con stelle,
  Lama **Titano** gigante che gira e si accende, onda d'oro, poi ASTRO e SPIN entrano con un colpo, ali d'oro e UNIVERSE.
- Intero (2,9 s) alla prima apertura del giorno (`ssb_splash` sul dispositivo), corto (1,1 s) dopo. Un tocco lo salta e non preme ciò che
  sta sotto. Con «riduci movimento» immagine ferma per 0,8 s. Intanto il gioco carica: non aggiunge attese.
- **Mai** a chi arriva da un link di sfida o torneo o da una notifica (`?sfida`, `?torneo`, `?apri`). Nelle prove automatiche è spento;
  `?splash=1` lo mostra sempre.
- **Nome grafico**: lettere disegnate su misura (piastre smussate, metallo chiaro, bordo oro) col pianeta ad anelli del logo nella «O».
  Nessun carattere esterno. Due righe: `assets/nome-astrospin.svg`; una riga: `assets/nome-astrospin-riga.svg`, nella testata della Home al
  posto della scritta blu con l'icona. Si rifanno, splash compreso, con `node strumenti/nome.mjs`: non si modificano a mano.

## Icona sulla Home (dal 23/12/2026)
Come lo splash: nome grafico **ASTRO / SPIN** grande davanti alla Lama **Titano**, su fondo spaziale (scelta di Daniele del 23/12; scartata
la Lama intera col nome piccolo sotto). Prima, dal 16/12, c'era la Lama intera con «ASTROSPIN» in bianco.
Si rifà con `node strumenti/icona.mjs`: scrive `assets/icona-180.png` (iPhone), `icona-192.png` e `icona-512.png` (Android,
`manifest.webmanifest`) e l'anteprima dei link. Nome sotto l'icona: «Astrospin». Chi ha già il gioco nella Home può vedere la vecchia
finché non lo toglie e lo rimette.

## Regia, pagina «Oggi» (dal 16/12/2026)

- Il riquadro in alto ha 4 numeri in 2 righe da 2 (su iPhone 4 in fila non stanno): **online ora** per primo,
  con un pallino verde, poi iscritti, attivi in 7 giorni, partite oggi.
- «Online ora» = telefoni con il gioco aperto e in uso negli ultimi 3 minuti, solo giocatori con account
  (`uso_ora`, funzione `regia_online`). Si aggiorna entrando o con «Aggiorna».
- **Senza account** (25/12/2026), sopra «Partite online finite»: scelta «7 giorni / 30 giorni», due riquadri («Giocano e non si
  registrano», «Partite iniziate») e sotto l'elenco dei passaggi (entrati, hanno giocato, poi registrati). Dati da `uso_ospiti`.
