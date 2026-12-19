// Abitudini dell'avversario, SOLO copia locale: totali delle ultime 20 partite finite, niente sotto le 5 partite,
// niente partite in corso, niente ordini; chi non è entrato non le chiede.
// Uso: node supabase/tests/abitudini.mjs
import { ok, fine, post, utente, API, ANON } from "./aiuto.mjs";

const rpc = async (tok, chi) => {
  const r = await fetch(API + "/rest/v1/rpc/abitudini", { method: "POST",
    headers: { apikey: ANON, Authorization: "Bearer " + (tok || ANON), "Content-Type": "application/json" }, body: JSON.stringify({ p_chi: chi }) });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const SQ = { lama: "squalo", ratchet: "5-70", punta: "rush" }, MA = { lama: "mago", ratchet: "3-60", punta: "ball" };
const lancio = (acc, perf, incl = "dx", dir = "dritto") => ({ pos: 80, accuracy: acc, perfect: perf, incl, dir });
const [x, y, z] = [await utente("Abx"), await utente("Aby"), await utente("Abz")];
// x è lo sfidante (lato a): apre con squalo, preferisce dx/dritto, vince di Fuori orbita
const battle = (n, bey, vinceX, fin) => ({ n, bey_a: bey, bey_b: MA, launch_a: lancio(n === 1 ? 90 : 70, n === 1, n === 3 ? "sx" : "dx"),
  launch_b: lancio(10, false, "piatto", "rovescio"), winner: vinceX ? x.id : y.id, finish: { type: fin, pts: 2 } });
const duello = (status, battles, ordini) => ({ challenger_id: x.id, opponent_id: y.id, challenger_name: x.nome, opponent_name: y.nome, challenger_username: x.nome.toLowerCase(), opponent_username: y.nome.toLowerCase(),
  status, battles, winner: status === "finito" ? x.id : null, target: 4, orders_a: ordini || [] });
for (let i = 0; i < 4; i++) await post("duels", duello("finito", [battle(1, SQ, true, "burst"), battle(2, MA, true, "burst"), battle(3, SQ, false, "spin")]));
let r = await rpc(z.tok, x.id);
ok("4 partite: solo il numero", r.status === 200 && r.data.partite === 4 && Object.keys(r.data).length === 1, r.data);
await post("duels", duello("finito", [battle(1, SQ, true, "burst"), battle(2, SQ, true, "xtreme")]));
await post("duels", duello("in_corso", [battle(1, MA, true, "spin"), battle(2, MA, true, "spin"), battle(3, MA, true, "spin")], [[2, 1, 0]]));
r = await rpc(z.tok, x.id);
const a = r.data || {};
ok("5 partite finite: le abitudini (la partita in corso non conta)", a.partite === 5 && a.battle === 14, a);
ok("apre con squalo 5 volte", a.aperture?.length === 1 && a.aperture[0].bey.lama === "squalo" && a.aperture[0].volte === 5, a.aperture);
ok("combo più usata: squalo", a.combo?.bey.lama === "squalo" && a.combo.volte === 10, a.combo);
ok("tattica preferita: dx, dritto", a.tattica?.incl === "dx" && a.tattica.dir === "dritto" && a.tattica.volte === 10, a.tattica);
ok("lancio medio e perfetti", a.lancio?.lanci === 14 && a.lancio.perfetti === 5 && a.lancio.media === 77, a.lancio);
ok("vince più spesso con burst", a.finale?.tipo === "burst" && a.finale.volte === 9, a.finale);
ok("niente ordini né partite una per una", !JSON.stringify(a).includes("orders") && !JSON.stringify(a).includes('"id"'));
r = await rpc(z.tok, y.id);
ok("lato b: le combo e i lanci giusti", r.data.combo?.bey.lama === "mago" && r.data.tattica?.incl === "piatto" && r.data.tattica.dir === "rovescio", r.data);
ok("chi non è entrato NON chiede le abitudini", (await rpc(null, x.id)).status !== 200);
fine();
