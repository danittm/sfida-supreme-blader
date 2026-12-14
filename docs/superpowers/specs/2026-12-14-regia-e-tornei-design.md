# Regia del gioco e tornei programmati: progetto

14/12/2026. Stato: **da approvare da Daniele**. Nessun codice scritto, nulla online.
Mockup: https://claude.ai/artifact/XSKEzRpMvEfvGNwg1yZVJT

## 1. A cosa serve
Daniele vuole controllare da iPhone giocatori, partite, tornei, club e regole del gioco, e far
crescere la partecipazione: invitare tutti insieme a un torneo, riservarne uno a un club,
annunciarlo in anticipo. Primo caso vero: **Torneo di Natale**, iscrizioni fino al 24/12, via il 25/12.

Riesce se: un torneo annunciato parte e va avanti da solo; un invito di massa compare dove i
giocatori già guardano gli inviti; ogni azione della regia resta scritta.
Fallisce se: si rompe una partita in corso, un dato di un minore diventa visibile ad altri, o il
gioco chiede passaggi in più a chi gioca.

## 2. Cosa succede oggi (verificato nel codice, versione 2.9)
- Il torneo parte e passa di turno **solo quando qualcuno ha la pagina aperta**: i turni successivi li crea
  il browser dell'organizzatore (`onlMaybeProgress`). Il 25 dicembre nessuno lo farebbe partire.
- Un turno finisce quando **tutte** le partite sono finite. Un solo giocatore che sparisce blocca tutti.
- Al numero massimo di iscritti il torneo **parte subito** (`renderOnlineRoom`): con una data futura non deve.
- Posti massimi e data non sono controllati dal database, solo dal browser.
- Chi crea il torneo è sempre iscritto come giocatore. Limite: 4-32 giocatori.
- Gli inviti sono righe di `tournament_invites`; notifica con `notify-turn`, che porta alla scheda Inviti.
- Le partite contro il computer e sullo stesso telefono non arrivano al server.

## 3. Strade valutate
**Pannello.** A: pagina `regia.html` nel sito + funzione server `regia`. B: pannello Supabase. C: servizio
esterno. **Scelta di Daniele: A**; B è scomodo da telefono e rischioso, C porta dati di minori a terzi.

**Avvio e turni dei tornei.** A: funzione server `torneo`, svegliata ogni 5 minuti dal database e anche da
chi apre il gioco. B: solo SQL nel database. C: lasciare tutto al browser. **Proposta: A**; C non può
rispettare una data, B obbliga a riscrivere in SQL gli accoppiamenti e non manda notifiche.

**Torneo di club.** A: si crea solo dalla pagina del club. B: solo opzione nei Tornei. C: un unico modulo nei
Tornei con «Chi può partecipare», più un pulsante nella pagina del club che lo apre già impostato.
**Proposta: C**: un modulo solo da mantenere, due porte per trovarlo.

## 4. Tornei: come funzioneranno
### Modulo «Crea un torneo» (dal «+», come oggi)
1. Nome e posti, come oggi.
2. **Chi può partecipare:** «Chi ha invito o codice» (come oggi) oppure «Solo un mio club».
   Vede questa scelta solo chi è proprietario di un club.
3. **Quando inizia:** «Quando decido io» (come oggi) oppure «In una data». Con la data compaiono:
   *Iscrizioni fino al* (giorno e ora, di base le 23:59) e *Inizio* (giorno e ora, di base le 10:00).
4. **Tempo per ogni turno:** nessun limite, 1, 2 o 3 giorni. Con una data parte da 2 giorni.
5. Solo per i tornei di club: «Invita subito tutti i membri», acceso.

Chi non tocca le novità crea un torneo identico a quello di oggi.

### Regole
- Chiusura iscrizioni sempre nel futuro e mai dopo l'inizio. Inizio entro 90 giorni. Ora italiana.
- Le date si cambiano finché il torneo non è partito; gli iscritti ricevono un avviso.
- Se i posti finiscono, un torneo con data **aspetta la data**; le iscrizioni risultano «al completo».
- Alla chiusura non entra più nessuno: né con codice, né da invito. Gli inviti in attesa si chiudono al via.
- All'ora d'inizio parte da solo con almeno 4 iscritti. Se sono meno **non parte**: le iscrizioni restano
  chiuse e l'organizzatore riceve un avviso per spostare le date o eliminare il torneo.
