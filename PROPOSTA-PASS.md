# Proposta: pass estetico e pacchetti di skin

> **Decisione di Daniele del 19/12:** si vende **con le stelle** (fatto nel cantiere: Negozio del cielo, `LOGICHE.md` 4 bis);
> in futuro **pacchetti di stelle** a soldi veri. Per quelli valgono le regole qui sotto: acquisti spenti finché un adulto non li
> accende, prezzo in euro chiaro, tetto al mese, niente offerte a tempo, e un consulente prima di vendere. Attenzione: comprare
> stelle con soldi veri è proprio il caso che le autorità europee guardano di più quando ci sono bambini.

Fase 2, punto 8. Solo proposta scritta, **niente codice**: da decidere con Daniele (19/12/2026).

## L'idea in breve

- Si compra **solo l'aspetto**: skin delle Lame, cornici dell'immagine, colori della telecronaca. Nessun vantaggio in partita.
  Le skin hanno gli stessi valori della Lama di base, come oggi «Cometa Pioniere» e «Prima Scintilla».
- **Pass della stagione** con due strade sulla stessa mappa del cielo che c'è già:
  - **Gratis per tutti**: i premi di oggi, che si sbloccano con le stelle.
  - **Sostenitore**: un prezzo fisso in euro, una volta a stagione. Aggiunge una skin in più a ogni capitolo.
    Vale anche indietro: chi lo compra tardi prende subito quello che ha già raggiunto. Quello che si sblocca resta per sempre.
- **Pacchetti di skin**: 2 o 3 skin a tema (per esempio «Natale»), con contenuto e prezzo in euro mostrati prima.
- **Mai**: casse o buste a sorpresa, monete del gioco, offerte a tempo, conti alla rovescia, «solo per oggi», avvisi che
  spingono a comprare.

## Acquisti solo con un adulto

I giocatori possono essere bambini, quindi:

- Gli acquisti partono **spenti per tutti**. Li accende un adulto da una pagina «Per i genitori», con la **sua** email
  e un codice che arriva a quell'email (come l'accesso di oggi, niente password).
- Ogni acquisto lo conferma l'adulto: gli arriva un'email con il riepilogo e il pagamento si fa da lì, con un sistema di
  pagamento esterno (per esempio Stripe Checkout). Il bambino non vede né scrive mai dati di pagamento.
- L'adulto sceglie un **tetto al mese** (proposta: 10 €) e riceve la ricevuta. Può spegnere gli acquisti in ogni momento.
- Nel gioco il bambino vede solo «Chiedi a un adulto». Non vede prezzi in rilievo, non ha pulsanti «Compra» e non riceve
  promemoria.

## Prezzi (da decidere)

| Cosa | Proposta |
|---|---|
| Pass Sostenitore (una stagione) | 3,99 € |
| Pacchetto di 3 skin | 2,99 € |
| Skin singola | non in vendita: solo pass, pacchetti e premi gratis |

I prezzi si mostrano sempre in euro, IVA compresa.

## Regole da rispettare

- Le autorità europee per i consumatori (rete CPC) hanno pubblicato a marzo 2025 dei principi sulle valute dei giochi e
  sugli acquisti dei bambini. Chiedono prezzi chiari in denaro vero, niente pressioni, attenzione ai minori e controlli
  dei genitori. Per questo qui non c'è nessuna moneta del gioco e nessuna offerta a tempo.
  Fonti: [Commissione europea](https://commission.europa.eu/live-work-travel-eu/consumer-rights-and-complaints/enforcement-consumer-protection/coordinated-actions/social-media-online-games-and-search-engines_en),
  [sintesi di Reed Smith](https://www.reedsmith.com/articles/qas-on-the-eu-consumer-protection-authorities-joint-guidance-paper/).
- Da verificare con un consulente prima di vendere qualsiasi cosa:
  - IVA sui contenuti digitali e ricevute.
  - Diritto di recesso di 14 giorni per i contenuti digitali e come lo si rinuncia.
  - Termini di vendita.
  - Privacy dell'email dell'adulto.
  - Età minima per avere l'account.

## Come si farebbe (solo descrizione)

- Una tabella degli adulti collegati all'account (email verificata, tetto, acquisti accesi o spenti), leggibile solo dal
  giocatore e mai dagli altri. RLS come ovunque.
- Una tabella degli acquisti scritta solo dal server, quando il sistema di pagamento conferma (webhook in una funzione).
- Le skin comprate finiscono in `premi_presi` come le altre, quindi il resto del gioco non cambia.
- In regia: catalogo di pass e pacchetti, interruttore generale «vendite spente», elenco dei rimborsi.
- Prove come per ogni funzione:
  - Casi in `sicurezza.sql`: «il bambino NON compra», «estraneo NON vede gli acquisti».
  - Pagamenti in modalità di prova.
  - Foto a 375 px.

## Decisioni per Daniele

1. Pass e pacchetti, solo pass o niente vendite per ora?
2. Prezzi e tetto al mese.
3. Quando: non prima che la stagione vera sia partita (5/1) e che un consulente abbia guardato le regole.
4. Quali skin: servono le immagini, una per Lama, nello stile di quelle di oggi.
