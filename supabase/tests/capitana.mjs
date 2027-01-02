// La capitana e la missione del popolo nel motore (copia del server). Non tocca alcun database.
// Uso: node supabase/tests/capitana.mjs
import * as M from "../functions/_shared/motore.js";
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + JSON.stringify(extra) : "")); } };
const ATT = { lama: "squalo", ratchet: "5-70", punta: "rush" }, DIF = { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, RES = { lama: "mago", ratchet: "3-60", punta: "ball" };
const DIF2 = { lama: "unicorno", ratchet: "9-80", punta: "point" };
const deck = (lega, ...c) => Object.assign(c, { lega });

// 1. La regola
for (const l of ["attacco", "difesa", "resistenza"]) ok("con le tre trottole di tipo diverso " + l + " ha la capitana", M.capitanaManca(deck(l, ATT, DIF, RES)) === null);
const senza = [DIF, RES, { lama: "unicorno", ratchet: "5-70", punta: "orb" }];
ok("combo di prova senza Attacco", senza.every((b) => M.beyStats(b).dom !== "attacco"), senza.map((b) => M.beyStats(b).dom));
ok("Ardax senza trottole Attacco: manca", M.capitanaManca(deck("attacco", ...senza)) === "attacco");
ok("senza Lega nessun obbligo", M.capitanaManca(deck(null, ...senza)) === null);
ok("combo da finire: decide prima validateDeck", M.capitanaManca(deck("attacco", DIF, RES, { lama: "unicorno" })) === null);
ok("le partite già iniziate restano valide", M.validateDeck(deck("attacco", ...senza)) === null);

// 2. La missione del popolo, dalle battle salvate
const io = "a", tu = "b", OGGI = M.CIELO.popoloDal, PRIMA = new Date(Date.parse(OGGI) - 864e5).toISOString().slice(0, 10);
const bt = (w, mod = 0.04, lega = "attacco") => ({ winner: w, lega_a: lega, lega_mod_a: mod, lega_b: "difesa", lega_mod_b: 0.04, finish: { pts: 1 } });
const fatta = (battles, giorno = OGGI, chi = io) => M.cieloDettaglio(M.gamesOfPlayer([{ id: "1", challenger_id: io, opponent_id: tu, battles, score_a: 1, score_b: 4, target: 4, winner: tu, created_at: giorno + "T12:00:00Z" }], [], chi, null))[0].missioni.includes("popolo");
ok("Ardax: vince la prima con la sua", fatta([bt(io), bt(tu)]));
ok("Ardax: la seconda non basta", !fatta([bt(tu), bt(io)]));
ok("Ardax: la prima con un'alleata non vale", !fatta([bt(io, 0.02), bt(tu)]));
const d = (w, m) => bt(w, m, "difesa"), r = (w, m) => bt(w, m, "resistenza");
ok("Petrax: perde e vince subito dopo", fatta([d(tu), d(io)]));
ok("Petrax: vince la prima e basta, no", !fatta([d(io), d(io)]));
ok("Petrax: dopo un pari non vale", !fatta([d(null), d(io)]));
ok("Eonax: vince la terza", fatta([r(tu), r(tu), r(io)]));
ok("Eonax: le prime due non bastano", !fatta([r(io), r(io), r(tu)]));
ok("vale anche dall'altro lato della partita", fatta([bt(io), bt(tu)], OGGI, tu));
ok("prima della data di partenza niente cambia", !fatta([bt(io)], PRIMA) && !M.missioniGiorno(PRIMA).some((m) => m.id === "popolo"));
ok("partite vecchie senza dati di Lega: nessun errore", !fatta([{ winner: io }, { winner: tu }]));
const giorni = Array.from({ length: 12 }, (_, i) => new Date(Date.parse(OGGI) + i * 864e5).toISOString().slice(0, 10)), ids = (g) => M.missioniGiorno(g).map((m) => m.id);
ok("sempre tre missioni, una è del popolo", giorni.every((g) => ids(g).length === 3 && new Set(ids(g)).size === 3 && ids(g).includes("popolo")));
ok("sempre almeno una che si fa anche perdendo, oltre a quella del popolo", giorni.every((g) => ids(g).some((i) => ["gioca2", "tre", "diversi"].includes(i))), giorni.map(ids));

// 3. Equilibrio tra i popoli con la capitana: nessun popolo favorito oltre il 62% in una partita a 4, missioni di difficoltà simile
const P = M.PARTS, mesc = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = (l) => { for (;;) { const a = mesc(P.lame), b = mesc(P.ratchet), c = mesc(P.punte), x = deck(l, ...[0, 1, 2].map((i) => ({ lama: a[i].id, ratchet: b[i].id, punta: c[i].id }))); if (!M.capitanaManca(x)) return x; } };
const lancio = () => M.scoreLaunch(Math.max(0, Math.min(100, 85 + (Math.random() * 2 - 1) * 30))).accuracy;
const imprese = { attacco: 0, difesa: 0, resistenza: 0 }, N = 4000, perc = {};
for (const [x, y] of [["attacco", "resistenza"], ["resistenza", "difesa"], ["difesa", "attacco"]]) {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const A = caso(x), B = caso(y), battles = []; let a = 0, b = 0;
    while (a < 4 && b < 4) { const i = mesc([0, 1, 2]), j = mesc([0, 1, 2]);
      for (let z = 0; z < 3 && a < 4 && b < 4; z++) { const q = M.computeDeckBattle(A[i[z]], B[j[z]], lancio(), lancio(), M.randomLuck(), M.randomLuck(), x, y); if (q.winnerSide === 0) a += q.finish.pts; else if (q.winnerSide === 1) b += q.finish.pts;
        battles.push({ winner: q.winnerSide === 0 ? io : q.winnerSide === 1 ? tu : null, lega_a: x, lega_b: y, lega_mod_a: q.legaModA, lega_mod_b: q.legaModB }); } }
    if (a >= 4) w++;
    if (fatta(battles)) imprese[x]++; if (fatta(battles, OGGI, tu)) imprese[y]++;
  }
  perc[x + "-" + y] = Math.round(w / N * 100);
}
for (const k in imprese) imprese[k] = Math.round(imprese[k] / (2 * N) * 100);
console.log("  vittorie:", perc, "missione riuscita a partita:", imprese);
ok("sfide tra popoli tra 38% e 62%", Object.values(perc).every((v) => v >= 38 && v <= 62), perc);
ok("missioni: al massimo 8 punti tra la più facile e la più difficile", Math.max(...Object.values(imprese)) - Math.min(...Object.values(imprese)) <= 8, imprese);
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
