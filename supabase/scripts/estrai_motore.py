#!/usr/bin/env python3
"""Copia il motore della battaglia da index.html nella funzione server.

Le regole del gioco stanno in UN solo posto: index.html. Questo script ne
estrae catalogo e funzioni di calcolo e scrive
supabase/functions/_shared/motore.js, usato dalla funzione "gioca".

Uso:  python3 supabase/scripts/estrai_motore.py          (scrive il file)
      python3 supabase/scripts/estrai_motore.py --check  (errore se non aggiornato)
Va rilanciato ogni volta che cambiano le regole della battaglia in index.html.
"""
import re
import sys
from pathlib import Path

RADICE = Path(__file__).resolve().parents[2]
SORGENTE = RADICE / "index.html"
DESTINAZIONE = RADICE / "supabase" / "functions" / "_shared" / "motore.js"

VARIABILI = ["TYPES", "PARTS", "PARTS_EXTRA", "REGOLE", "POTERI", "CIELO"]
FUNZIONI = [
    "regolaDi", "regolaMod", "pezzoBase", "partById", "pezzoDaPremio", "caricaPezziExtra", "potereMod", "partDisplayName", "beyStats", "validLega", "legaModifier",
    "validTattica", "tatticaUrti", "tatticaModifier",
    "beyComboBase", "comboNorm", "weightNorm", "beyMissing", "deckProblems", "capitanaManca",
    "validateDeck", "cloneDeck", "unwrapDeck", "computeDeckBattle", "deckFinish",
    "onlineBeyForBattle", "deckDopoVeto", "randomLuck", "scoreLaunch",
    "valoreValido", "applicaValori",
    "xpThreshold", "xpLevelInfo", "xpDayKey", "gamesOfPlayer", "xpDettaglio", "xpFromGames",
    "cieloGiorno", "fiammaBonus", "missioniGiorno", "missioniConto", "popoloFatta", "missioniStato", "cieloDettaglio", "cieloStelle", "percorsoStelle", "cieloStato", "premiMeritati", "premiDelDeck",
]
ESPORTA = ["PARTS", "TYPES", "beyStats", "validateDeck", "capitanaManca", "unwrapDeck", "computeDeckBattle",
           "onlineBeyForBattle", "randomLuck", "scoreLaunch", "validLega",
           "validTattica", "tatticaUrti", "tatticaModifier",
           "PARTS_BASE", "POTERI", "pezzoDaPremio", "caricaPezziExtra", "potereMod", "valoreValido", "applicaValori", "xpLevelInfo", "gamesOfPlayer", "xpFromGames", "xpDettaglio", "premiMeritati", "premiDelDeck", "CIELO", "cieloDettaglio", "cieloStelle", "percorsoStelle", "cieloStato", "missioniGiorno", "missioniStato", "REGOLE", "regolaDi", "deckDopoVeto"]


def blocco_graffe(testo, inizio):
    """Dal primo '{' dopo inizio fino alla '}' che lo chiude (salta stringhe e commenti)."""
    i = testo.index("{", inizio)
    livello, n = 0, len(testo)
    while i < n:
        c = testo[i]
        if c in "\"'":
            j = i + 1
            while testo[j] != c:
                j += 2 if testo[j] == "\\" else 1
            i = j
        elif testo.startswith("//", i):
            i = testo.index("\n", i)
        elif testo.startswith("/*", i):
            i = testo.index("*/", i) + 1
        elif c == "{":
            livello += 1
        elif c == "}":
            livello -= 1
            if livello == 0:
                return i + 1
        i += 1
    raise ValueError("graffa non chiusa")


def estrai(testo):
    pezzi = []
    for nome in VARIABILI:
        m = re.search(r"\n  var %s = \{" % nome, testo)
        if not m:
            raise SystemExit("Non trovo 'var %s' in index.html" % nome)
        fine = blocco_graffe(testo, m.start())
        pezzi.append(testo[m.start() + 1:fine].strip() + ";")
    for nome in FUNZIONI:
        m = re.search(r"\n  function %s\(" % nome, testo)
        if not m:
            raise SystemExit("Non trovo 'function %s' in index.html" % nome)
        fine = blocco_graffe(testo, m.start())
        pezzi.append(testo[m.start() + 1:fine].strip())
    # Minimi e massimi calcolati dal catalogo (variabili COMBO_* e ricalcolaLimiti)
    m = re.search(r"\n  var COMBO_MIN, .*?\n", testo)
    if not m:
        raise SystemExit("Non trovo le variabili COMBO_MIN in index.html")
    pezzi.append(m.group(0).strip())
    inizio = testo.index("\n  function ricalcolaLimiti(")
    pezzi.append(testo[inizio + 1:blocco_graffe(testo, inizio)].strip())
    pezzi.append("var PARTS_BASE = JSON.parse(JSON.stringify(PARTS));\nricalcolaLimiti();")
    return pezzi


def genera():
    testo = SORGENTE.read_text(encoding="utf-8")
    corpo = "\n\n".join(estrai(testo))
    return (
        "// GENERATO da supabase/scripts/estrai_motore.py a partire da index.html.\n"
        "// NON modificare a mano: cambia le regole in index.html e rilancia lo script.\n"
        "/* eslint-disable */\n"
        + corpo
        + "\n\nexport { " + ", ".join(ESPORTA) + " };\n"
    )


if __name__ == "__main__":
    nuovo = genera()
    if "--check" in sys.argv:
        attuale = DESTINAZIONE.read_text(encoding="utf-8") if DESTINAZIONE.exists() else ""
        if attuale != nuovo:
            print("motore.js NON è allineato a index.html: rilancia supabase/scripts/estrai_motore.py")
            sys.exit(1)
        print("motore.js allineato a index.html")
    else:
        DESTINAZIONE.parent.mkdir(parents=True, exist_ok=True)
        DESTINAZIONE.write_text(nuovo, encoding="utf-8")
        print("Scritto", DESTINAZIONE.relative_to(RADICE))
