// Prova di equilibrio di un premio: partite intere a 4 punti tra un deck che
// ha il pezzo nuovo e un deck a caso. 50% = alla pari. Tutto sincrono.
import { caricaPezziExtra, computeDeckBattle, PARTS, potereMod, randomLuck, scoreLaunch } from "./motore.js";

const CAMPO = { lame: "lama", ratchet: "ratchet", punte: "punta" };
const mescola = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const lancio = () => scoreLaunch(50 + Math.random() * 50).accuracy;
export function deckCaso(kind, id) {
  const p = Object.fromEntries(Object.keys(CAMPO).map((k) => [k, mescola(PARTS[k].map((x) => x.id).filter((x) => x !== (k === kind ? id : null)))]));
  if (kind) p[kind][0] = id;
  return [0, 1, 2].map((i) => ({ lama: p.lame[i], ratchet: p.ratchet[i], punta: p.punte[i] }));
}
export function partitaCaso(A, B) {
  const lA = randomLuck(), lB = randomLuck(); let a = 0, b = 0, oA = [], oB = [];
  for (let n = 1; n < 60; n++) {
    if (!oA.length) { oA = mescola(A); oB = mescola(B); }
    const x = oA.pop(), y = oB.pop();
    const r = computeDeckBattle(x, y, lancio(), lancio(), lA, lB, null, null, null, null, potereMod(x, n, a, b, 4), potereMod(y, n, b, a, 4));
    if (r.winnerSide === 0) a += r.finish.pts; else if (r.winnerSide === 1) b += r.finish.pts;
    if (a >= 4) return 1;
    if (b >= 4) return 0;
  }
  return 0.5;
}
export function vittorieCon(kind, id, quante = 4000) {
  let v = 0;
  for (let i = 0; i < quante; i++) v += partitaCaso(deckCaso(kind, id), deckCaso());
  return Math.round(v / quante * 1000) / 10;
}
export function equilibrioPremio(riga, quante) {
  caricaPezziExtra([riga]);
  try { return vittorieCon(riga.kind, riga.id, quante); } finally { caricaPezziExtra([]); }
}
