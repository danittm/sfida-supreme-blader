# Sistema dei nomi

Deciso da Daniele il 14/12/2026. I nomi non si inventano uno a uno: nascono da una regola. Cambiano solo i nomi mostrati:
id, statistiche e combo salvate restano validi. Le liste dei nomi liberi stanno in `supabase/functions/_shared/nomi.js`:
la Regia le usa per proporre il nome di ogni pezzo nuovo e il server rifiuta i doppioni.

| Pezzo | Regola | Oggi |
|---|---|---|
| **Lama** | corpo celeste, in scala di peso dentro il suo tipo: più pesa, più è grande | Attacco: Meteora 33 g, Cometa 34, Supernova 35 · Difesa: Luna 34, Titano 36 (premio: Nettuno 37) · Stamina: Nebulosa 32 |
| **Orbita** (nel codice `ratchet`) | «Orbita [Bassa, Media o Alta] [denti]» | Orbita Bassa 3, Bassa 4, Media 5, Alta 9 (premio: Media 7) |
| **Punta** | elemento o fenomeno naturale, una parola | Fiamma, Fulmine, Aria, Acqua, Terra, Luce (premio: Vortice) |
| **Skin** | nome della Lama più un tema | Cometa Pioniere, Supernova Natale, Titano Galassia |
| **Combo** | «[Punta] di [Lama]»; con una skin si usa il nome della Lama | Fiamma di Supernova |

Gioco e colpi finali (deciso il 14/12/2026, al posto di nomi troppo vicini a un gioco in commercio):
- **Gioco:** Astrospin Universe (era Sfida Supreme Blader). **Giocatori:** Custodi (erano Blader).
- **Leghe = popoli**, scritti sempre col tipo: **Ardax · Attacco** (da ardere), **Petrax · Difesa** (da pietra), **Eonax · Stamina** (da eone).
  Solo le Leghe: trottole e combo restano di tipo Attacco, Difesa o Stamina. Nel gioco una riga per popolo, la storia intera in Wiki e vetrina.
- **Colpi finali**, con il tipo salvato nelle partite che non cambia: `spin` Ultimo giro (1 punto), `over` Fuori orbita (2),
  `burst` Esplosione (2), `xtreme` Big Bang (3). Il nome si ricava sempre dal tipo (`finNome`), mai da quello salvato.
- Indirizzo: https://astrospin.it/ dal 23/12/2026. Repository e cartella restano `sfida-supreme-blader`.

Scale, dal più piccolo al più grande:
- **Attacco:** Meteora, Cometa, Nova, Supernova, Pulsar, Quasar
- **Difesa:** Luna, Titano, Nettuno, Saturno, Giove
- **Stamina:** Nebulosa, Costellazione, Ammasso, Superammasso

Vincoli: nomi che un bambino di 10 anni sa dire, una o due parole (l'Orbita ha la sua formula); mai nomi, sigle o marchi
di prodotti veri; mai lo stesso nome due volte nella stessa categoria; accanto al nome si vede sempre il tipo.

Rimandato al 2 febbraio 2027: l'«Atlante dei mondi», dove ogni combo giocata la prima volta risulta scoperta
(«Mondo Fiamma di Supernova»), con il conteggio per tipo.
