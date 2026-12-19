// Prova della tattica di lancio (inclinazione e direzione) nel motore.
// Usa la copia del motore della funzione online, uguale a quella del sito
// (lo garantisce estrai_motore.py --check). Non tocca alcun database.
// Uso: node supabase/tests/tattica.mjs
import * as M from "../functions/_shared/motore.js";

let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };

const ATT = { lama: "squalo", ratchet: "5-70", punta: "rush" };
const DIF = { lama: "cavaliere", ratchet: "4-60", punta: "needle" };
const RES = { lama: "mago", ratchet: "3-60", punta: "ball" };
const BEY = { attacco: ATT, difesa: DIF, resistenza: RES };
for (const k of Object.keys(BEY)) ok("combo di prova di tipo " + k, M.beyStats(BEY[k]).dom === k, M.beyStats(BEY[k]).dom);

ok("funzioni esportate", typeof M.validTattica === "function" && typeof M.tatticaModifier === "function" && typeof M.tatticaUrti === "function");
if (typeof M.validTattica !== "function") { console.log(`${pass} passati, ${fail + 1} falliti`); process.exit(1); }

// 1. Valori non validi o mancanti diventano neutri
const n = M.validTattica(null);
ok("senza tattica: piatto e dritto", n.incl === "piatto" && n.dir === "dritto");
const v = M.validTattica({ incl: "su", dir: 3 });
ok("valori strani: piatto e dritto", v.incl === "piatto" && v.dir === "dritto");
ok("valori validi restano", M.validTattica({ incl: "dx", dir: "rovescio" }).incl === "dx");

// 2. Tattica neutra = risultato di sempre (fortuna 0 ⇒ niente caso)
const prova = (bA, bB, tA, tB) => M.computeDeckBattle(bA, bB, 70, 70, 0, 0, null, null, tA, tB);
const vecchio = M.computeDeckBattle(ATT, RES, 70, 70, 0, 0, null, null);
const neutro = prova(ATT, RES, { incl: "piatto", dir: "dritto" }, { incl: "piatto", dir: "dritto" });
ok("tattica neutra non cambia la battle", vecchio.pA === neutro.pA && vecchio.pB === neutro.pB && neutro.tattModA === 0 && neutro.tattModB === 0);

// 3. Inclinazione: stesso lato ⇒ molti urti (aiuta Attacco), lati opposti ⇒ pochi (aiuta Resistenza)
const stesso = prova(ATT, RES, { incl: "dx", dir: "dritto" }, { incl: "dx", dir: "dritto" });
const opposti = prova(ATT, RES, { incl: "dx", dir: "dritto" }, { incl: "sx", dir: "dritto" });
ok("stesso lato = molti urti", stesso.urti === 1 && opposti.urti === -1 && neutro.urti === 0);
ok("molti urti aiutano l'Attacco", stesso.probA > neutro.probA, stesso.probA + " vs " + neutro.probA);
ok("pochi urti aiutano la Resistenza", opposti.probA < neutro.probA, opposti.probA + " vs " + neutro.probA);

// 4. Direzione: rovescio della Difesa contro un lancio dritto = contrattacco
const contro = prova(ATT, DIF, { incl: "piatto", dir: "dritto" }, { incl: "piatto", dir: "rovescio" });
const base = prova(ATT, DIF, { incl: "piatto", dir: "dritto" }, { incl: "piatto", dir: "dritto" });
ok("Difesa di rovescio contro dritto: bonus", contro.tattModB > 0 && contro.probA < base.probA);
const attesa = prova(DIF, RES, { incl: "piatto", dir: "rovescio" }, { incl: "piatto", dir: "rovescio" });
ok("rovescio contro rovescio: la Resistenza ci guadagna", attesa.tattModB > attesa.tattModA);

// 5. Effetto sempre piccolo: entro ±5% per lato (come la Lega)
const INCL = ["sx", "piatto", "dx"], DIR = ["dritto", "rovescio"];
const SCELTE = INCL.flatMap((i) => DIR.map((d) => ({ incl: i, dir: d })));
let max = 0;
for (const a of Object.keys(BEY)) for (const b of Object.keys(BEY)) for (const tA of SCELTE) for (const tB of SCELTE) {
  const u = M.tatticaUrti(tA, tB);
  max = Math.max(max, Math.abs(M.tatticaModifier(a, tA, tB, u)));
}
ok("effetto tattica entro il 5%", max <= 0.05 + 1e-9, String(max));