- Il giorno prima, chi è iscritto riceve «Domani si comincia».
- **Turno scaduto:** passa chi è avanti nei punti; a pari punti chi ha già fatto la sua mossa; se non basta, chi
  è meglio in classifica (al primo turno, chi si è iscritto prima). La partita è segnata «a tavolino» e non dà XP.
  Promemoria 12 ore prima a chi deve ancora giocare.
- Durata massima con 2 giorni a turno: fino a 8 iscritti 10 giorni, fino a 16 14 giorni, fino a 32 18 giorni.
- **Club:** si controlla l'appartenenza all'iscrizione. Chi lascia il club dopo resta iscritto. I membri trovano
  il torneo nella pagina del club e possono entrare anche senza invito. Lo crea solo il proprietario.

### Invito in blocco
- Crea un invito vero per ogni destinatario: compare in Tornei → Inviti, con Accetta e Rifiuta come oggi.
- La scheda dell'invito mostra anche «Iscrizioni fino al…», «Si comincia il…» e, se serve, il club.
- Salta chi è già iscritto, chi ha già un invito e **chi ha già rifiutato**. Si può ripetere senza doppioni.
- Una sola notifica a testa; chi le ha spente vede l'invito e il numero nella barra della Home.
- **Tutti i giocatori:** solo dalla regia, per un torneo ufficiale. **Tutti i membri:** il proprietario del club.
- Posti limitati: entra chi accetta prima. L'invito lo dice («Posti: 12 su 32»); a posti finiti l'invito si chiude.
- Torneo ufficiale: organizzato dal profilo di Daniele, con etichetta «Ufficiale». Daniele sceglie se giocare.

## 5. Regia
Cinque voci come nel mockup. Pagina non collegata dal gioco, vuota per chi non è amministratore.
- **Oggi:** iscritti, attivi in 7 giorni, partite finite, cose da guardare, registro, ultimo passaggio del controllo automatico.
- **Giocatori:** ricerca, scheda, cambio nome, correzione XP, sospensione 1/7/30 giorni, eliminazione.
- **Partite:** duelli e partite (sollecita, assegna vittoria, annulla), tornei (crea ufficiale, invita tutti, sposta date,
  togli un iscritto, avvia, elimina), club (vedi, sciogli).
- **Gioco:** interruttori, regole, valori dei pezzi con bozza, prova di equilibrio, pubblicazione e ritorno indietro.
- **Avvisi:** bacheca nel gioco e, se scelto, notifica; a tutti, ai fermi da 7 giorni o a un club.

Regole:
- Età e comune coperti; aprirli lascia una riga nel registro. L'email non si mostra.
- Annullabili: nome, XP, sospensione, interruttori, valori. Non annullabili, con conferma: eliminazioni,
  inviti e avvisi già inviati, vittoria assegnata in un torneo che è già andato avanti.
- **Sospeso:** entra e legge il motivo e la data; non crea, non accetta, non gioca.
- **Eliminare:** via account, email, età, comune, notifiche e appartenenza ai club; le partite giocate restano
  con «Giocatore eliminato». I suoi club passano al membro più anziano, o si sciolgono se vuoti.
- **Manutenzione:** blocca i nuovi ingressi, non la regia. Nessuna partita viene persa; le scadenze dei turni si allungano.
- **Pezzi e regole:** i nuovi valori valgono per le partite create dopo. Ogni partita tiene la sua versione.

## 6. Come è fatto
### Dati (solo aggiunte, tutte con valore neutro per i tornei esistenti)
- `tournaments`: `iscrizioni_fino`, `inizio_il`, `club_id`, `ore_turno`, `turno_scade`, `ufficiale`.
- `matches`: `a_tavolino`. `matches` e `duels`: `regole_versione`.
- Nuove: `amministratori`, `registro_regia`, `sospensioni`, `xp_correzioni`, `impostazioni`,
  `versioni_gioco`, `bacheca`, `bacheca_letti`. RLS attiva ovunque; `anon` nessun permesso; `service_role` con grant esplicito.
  Leggibili dai giocatori: impostazioni, versioni pubblicate, bacheca a loro destinata, la propria sospensione, correzioni XP
  (servono per le classifiche, senza il motivo).

