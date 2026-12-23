# Trasloco su astrospin.it — anticipato al 23 dicembre 2026

**FATTO il 23/12: online alle 7:04 (4.1.2), Enforce HTTPS alle 7:18, funzioni alle 7:21, annuncio approvato alle 7:24. Resta la pulizia delle notifiche doppie dal 3/1.**

**23/12 alle 6:32 Daniele ha chiesto di anticipare il trasloco ad oggi** («se è tutto pronto lo fai e lo testi»): prima del
Torneo di Natale (25/12), non in mezzo. Gli orari qui sotto («sera del 30/12», «notte», «mattina del 31/12») valgono come
fasi: DNS → controllo → `CNAME` su `main` → certificato → Enforce HTTPS → funzioni → annuncio. Paracadute: se dopo 2 ore
dal `CNAME` https://astrospin.it non apre il gioco con certificato valido, si annulla il commit su `main`.

Decisione di Daniele (17/12/2026): nessun cambio visibile prima; trasloco la sera del 30/12, annuncio ai tester
la mattina del 31/12, cuscinetto 3-4/1, lancio 5/1/2027 già su astrospin.it. Il gioco resta su GitHub Pages +
Supabase. Controllo automatico: `bash strumenti/controlla-dominio.sh [dns|sito]` (solo letture).

## Cosa cambia per i giocatori (e perché il messaggio deve dirlo)

- L'origine del sito cambia: **tutti escono dall'account** (la sessione sta nel telefono, legata all'indirizzo) e
  rientrano con email + codice. Account e progressi sono su Supabase: non si perde nulla.
- Icona sulla Home e notifiche vanno rifatte sul nuovo indirizzo. La vecchia icona continua ad aprirsi (il vecchio
  indirizzo rimanda al nuovo) ma esce dall'app e apre il browser.
- Chi gioca **senza account** («Gioca subito», dalla 4.1) perde i progressi salvati solo nel telefono; tutti ritrovano
  da rifare piccole scelte locali (lingua, guide già viste).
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

## Prima del 30/12: FATTO il 23/12, non rifare

1. ✅ **Dominio verificato su GitHub** (account danittm, impostazioni Pages dell'**account**, non del repository). Su Register.it
   è stato aggiunto solo il record TXT `_github-pages-challenge-danittm.astrospin.it` = `06fbee3d035b98436f88ba72b48aec`
   (TTL 3600), visto anche nel DNS pubblico il 23/12. **Questo TXT non si cancella mai, nemmeno tornando indietro.**
   Nessun dominio personalizzato nel repository fino al 30/12.
2. ✅ **Supabase, Redirect URLs**: 4 in totale, già verificati: `https://astrospin.it/**`, `https://www.astrospin.it/**`,
   `danittm.github.io/sfida-supreme-blader/` e lo spazio Muse. Non riaggiungerli il 30/12.
   **Site URL** oggi è ancora l'indirizzo dello spazio Muse, di proposito; si cambia solo il 30/12 sera.
   Effetto oggi per i giocatori: nessuno. L'email del codice (`supabase/templates/codice.html`) contiene solo `{{ .Token }}`,
   nessun link; il gioco manda come rientro l'indirizzo della pagina (`onlRedirectUrl`), e il Site URL servirebbe solo per
   link nelle email, che non ci sono. Quindi non conviene cambiarlo prima.
3. ✅ **Preparazione nel gioco**, online dalla 4.0 (18/12): i link di tornei, sfide, «Condividi il risultato» e il testo
   WhatsApp della Regia seguono l'indirizzo su cui gira il gioco (`sitoBase()` in `index.html`, `waT` in `regia.js`);
   `sw.js` apre le notifiche sempre sul proprio indirizzo e riconosce la finestra del gioco anche su astrospin.it.
   Ricontrollato sul codice della 4.1 (23/12): restano su github.io solo `og:image` (si cambia nel commit del trasloco) e le
   funzioni (punto 4).
4. **Funzioni** (`_shared/notifiche.ts` `SITO`, `notify-turn`): indirizzo astrospin.it da pubblicare la mattina del 31/12
   (serve il Mac). Fino ad allora i link github.io funzionano lo stesso.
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
3. Supabase → URL Configuration → Site URL = `https://astrospin.it` (oggi è lo spazio Muse). Redirect URLs già a posto:
   non toccarli.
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
  dallo screenshot. Il gioco torna su github.io; nessun dato perso. **Il TXT `_github-pages-challenge-danittm` resta.**
  Il Site URL può restare `https://astrospin.it` (le email non hanno link) o tornare allo spazio Muse: indifferente.
- Dopo l'annuncio: non tornare indietro salvo gioco irraggiungibile; correggere in avanti.
