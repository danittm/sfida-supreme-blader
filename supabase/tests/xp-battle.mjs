// Gli XP nascono solo dalle battle vinte (decisione di Daniele dell'1/1/2027): partita persa = 1 XP per battle vinta,
// 0 se nessuna; partita vinta come prima. Solo motore, non serve il database.
// Uso: node supabase/tests/xp-battle.mjs
import { readFileSync } from "node:fs";
import { gamesOfPlayer, xpFromGames } from "../functions/_shared/motore.js";
let pass = 0, fail = 0;
const ok = (nome, cond) => { if (cond) pass++; else fail++; console.log((cond ? "PASS " : "FAIL ") + nome); };
const b = (chi, pts = 1) => ({ winner: chi, finish: { pts } });
const gioco = (i, battles, sa, sb, extra = {}) => ({ id: "p" + i, created_at: `2027-01-06T10:${String(i).padStart(2, "0")}:00Z`, challenger_id: "io", opponent_id: "altro",
  target: 4, score_a: sa, score_b: sb, winner: sa > sb ? "io" : "altro", battles, ...extra });
const xp = (...p) => xpFromGames(gamesOfPlayer(p, [], "io")).xp;
const perse = [b("altro", 2), b("altro", 2)];
ok("persa 0-4: 0 XP", xp(gioco(1, perse, 0, 4)) === 0);
ok("persa con 1, 2 e 3 battle vinte: 1, 2 e 3 XP", [1, 2, 3].every((n) => xp(gioco(1, [...Array(n).fill(b("io")), ...perse], n, 4)) === n));
ok("un Xtreme da 3 punti è una battle sola", xp(gioco(1, [b("io", 3), ...perse], 3, 4)) === 1);
ok("il pareggio non conta", xp(gioco(1, [b(null, 0), ...perse], 0, 4)) === 0);
ok("vittorie invariate: 4-0 = 23, 4-3 = 14", xp(gioco(1, [b("io", 2), b("io", 2)], 4, 0)) === 23 && xp(gioco(1, [b("altro", 3), b("io", 2), b("io", 2)], 4, 3)) === 14);
ok("a tavolino: 0 XP", xp(gioco(1, [b("io"), ...perse], 1, 4, { a_tavolino: true })) === 0);
const undici = Array.from({ length: 11 }, (_, i) => gioco(i, [b("io"), ...perse], 1, 4));
ok("tetto: l'11ª partita persa non dà XP", xp(...undici) === 10);
const torneo = { ...gioco(1, [b("altro"), b("io"), b("io"), b("io")], 1, 3), challenger_id: undefined, opponent_id: undefined, player_a: "altro", player_b: "io", winner: "altro" };
ok("torneo, da secondo giocatore: contano le sue", xpFromGames(gamesOfPlayer([], [torneo], "io")).xp === 3);
// Chi legge le partite deve chiedere anche le battle, altrimenti sito, server e Regia contano diverso
const leggi = (f) => readFileSync(new URL("../../" + f, import.meta.url), "utf8");
ok("sito, gioca e regia leggono le battle", /campi = "id, [^"]*battles, "/.test(leggi("index.html")) && /a_tavolino, created_at, battles`/.test(leggi("supabase/functions/gioca/index.ts")) && /campiP = "[^"]*battles"/.test(leggi("supabase/functions/regia/index.ts")));
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