### Controlli nel database
- Guardia sull'iscrizione: posti (con blocco sulla riga del torneo, contro due ingressi insieme), chiusura, club, sospensione.
- Guardia sui tornei: il browser non può far partire un torneo con data, né cambiare club o `ufficiale`.
  Protegge anche da chi ha ancora aperta la versione vecchia del gioco.

### Funzioni server
- **`torneo`**: crea, invita in blocco, avvia, avanza, chiude i turni scaduti. Accoppiamenti uguali a oggi, spostati dal sito
  in un solo posto. Ripetibile senza danni: prima prende il turno, poi crea le partite, e recupera un turno rimasto senza partite.
- **`regia`**: ogni richiesta verifica login, presenza in `amministratori` e **secondo codice** (app di codici); poi agisce
  e scrive nel registro.
- **`notify-turn`**: resta per le notifiche di oggi. L'invio passa a un pezzo comune, usato dalle tre funzioni.
- **Sveglia:** `pg_cron` + `pg_net` ogni 5 minuti chiamano `torneo` con un segreto custodito nel Vault. Se la sveglia si
  ferma, la stessa verifica parte da chi apre il gioco, e la regia lo segnala.
- **Motore:** i valori dei pezzi diventano un dato passato al motore; quelli di oggi restano come versione 1 di riserva nel codice.

## 7. Ordine dei lavori
Ogni lotto è provato in locale, pubblicato da solo e annullabile. Il gioco online resta giocabile tra un lotto e l'altro.
1. **Tornei:** date, club, turni con scadenza, avvio e turni dal server, invito dei membri. Versione 3.0.
2. **Regia di base:** accesso, Oggi, registro, torneo ufficiale con invito a tutti. *Serve per Natale insieme al lotto 1.*
3. **Giocatori, partite e club** nella regia, sospensioni, correzioni XP.
4. **Interruttori, avvisi e bacheca.**
5. **Pezzi e regole** con prova di equilibrio e versioni.

**Natale:** per lasciare qualche giorno alle iscrizioni, i lotti 1 e 2 devono essere online entro sabato 19/12.
Se non sono pronti e provati, il torneo si crea come oggi e si avvia a mano: meglio che pubblicare di fretta.

## 8. Prove prima di ogni pubblicazione
- Tutti i test esistenti di `AGENTS.md`, più copia di sicurezza del database online.
- Torneo completo con orologio finto a 4, 5, 8, 9, 17 e 32 giocatori; confronto degli accoppiamenti con quelli di oggi.
- Due sveglie insieme, turno interrotto a metà, posti finiti con due ingressi insieme, meno di 4 iscritti, cambio di data.
- Torneo già iniziato con la versione vecchia che continua con la nuova; pagina vecchia aperta sul torneo nuovo.
- Sicurezza, sempre in coppia «estraneo non può / chi deve può»: torneo di club, invito in blocco, ogni azione della regia.
- Invito in blocco ripetuto: nessun doppione, nessuna seconda notifica.
- Lotto 5: con i valori attuali, stesse battle di oggi a parità di dati.
- Wiki, guida e `GRAFICA.md` aggiornati nello stesso commit. Ogni passo online con l'ok di Daniele (`AGENTS.md`).

## 9. Fuori da questo progetto
Lista d'attesa, più di 32 giocatori, tornei ripetuti ogni settimana, chat, premi, inviti WhatsApp, più amministratori
(la tabella li permette, i permessi diversi no).

## 10. Scelte mie, da confermare
1. Regia solo per Daniele. 2. Torneo di club creato solo dal proprietario. 3. Due giorni a turno per i tornei con data.
4. Chi ha rifiutato non viene reinvitato. 5. Sotto i 4 iscritti il torneo non parte e decide l'organizzatore.
6. Vittoria a tavolino senza XP.