// 6. Nessuna scelta vince sempre: per ogni coppia di tipi diversi, contro
//    ogni scelta dell'avversario la scelta migliore cambia (niente scelta
//    dominante per entrambi i giocatori nello stesso tempo).
const netto = (a, b, tA, tB) => { const u = M.tatticaUrti(tA, tB); return M.tatticaModifier(a, tA, tB, u) - M.tatticaModifier(b, tB, tA, u); };
const chiave = (t) => t.incl + "/" + t.dir;
let dominanti = [];
for (const a of Object.keys(BEY)) for (const b of Object.keys(BEY)) {
  if (a === b) continue;
  // scelta di A che è la migliore contro TUTTE le scelte di B
  const domA = SCELTE.filter((tA) => SCELTE.every((tB) => SCELTE.every((x) => netto(a, b, tA, tB) >= netto(a, b, x, tB) - 1e-9)));
  const domB = SCELTE.filter((tB) => SCELTE.every((tA) => SCELTE.every((y) => netto(a, b, tA, tB) <= netto(a, b, tA, y) + 1e-9)));
  if (domA.length && domB.length) dominanti.push(a + "-" + b + ": " + domA.map(chiave) + " | " + domB.map(chiave));
}
ok("nessuna coppia di tipi ha una tattica fissa per entrambi", dominanti.length === 0, dominanti.join("; "));

// 7. Simulazione con fortuna e lanci veri: scelte sensate per il proprio
//    tipo (Attacco dritto, Resistenza rovescio, Difesa a metà; lato a caso)
//    rispetto alla tattica neutra. La tattica deve contare, ma non
//    ribaltare combo e lancio.
const N = 4000, lato = () => INCL[Math.floor(Math.random() * 3)];
const sensata = (dom) => ({ incl: lato(), dir: dom === "attacco" ? "dritto" : dom === "resistenza" ? "rovescio" : (Math.random() < 0.5 ? "dritto" : "rovescio") });
const casuale = () => SCELTE[Math.floor(Math.random() * 6)];
let riga = [], scarti = [];
for (const a of Object.keys(BEY)) for (const b of Object.keys(BEY)) {
  if (a === b) continue;
  let vN = 0, vS = 0, vR = 0;
  for (let i = 0; i < N; i++) {
    const lA = 40 + Math.random() * 55, lB = 40 + Math.random() * 55, fA = M.randomLuck(), fB = M.randomLuck();
    if (M.computeDeckBattle(BEY[a], BEY[b], lA, lB, fA, fB, null, null).winnerSide === 0) vN++;
    if (M.computeDeckBattle(BEY[a], BEY[b], lA, lB, fA, fB, null, null, sensata(a), sensata(b)).winnerSide === 0) vS++;
    if (M.computeDeckBattle(BEY[a], BEY[b], lA, lB, fA, fB, null, null, casuale(), casuale()).winnerSide === 0) vR++;
  }
  const pN = Math.round(vN / N * 100), pS = Math.round(vS / N * 100), pR = Math.round(vR / N * 100);
  riga.push(`${a} vs ${b}: neutro ${pN}% · sensate ${pS}% · a caso ${pR}%`);
  scarti.push(Math.abs(pS - pN));
}
console.log("  " + riga.join("\n  "));
ok("con scelte sensate le vittorie cambiano al massimo di 8 punti", Math.max(...scarti) <= 8, "scarto massimo " + Math.max(...scarti));

