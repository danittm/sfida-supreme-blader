---
name: rifinire-schermate
description: Linee guida per criticare e rifinire le schermate del gioco (gerarchia, layout, movimento, testi, primo avvio). Da usare prima di toccare l'aspetto di index.html.
---

# Rifinire le schermate

Estratto delle sole linee guida di «impeccable» (pbakaus/impeccable, commit b6ac55d, licenza Apache 2.0, in `LICENSE`).
Il programma originale **non è incluso**: scaricava un eseguibile. Nei file di `reference/` ignora ogni comando
`.claude/skills/impeccable/scripts/...`, ogni richiamo a file non presenti e ogni richiesta di lanciare revisori:
le verifiche si fanno con Playwright e con le prove in `supabase/tests/`.

## Ordine di precedenza

1. `GRAFICA.md` (scelte di Daniele), `NOMI.md`, `AGENTS.md`.
2. Queste linee guida. Dove contraddicono una scelta già fatta (emoji, scritta blu sopra il titolo, barre colorate a lato) vale la scelta di Daniele.

## Cosa leggere

| Lavoro | File |
|---|---|
| Sempre, prima di una modifica visiva | `reference/craft-floor.md` |
| Movimento, battle, transizioni | `reference/animate.md` (con la skill `game-feel`) |
| Momenti che meritano una festa | `reference/delight.md` |
| Primo avvio, pagine vuote | `reference/onboard.md` |
| Spazi, ordine di lettura | `reference/layout.md` |
| Testi e messaggi | `reference/clarify.md` |
| Passata finale | `reference/polish.md` |

## Verifica

Foto prima e dopo a 390×797 e 375×667, tema chiaro e scuro, e con «riduci movimento». Una sola animazione importante per schermata.
