# Sfida Supreme Blader: piano delle versioni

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
| 16 dicembre, 00:15 | Esce la 4.0B (anticipata dal 22, su richiesta di Daniele) |
| 25 dicembre – 4 gennaio | Torneo di Natale come prova vera: solo correzioni |
| 5 gennaio 2027 | Lancio della 4.0 stabile, XP da zero |

**Lancio del 5 gennaio (decisioni di Daniele del 15/12):**
- passaggio a **astrospin.it** solo al lancio (gioco e vetrina; cambiare gli indirizzi elencati in `AGENTS.md`/`IDEE.md`);
- quando si passa al dominio, **repository GitHub privato**. Attenzione: con un account gratuito GitHub Pages non pubblica da un
  repository privato; servono GitHub Pro (a pagamento) oppure un altro servizio gratuito che pubblica da repository privati
  (per esempio Cloudflare Pages). Da scegliere prima del lancio;
- strategia per avvisare bene tutti i giocatori (campanella, email, link vecchio che porta al nuovo) e uscita sui social;
- app **Android** sul Play Store se conviene (iscrizione da sviluppatore: 25 dollari una volta sola); **iPhone** resta come ora,
  aggiunto alla Home dal browser, finché non si superano alcune centinaia di giocatori attivi e non è chiaro il modello di business.

## Dentro la 4.0B

Costruito tutto nel cantiere il 14/12, su richiesta di Daniele: lo prova e **entro mercoledì 16 dice cosa entra e cosa no**.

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

Dopo il lancio: classifiche per zona, albo d'oro, torneo della settimana, sfide tra club, risponditore, contenuti a pagamento.

## Due versioni, un solo progetto (niente fork)

- **Online** = ramo `main`: quella stabile. Ogni push su `main` pubblica.
- **Cantiere** = ramo `cantiere`: quella nuova, con database e giocatori finti sul Mac. All'uscita si unisce a `main`.
- Una correzione urgente si fa su `main` e poi si riporta nel cantiere.
- Daniele apre il cantiere dall'iPhone con Tailscale (`python3 strumenti/cantiere.py`, con il Mac acceso e
  `supabase start` fatto). Il NAS non serve. Dal cantiere non si possono provare le notifiche sul telefono:
  richiedono un indirizzo https. `supabase db reset --local` cancella anche i dati del cantiere: non farlo nei giorni di prova.
- Per finire una partita vera da soli: `node strumenti/amico.mjs` accende **@amico**, un giocatore finto che accetta le sfide e gioca da solo.