// 8. Finale: molti urti ⇒ più Over/Burst/Xtreme; Xtreme solo con lancio dritto
let spinMolti = 0, spinPochi = 0, xtremeRov = 0;
for (let i = 0; i < 3000; i++) {
  const lA = 80 + Math.random() * 15;
  const m = M.computeDeckBattle(ATT, RES, lA, 50, 0.3, 0.3, null, null, { incl: "dx", dir: "dritto" }, { incl: "dx", dir: "dritto" });
  const p = M.computeDeckBattle(ATT, RES, lA, 50, 0.3, 0.3, null, null, { incl: "dx", dir: "dritto" }, { incl: "sx", dir: "dritto" });
  const r = M.computeDeckBattle(ATT, RES, lA, 50, 0.3, 0.3, null, null, { incl: "piatto", dir: "rovescio" }, { incl: "piatto", dir: "dritto" });
  if (m.finish && m.finish.type === "spin") spinMolti++;
  if (p.finish && p.finish.type === "spin") spinPochi++;
  if (r.winnerSide === 0 && r.finish.type === "xtreme") xtremeRov++;
}
ok("pochi urti ⇒ più Ultimo giro", spinPochi > spinMolti, spinPochi + " vs " + spinMolti);
ok("niente Xtreme con lancio di rovescio", xtremeRov === 0);

// 5. Settimane a regola speciale (LOGICHE 2 bis): la settimana normale è quella di sempre; in quelle speciali
//    nessun tipo vince più del 60% delle battle su combo e lanci a caso, e il tipo della settimana guadagna qualcosa.
const N0 = M.computeDeckBattle(ATT, RES, 70, 60, 0, 0, null, null, null, null, 0, 0);
const N1 = M.computeDeckBattle(ATT, RES, 70, 60, 0, 0, null, null, null, null, 0, 0, "normale");
const N2 = M.computeDeckBattle(ATT, RES, 70, 60, 0, 0, null, null, null, null, 0, 0, "inventata");
ok("regola normale (o sconosciuta) = partita di sempre", N0.pA === N1.pA && N0.pB === N1.pB && N1.pA === N2.pA && N0.finish.name === N1.finish.name && N2.regola === "normale");
ok("le tre regole speciali esistono", ["arena", "notte", "muro"].every((k) => M.REGOLE[k] && M.REGOLE[k].tipo && M.REGOLE[k].testo));
const P = M.PARTS, pick = (a) => a[Math.floor(Math.random() * a.length)];
const bey = () => ({ lama: pick(P.lame).id, ratchet: pick(P.ratchet).id, punta: pick(P.punte).id });
const tat = () => ({ incl: pick(["sx", "piatto", "dx"]), dir: pick(["dritto", "rovescio"]) });
const lancio = () => M.scoreLaunch(Math.max(0, Math.min(100, 85 + (Math.random() * 2 - 1) * 30))).accuracy;
function giro(reg, n = 40000) {
  const w = {}, g = {}, fin = {};
  for (let i = 0; i < n; i++) {
    const a = bey(), b = bey(), da = M.beyStats(a).dom, db = M.beyStats(b).dom;
    const r = M.computeDeckBattle(a, b, lancio(), lancio(), M.randomLuck(), M.randomLuck(), null, null, tat(), tat(), 0, 0, reg);
    if (r.winnerSide === null) continue;
    g[da] = (g[da] || 0) + 1; g[db] = (g[db] || 0) + 1; const wd = r.winnerSide === 0 ? da : db; w[wd] = (w[wd] || 0) + 1;
    fin[r.finish.type] = (fin[r.finish.type] || 0) + 1;
  }
  const q = {}; for (const k in g) q[k] = w[k] / g[k];
  return { q, fin };
}
const sett0 = giro("normale");
for (const k of ["arena", "notte", "muro"]) {
  const x = giro(k), t = M.REGOLE[k].tipo;
  ok("«" + M.REGOLE[k].nome + "»: nessun tipo oltre il 60%", Object.values(x.q).every((v) => v >= 0.40 && v <= 0.60), JSON.stringify(x.q));
  ok("«" + M.REGOLE[k].nome + "»: il tipo della settimana vince di più", x.q[t] > sett0.q[t], x.q[t] + " vs " + sett0.q[t]);
}
ok("Arena stretta: meno Ultimo giro", giro("arena").fin.spin < sett0.fin.spin);
ok("Notte lunga: più Ultimo giro", giro("notte").fin.spin > sett0.fin.spin);
ok("Muro: meno Big Bang", (giro("muro").fin.xtreme || 0) < (sett0.fin.xtreme || 0));

console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
