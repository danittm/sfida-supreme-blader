// Test degli avversari automatici SOLO sulla copia locale (supabase start).
// Un giocatore finto sfida un bot: il bot accetta alla sveglia e gioca subito
// le sue mosse; poi un bot sfida il giocatore. Alla fine cancella tutto.
// Uso: node supabase/tests/bot.mjs
import { execSync } from "child_process";

const env = Object.fromEntries(execSync("supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  .split("\n").map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const API = env.API_URL, ANON = env.ANON_KEY, SERVICE = env.SERVICE_ROLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API || "")) { console.log("Non è la copia locale: mi fermo"); process.exit(1); }
const FN = API + "/functions/v1/gioca";
const PW = "Prova-locale-123";
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };

const adminH = { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" };
async function rest(path, opts = {}, token = null) {
  const h = token ? { apikey: ANON, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "return=representation" }
                  : { ...adminH, Prefer: "return=representation" };
  const r = await fetch(API + "/rest/v1/" + path, { ...opts, headers: { ...h, ...(opts.headers || {}) } });
  const t = await r.text();
  return { status: r.status, data: t ? JSON.parse(t) : null };
}
async function creaUtente(email) {
  const r = await (await fetch(API + "/auth/v1/admin/users", { method: "POST", headers: adminH,
    body: JSON.stringify({ email, password: PW, email_confirm: true }) })).json();
  return r.id;
}
async function token(email) {
  const r = await (await fetch(API + "/auth/v1/token?grant_type=password", { method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" }, body: JSON.stringify({ email, password: PW }) })).json();
  return r.access_token;
}
async function gioca(tok, body) {
  const r = await fetch(FN, { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + tok, "Content-Type": "application/json" },
    body: JSON.stringify(body) });
  let data = null; try { data = await r.json(); } catch (e) {}
  return { status: r.status, data };
}

const run = Date.now().toString(36);
const DECK = { combos: [
  { lama: "squalo", ratchet: "5-70", punta: "rush" },
  { lama: "cavaliere", ratchet: "4-60", punta: "needle" },
  { lama: "mago", ratchet: "3-60", punta: "ball" },
], lega: null };
const LEO = "b0700000-0000-4000-8000-000000000001";
const H = await creaUtente(`bot-h-${run}@test.local`);
await rest("profiles", { method: "POST", body: JSON.stringify({ id: H, display_name: "BH-" + run, username: "bh" + run, deck: DECK }) });
const TH = await token(`bot-h-${run}@test.local`);
const H2 = await creaUtente(`bot-k-${run}@test.local`);
await rest("profiles", { method: "POST", body: JSON.stringify({ id: H2, display_name: "BK-" + run, username: "bk" + run, deck: DECK }) });
// H3 e H4: iscritti da un mese, solo partite di torneo; H3 ha giocato, H4 no
const H3 = await creaUtente(`bot-t-${run}@test.local`), H4 = await creaUtente(`bot-u-${run}@test.local`), mese = new Date(Date.now() - 30 * 86400000).toISOString();
await rest("profiles", { method: "POST", body: JSON.stringify([{ id: H3, display_name: "BT-" + run, username: "bt" + run, deck: DECK, created_at: mese }, { id: H4, display_name: "BU-" + run, username: "bu" + run, deck: DECK, created_at: mese }]) });
const tor = (await rest("tournaments", { method: "POST", body: JSON.stringify({ code: "B" + run.slice(-5), name: "Bot " + run, organizer: H3, status: "svizzera" }) })).data[0];
const ins0 = await rest("matches", { method: "POST", body: JSON.stringify([
  { tournament_id: tor.id, player_a: H3, phase: "svizzera", round: 1, status: "finito", winner: H3, score_a: 4, score_b: 0, battles: [{ prova: true }] },
  { tournament_id: tor.id, player_a: H4, phase: "svizzera", round: 1, status: "finito", winner: H4, score_a: 0, score_b: 0, battles: [] }]) });
if (ins0.status !== 201) ok("partite di torneo di prova create", false, JSON.stringify(ins0.data));
const ids5 = Array.from({ length: 12 }, (_, i) => "b0700000-0000-4000-8000-0000000000" + String(i + 1).padStart(2, "0")); // i 12 avversari automatici
const sv = (await rest("sveglia?id=eq.1&select=segreto")).data[0];
const SEG = "prova-" + run;
await rest("sveglia?id=eq.1", { method: "PATCH", body: JSON.stringify({ segreto: SEG }) });
const sveglia = async (seg, extra = {}) => { const r = await fetch(FN, { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json", "x-sveglia": seg }, body: JSON.stringify({ azione: "sveglia", ...extra }) }); return { status: r.status, data: await r.json().catch(() => null) }; };
try {
  ok("sveglia senza segreto giusto: rifiutata", (await sveglia("sbagliato")).status === 403);
  ok("il bot non si vede tra le tabelle del gioco", (await rest("bot?select=profile_id", {}, TH)).status >= 400 || !(await rest("bot?select=profile_id", {}, TH)).data?.length);
  const ins = await rest("duels", { method: "POST", body: JSON.stringify({ challenger_id: H, opponent_id: LEO, challenger_name: "BH", opponent_name: "Leo",
    challenger_username: "bh" + run, opponent_username: "leo_spin", deck_a: DECK, target: 4 }) }, TH);
  const d = ins.data && ins.data[0];
  ok("sfida al bot creata", ins.status === 201 && !!d, JSON.stringify(ins.data).slice(0, 200));
  let s1 = await sveglia(SEG);
  let riga = (await rest("duels?id=eq." + d.id)).data[0];
  ok("subito dopo la sfida il bot aspetta (almeno 2 minuti)", riga.status === "pending");
  await rest("duels?id=eq." + d.id, { method: "PATCH", body: JSON.stringify({ created_at: new Date(Date.now() - 5 * 60000).toISOString() }) });
  s1 = await sveglia(SEG);
  riga = (await rest("duels?id=eq." + d.id)).data[0];
  ok("alla sveglia il bot accetta", s1.status === 200 && riga.status === "in_corso" && !!riga.deck_b, JSON.stringify(s1.data));
  ok("il bot ha già scelto l'ordine", riga.orders_b && riga.orders_b[0] === true);
  let battaglie = 0, conRisultato = 0;
  for (let giro = 0; giro < 40; giro++) {
    riga = (await rest("duels?id=eq." + d.id)).data[0];
    if (riga.status === "finito") break;
    const g = Math.floor((riga.battles || []).length / 3);
    if (!(riga.orders_a || [])[g]) { const o = await gioca(TH, { azione: "ordine", tipo: "duello", id: d.id, gruppo: g, perm: [0, 1, 2] }); if (o.status !== 200) { ok("ordine", false, JSON.stringify(o.data)); break; } continue; }
    const m = await gioca(TH, { azione: "mossa", tipo: "duello", id: d.id, pos: 85 });
    if (m.status !== 200) { ok("mossa", false, JSON.stringify(m.data)); break; }
    battaglie++; if (m.data.battle) conRisultato++; if (process.env.DBG) console.log("dbg", Object.keys(m.data), (m.data.riga.battles||[]).length, m.data.riga.score_a, m.data.riga.score_b, m.data.riga.status);
  }
  riga = (await rest("duels?id=eq." + d.id)).data[0];
  ok("il duello contro il bot arriva alla fine", riga.status === "finito", riga.status + " " + riga.score_a + "-" + riga.score_b);
  ok("ogni lancio ha il risultato subito (il bot non fa aspettare)", battaglie > 0 && conRisultato === battaglie, conRisultato + "/" + battaglie);
  ok("il bot non prende premi", !(await rest("premi_presi?profile_id=eq." + LEO)).data.length);
  // Sfida appena mandata: con «subito» (chiamata dal database alla nuova sfida) il bot accetta senza aspettare
  const ins2 = await rest("duels", { method: "POST", body: JSON.stringify({ challenger_id: H, opponent_id: "b0700000-0000-4000-8000-000000000002", challenger_name: "BH", opponent_name: "Giuly",
    challenger_username: "bh" + run, opponent_username: "giuly_star", deck_a: DECK, target: 4 }) }, TH);
  const tr = await fetch(API + "/functions/v1/torneo", { method: "POST", headers: { "Content-Type": "application/json", "x-sveglia": SEG }, body: JSON.stringify({ azione: "sveglia", solo_bot: true }) });
  const trd = await tr.json().catch(() => null);
  ok("sfida a un bot: accettata subito (via torneo, solo bot)", tr.status === 200 && (await rest("duels?id=eq." + ins2.data[0].id)).data[0].status === "in_corso", JSON.stringify(trd));
  ok("il giro «solo bot» non tocca i tornei", trd && !("tornei" in trd));
  // Limiti delle sfide dirette: al massimo 10 partite al giorno con i bot, una alla volta con lo stesso bot
  const sfidaBot = async (n, user) => (await rest("duels", { method: "POST", body: JSON.stringify({ challenger_id: H, opponent_id: "b0700000-0000-4000-8000-00000000000" + n, challenger_name: "BH", opponent_name: "Bot",
    challenger_username: "bh" + run, opponent_username: user, deck_a: DECK, target: 4 }) }, TH)).data[0];
  const stato = async (d) => (await rest("duels?id=eq." + d.id)).data[0].status;
  const ancoraGiuly = await sfidaBot(2, "giuly_star");
  await sveglia(SEG, { subito: true });
  ok("lo stesso bot non accetta una seconda partita mentre la prima è in corso", (await stato(ancoraGiuly)) === "pending");
  const terza = await sfidaBot(4, "sofi_orbita"); await sveglia(SEG, { subito: true });
  ok("terza partita del giorno con i bot: accettata", (await stato(terza)) === "in_corso");
  for (let i = 0; i < 7; i++) await rest("duels", { method: "POST", body: JSON.stringify({ challenger_id: H, opponent_id: "b0700000-0000-4000-8000-000000000001", challenger_name: "BH", opponent_name: "Leo",
    challenger_username: "bh" + run, opponent_username: "leo_spin", deck_a: DECK, deck_b: DECK, target: 4, status: "finito", winner: H, score_a: 4, score_b: 0 }) });
  const quarta = await sfidaBot(5, "marco_titano"); await sveglia(SEG, { subito: true });
  ok("undicesima sfida del giorno ai bot: resta in attesa", (await stato(quarta)) === "pending");
  await rest("duels?id=eq." + quarta.id, { method: "PATCH", body: JSON.stringify({ created_at: new Date(Date.now() - 13 * 3600000).toISOString() }) });
  await sveglia(SEG, { subito: true });
  ok("dopo 12 ore senza posto il bot rifiuta", (await stato(quarta)) === "rifiutato");
  // Sfida mandata da un bot (forza: salta orario e sorteggio)
  const s2 = await sveglia(SEG, { forza: true });
  ok("chi ha appena giocato con un bot non riceve subito un'altra sfida", !(await rest("duels?opponent_id=eq." + H + "&status=eq.pending")).data.length);
  const arrivata = (await rest("duels?opponent_id=eq." + H2 + "&status=eq.pending")).data;
  ok("un bot sfida chi è attivo", s2.status === 200 && arrivata.length === 1 && ids5.includes(arrivata[0].challenger_id), JSON.stringify(s2.data));
  ok("un bot sfida anche chi gioca solo tornei", (await rest("duels?opponent_id=eq." + H3 + "&status=eq.pending")).data.length === 1);
  ok("chi è solo iscritto a un torneo, senza giocare, non riceve sfide", !(await rest("duels?opponent_id=eq." + H4)).data.length);
  await sveglia(SEG, { forza: true });
  ok("non più di una sfida dai bot ogni 2 giorni", (await rest("duels?opponent_id=eq." + H2 + "&status=eq.pending")).data.length === 1);
  // Bot contro bot: la sveglia forzata ne crea una, il bot sfidato accetta e si gioca una battle per giro
  const traBot = `duels?challenger_id=in.(${ids5})&opponent_id=in.(${ids5})&status=in.(pending,in_corso)`;
  const tb = (await rest(traBot)).data;
  ok("i bot si sfidano tra loro (al massimo 2 alla volta)", tb.length >= 1 && tb.length <= 2, tb.length);
  const x = tb[0];
  ok("il bot sfidante sceglie combo nuove (3, pezzi diversi)", x.deck_a.combos.length === 3 && new Set(x.deck_a.combos.map((c) => c.lama)).size === 3);
  await rest("duels?id=eq." + x.id, { method: "PATCH", body: JSON.stringify({ created_at: new Date(Date.now() - 5 * 60000).toISOString() }) });
  await sveglia(SEG);
  let y = (await rest("duels?id=eq." + x.id)).data[0];
  ok("tra bot: accettata, con un'altra lista di combo", y.status === "in_corso" && y.deck_b.combos.length === 3, y.status);
  ok("tra bot: una battle per giro", (y.battles || []).length === 1, (y.battles || []).length);
  for (let i = 0; i < 25 && y.status === "in_corso"; i++) { await sveglia(SEG); y = (await rest("duels?id=eq." + x.id)).data[0]; }
  ok("tra bot: la partita arriva alla fine", y.status === "finito" && !!y.winner, y.status);
} finally {
  await rest(`duels?challenger_id=in.(${ids5})&opponent_id=in.(${ids5})`, { method: "DELETE" });
  await rest("matches?tournament_id=eq." + tor.id, { method: "DELETE" });
  await rest("tournaments?id=eq." + tor.id, { method: "DELETE" });
  for (const X of [H, H2, H3, H4]) {
    await rest("duels?or=(challenger_id.eq." + X + ",opponent_id.eq." + X + ")", { method: "DELETE" });
    await rest("profiles?id=eq." + X, { method: "DELETE" });
    await fetch(API + "/auth/v1/admin/users/" + X, { method: "DELETE", headers: adminH });
  }
  await rest("sveglia?id=eq.1", { method: "PATCH", body: JSON.stringify({ segreto: sv ? sv.segreto : null }) });
}
console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
