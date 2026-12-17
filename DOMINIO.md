# Trasloco su astrospin.it — 30/31 dicembre 2026

Decisione di Daniele (17/12/2026): nessun cambio visibile prima; trasloco la sera del 30/12, annuncio ai tester
la mattina del 31/12, cuscinetto 3-4/1, lancio 5/1/2027 già su astrospin.it. Il gioco resta su GitHub Pages +
Supabase. Controllo automatico: `bash strumenti/controlla-dominio.sh [dns|sito]` (solo letture).

## Cosa cambia per i giocatori (e perché il messaggio deve dirlo)

- L'origine del sito cambia: **tutti escono dall'account** (la sessione sta nel telefono, legata all'indirizzo) e
  rientrano con email + codice. Account e progressi sono su Supabase: non si perde nulla.
- Icona sulla Home e notifiche vanno rifatte sul nuovo indirizzo. La vecchia icona continua ad aprirsi (il vecchio
  indirizzo rimanda al nuovo) ma esce dall'app e apre il browser.
- Chi gioca **senza account** perde le combo salvate solo nel telefono.
- La Regia chiede di nuovo il codice TOTP sul nuovo indirizzo.

## Stato del DNS al 17/12 (letto da Claude)

| Record | Valore oggi | Il 30/12 |
|---|---|---|
| A @ | 195.110.124.133 (parcheggio Register.it) | **togliere** e mettere i 4 di GitHub |
| CNAME www | astrospin.it | **cambiare** in danittm.github.io |
| MX @ | 10 mail.register.it | non toccare (alias game@, privacy@) |
| TXT @ | spf1 include:spf.webapps.net; brevo-code | non toccare |
| CNAME brevo1/brevo2._domainkey | Brevo DKIM | non toccare (email di accesso) |
| TXT _dmarc | DMARC Brevo | non toccare |
| AAAA, CAA | nessuno | lasciare così |

TTL 900 secondi: le modifiche si vedono in 15-60 minuti.

## Prima del 30/12 (nessun effetto sui tester)

1. **Verifica del dominio su GitHub** (Daniele, 5 min, entro il 20/12): GitHub → foto profilo → Settings → Pages →
   Add a domain → astrospin.it; aggiungere su Register.it il record TXT che GitHub mostra; Verify. Impedisce che
   qualcun altro usi il dominio su GitHub e permette di cambiare il DNS prima del repository senza rischi.
2. **Supabase, solo aggiunte** (Daniele, 2 min): Authentication → URL Configuration → Redirect URLs: aggiungere
   `https://astrospin.it/**` e `https://www.astrospin.it/**`. **Lasciare** gli indirizzi github.io. Site URL si cambia il 30/12.
3. **4.0B.5 «preparazione trasloco»** (solo sito, nessuna differenza visibile): link di tornei/sfide e testo WhatsApp
   della Regia seguono l'indirizzo su cui gira il gioco (`sitoBase()`); `sw.js` apre le notifiche sempre sul proprio
   indirizzo e riconosce la finestra del gioco anche su astrospin.it. Prove sul Mac (notifiche-locale, e2e,
   salva-combo), poi online verso il 22/12 col sì di Daniele: una settimana di uso vero prima del trasloco.
4. **Funzioni** (`_shared/notifiche.ts` `SITO`, `notify-turn`): indirizzo astrospin.it preparato nel cantiere,
   pubblicato solo la mattina del 31/12 (serve il Mac). Fino ad allora i link github.io funzionano lo stesso.
5. **Repository privato: NON il 30/12.** Con l'account gratuito GitHub Pages si spegne se il repository diventa
   privato. Se serve privato: GitHub Pro (stesso DNS, nessun trasloco in più), dopo il lancio.

## Sera del 30/12 (Daniele, circa 20 minuti, entro le 22:30)

1. Screenshot della zona DNS su Register.it (copia di sicurezza) mandato nel thread.
2. Register.it, zona DNS di astrospin.it:
   - cancellare A @ 195.110.124.133;
   - aggiungere A @ 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153;
   - CNAME www → `danittm.github.io.`;
   - se attivo, spegnere l'eventuale «redirect/inoltro web» o hosting Register.it sul dominio;
   - non toccare MX, TXT, `_domainkey`, `_dmarc`.
3. Supabase → URL Configuration → Site URL = `https://astrospin.it` (gli altri indirizzi restano).
4. Scrivere «fatto» nel thread: da lì lavora Claude.

## Notte 30-31/12 (Claude, con l'autorizzazione già data)

1. Ogni 20-30 minuti `controlla-dominio.sh dns`. Quando è tutto OK (anche da 1.1.1.1):
2. Commit «trasloco» sul cantiere e poi su `main`: file `CNAME` (astrospin.it), `og:image` su astrospin.it,
   link `tinyurl` di Wiki e guida → https://astrospin.it/, AGENTS.md, NOMI.md, PIANO.md, registro in
   `supabase/PUBBLICAZIONE.md`, Novità in Wiki. Da quel momento github.io rimanda ad astrospin.it.
3. Ogni 30 minuti `controlla-dominio.sh sito` finché il certificato è pronto (di solito entro un'ora).
4. Controllo a vista senza login (Playwright, nessun dato toccato): la pagina si apre, nessun errore CSP,
   Supabase raggiungibile, Wiki, guida, Regia, vetrina.
5. **Paracadute alle 06:30**: se https://astrospin.it non risponde col gioco e certificato valido, Claude annulla il
   commit del `CNAME` su `main` (il gioco torna su github.io in pochi minuti) e lascia il resoconto.
   Il DNS si rimette a posto con calma di giorno.
6. Resoconto nel thread per il risveglio.

## Mattina del 31/12 (Daniele, circa 20 minuti)

1. GitHub → repository → Settings → Pages: spunta «Enforce HTTPS».
2. Prove su iPhone e computer: astrospin.it e www; login con codice; una sfida completa (anche con `@amico`);
   aggiungi alla Home; notifica di prova; vecchia icona → arriva al nuovo indirizzo.
3. Sì alla pubblicazione delle funzioni con `SITO` nuovo (dal Mac, come da `PUBBLICAZIONE.md`).
4. Sì al testo esatto, poi: **Bacheca dalla Regia** (arriva come notifica anche a chi ha ancora la vecchia icona),
   Bacheca WhatsApp, storia Instagram. Bozza:
   «Da oggi Astrospin ha casa sua: astrospin.it 🪐 Apri il gioco dal nuovo indirizzo e rientra con la tua email e
   il codice: account e progressi ci sono tutti. Poi riaggiungilo alla schermata Home, cancella la vecchia icona e
   riattiva le notifiche. Il 5 gennaio lancio ufficiale e Torneo di Lancio per i beta tester.»
5. Link: bio Instagram, descrizioni community WhatsApp, vetrina. tinyurl.com/3w72cu6k continua a funzionare
   (porta a github.io che rimanda al nuovo); cambiarlo solo se l'account tinyurl lo permette.

## Cuscinetto 3-4/1

- `controlla-dominio.sh` tutto OK, nessuna segnalazione.
- **Notifiche doppie**: chi ha riattivato le notifiche sul nuovo indirizzo e ha ancora la vecchia icona le riceve
  due volte. Col sì di Daniele (e copia della tabella prima) si cancellano le iscrizioni push create prima del
  trasloco, solo per chi ne ha già una nuova. Chi non ha ancora riattivato continua a riceverle sulla vecchia.
- Controllare su Brevo e Supabase che le email di accesso del 31/12 siano partite tutte (molti rientri insieme).

## Annullare

- Prima dell'annuncio: togliere `CNAME` da `main` (git revert), rimettere A @ 195.110.124.133 e CNAME www → astrospin.it
  dallo screenshot. Il gioco torna su github.io; nessun dato perso.
- Dopo l'annuncio: non tornare indietro salvo gioco irraggiungibile; correggere in avanti.
