// Veto nelle partite a 7 dei tornei, SOLO copia locale: segreto finché non scelgono tutti e due, poi 2 combo a testa
// con Reshuffle ogni 2 battle; chi non partecipa non vieta; il browser non tocca i veti.
// Uso: node supabase/tests/veto.mjs
import { ok, fine, rest, post, patch, funzione, utente, run } from "./aiuto.mjs";
import { aTavolino } from "../functions/_shared/torneo.js";

const G = (u, body) => funzione("gioca", { tipo: "partita", ...body }, u.tok);
const D1 = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
const D2 = { combos: [{ lama: "dran", ratchet: "9-80", punta: "flat" }, { lama: "unicorno", ratchet: "3-60", punta: "point" }, { lama: "hells", ratchet: "4-60", punta: "orb" }], lega: null };
const [a, b, e] = [await utente("Vea"), await utente("Veb"), await utente("Vee")];
const t = (await post("tournaments", { code: "V" + run.slice(-5), name: "Veto " + run, organizer: a.id, status: "finale" })).data[0];
await post("tournament_players", [{ tournament_id: t.id, profile_id: a.id, display_name: a.nome, deck: D1 }, { tournament_id: t.id, profile_id: b.id, display_name: b.nome, deck: D2 }]);
let giro = 0;
const nuova = async (target) => (await post("matches", { tournament_id: t.id, player_a: a.id, player_b: b.id, deck_a: D1, deck_b: D2, status: "da_giocare", target, phase: target >= 7 ? "finale" : "svizzera", round: ++giro })).data[0];
const riga = async (id) => (await rest("matches?id=eq." + id)).data[0];

const m4 = await nuova(4);
ok("partita a 4: niente veto", m4.con_veto === false);
ok("partita a 4: il veto non si sceglie", (await G(a, { azione: "veto", id: m4.id, combo: 0 })).status === 409);
const m = await nuova(7);
ok("partita a 7: c'è il veto", m.con_veto === true);
let r = await G(a, { azione: "ordine", id: m.id, gruppo: 0, perm: [0, 1, 2] });
ok("prima del veto niente ordine", r.status === 409 && /veto/.test(r.data?.error), r);
ok("estraneo NON vieta", (await G(e, { azione: "veto", id: m.id, combo: 0 })).status === 403);
ok("combo inesistente: 400", (await G(a, { azione: "veto", id: m.id, combo: 3 })).status === 400);
r = await G(a, { azione: "veto", id: m.id, combo: 1 });
ok("A vieta una combo di B", r.status === 200 && r.data.riga.veti.a === 1, r.data);
let x = await riga(m.id);
ok("nella partita solo il segno «ha scelto», non quale", x.veti.a === true && x.veti.b === undefined, x.veti);
ok("B dalla partita NON vede il veto di A", (await rest("matches?id=eq." + m.id, {}, b.tok)).data[0].veti.a === true);
ok("A NON cambia idea", (await G(a, { azione: "veto", id: m.id, combo: 2 })).status === 409);
await patch("matches?id=eq." + m.id, { veti: { a: 2, b: 2 }, con_veto: false }, b.tok);
x = await riga(m.id);
ok("chi gioca NON scrive i veti né toglie il veto", x.veti.a === true && x.veti.b === undefined && x.con_veto === true, x);
r = await G(b, { azione: "veto", id: m.id, combo: 0 });
x = await riga(m.id);
ok("scelgono tutti e due: veti scoperti insieme", x.veti.a === 1 && x.veti.b === 0, x.veti);
ok("ordine di 3 combo: non valido", (await G(a, { azione: "ordine", id: m.id, gruppo: 0, perm: [0, 1, 2] })).status === 400);
ok("ordine di 2 combo: A", (await G(a, { azione: "ordine", id: m.id, gruppo: 0, perm: [1, 0] })).status === 200);
ok("ordine di 2 combo: B", (await G(b, { azione: "ordine", id: m.id, gruppo: 0, perm: [0, 1] })).status === 200);
const lancia = async () => { await G(a, { azione: "mossa", id: m.id, pos: 85 }); return G(b, { azione: "mossa", id: m.id, pos: 84 }); };
await lancia(); await lancia();
x = await riga(m.id);
const usateA = x.battles.map((bt) => bt.bey_a.lama), usateB = x.battles.map((bt) => bt.bey_b.lama);
ok("A gioca senza la combo vietata da B (squalo)", x.battles.length === 2 && !usateA.includes("squalo") && usateA[0] === "mago" && usateA[1] === "cavaliere", usateA);
ok("B gioca senza la combo vietata da A (unicorno)", !usateB.includes("unicorno") && usateB[0] === "dran" && usateB[1] === "hells", usateB);
if (x.status !== "finito") {
  r = await G(a, { azione: "mossa", id: m.id, pos: 85 });
  ok("dopo 2 battle il Reshuffle", r.status === 409 && /ordine/.test(r.data?.error), r);
  ok("Reshuffle di 2 combo", (await G(a, { azione: "ordine", id: m.id, gruppo: 1, perm: [0, 1] })).status === 200);
}
// A tavolino a fine turno: chi ha scelto il veto ha fatto più di chi no
const finta = { player_a: a.id, player_b: b.id, score_a: 0, score_b: 0, battles: [], con_veto: true, veti: { b: true }, orders_a: [], orders_b: [] };
ok("a tavolino: vince chi ha scelto il veto", aTavolino(finta, [], []) === b.id);
fine();
