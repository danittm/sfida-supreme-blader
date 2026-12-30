// Prima partita guidata: il computer non chiude mai e ogni battle vinta dà tutti i suoi punti. Non serve Supabase.
// Uso: node supabase/tests/prima-battle.mjs
import { readFileSync } from "fs";
const html = readFileSync("index.html", "utf8"), mot = await import("../functions/_shared/motore.js");
const M = mot.default || mot;
const battlePrima = new Function(html.match(/function battlePrima\([\s\S]*?\n  }\n/)[0] + "return battlePrima;")();
const caso = (o) => o[Math.floor(Math.random() * o.length)], P = M.PARTS;
const combo = () => ({ lama: caso(P.lame).id, ratchet: caso(P.ratchet || P.ratchets).id, punta: caso(P.punte).id });
let falle = 0, pari = 0, perse = 0, battle = 0, max = 0; const N = 4000;
for (let i = 0; i < N; i++) {
  const s = [0, 0], luck = [0, 1].map(() => 0.1 + Math.random() * 0.55); let k = 0;
  while (s[0] < 3 && s[1] < 3 && k < 200) {
    k++; battle++;
    // giocatore distratto (lanci deboli) contro il computer
    const a = combo(), b = combo(), la = Math.random() * 60, lb = Math.random() * 100, t = () => ({ incl: caso(["sx", "piatto", "dx"]), dir: caso(["dritto", "rovescio"]) }), ta = t(), tb = t();
    const r = battlePrima((f) => M.computeDeckBattle(a, b, la, lb, Math.max(f, luck[0]), Math.max(f, luck[1]), null, null, ta, tb, 0, 0, null), s[1], 3);
    if (r.winnerSide === null) { if (r.pA !== r.pB) pari++; continue; }
    if (r.winnerSide === 0 ? r.pA < r.pB : r.pB < r.pA) falle++; // chi vince ha davvero la prestazione più alta
    s[r.winnerSide] += r.finish.pts;
  }
  if (s[1] >= 3 || s[0] < 3) perse++; max = Math.max(max, k);
}
const ok = (n, c, x) => { console.log((c ? "PASS " : "FAIL ") + n + (x ? " — " + x : "")); if (!c) process.exitCode = 1; };
ok("il computer non chiude mai la partita", !perse, `${N} partite, ${battle} battle, la più lunga ${max}`);
ok("vince sempre chi ha la prestazione più alta", !falle, falle); ok("nessun pareggio forzato", !pari, pari);
