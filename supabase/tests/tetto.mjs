// Tetto del giorno (scelta di Daniele del 19/12): si gioca quanto si vuole, ma oltre le prime 10 partite del giorno
// niente XP e oltre 6 stelle al giorno niente stelle. Prima del 19/12/2026 contava solo la partecipazione. Solo motore.
// Uso: node supabase/tests/tetto.mjs
import { ok, fine } from "./aiuto.mjs";
import { xpDettaglio, xpFromGames, cieloStelle } from "../functions/_shared/motore.js";
const giorno = (day, n, won = true) => Array.from({ length: n }, (_, i) => ({ id: day + i, day, at: day + "T10:" + String(i).padStart(2, "0") + ":00Z", won, mine: 4, opp: 2, target: 4, altro: "bot" + (i % 12) }));
const oggi = xpDettaglio(giorno("2026-12-20", 15));
ok("prime 10 vittorie: 1 + 10 + 6 XP ciascuna", oggi.slice(0, 10).every((r) => r.tot === 17), oggi.slice(0, 10).map((r) => r.tot));
ok("dall'11ª partita: 0 XP e segnata oltre il tetto", oggi.slice(10).every((r) => r.tot === 0 && r.tetto), oggi.slice(10).map((r) => r.tot));
ok("in tutto 170 XP", xpFromGames(giorno("2026-12-20", 15)).xp === 170);
ok("il giorno dopo si riparte", xpDettaglio(giorno("2026-12-21", 1))[0].tot === 17);
const prima = xpDettaglio(giorno("2026-12-18", 12));
ok("prima del 19/12: le vittorie oltre la 10ª contano ancora (solo la partecipazione no)", prima[11].tot === 16 && !prima[11].tetto, prima[11]);
ok("stelle: al massimo 6 al giorno anche con 15 partite", cieloStelle(giorno("2026-12-20", 15)) <= 6 + 3 + 3, cieloStelle(giorno("2026-12-20", 15)));
fine();
