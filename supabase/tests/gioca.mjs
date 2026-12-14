// Test della funzione "gioca" SOLO sulla copia locale (supabase start).
// Crea utenti finti, gioca un duello e una partita di torneo fino alla fine
// passando dalla funzione, prova i tentativi di barare e poi cancella tutto.
// Uso: node supabase/tests/gioca.mjs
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
const [A, B, C] = await Promise.all(["a", "b", "c"].map((x) => creaUtente(`gioca-${x}-${run}@test.local`)));
await rest("profiles", { method: "POST", body: JSON.stringify([
  { id: A, display_name: "GA-" + run, username: "ga" + run }, { id: B, display_name: "GB-" + run, username: "gb" + run },
  { id: C, display_name: "GC-" + run, username: "gc" + run }]) });
const [TA, TB, TC] = await Promise.all(["a", "b", "c"].map((x) => token(`gioca-${x}-${run}@test.local`)));

try {
  // DUELLO: B sfida C, C accetta con le sue combo
  const ins = await rest("duels", { method: "POST", body: JSON.stringify({ challenger_id: B, opponent_id: C, challenger_name: "GB",
    opponent_name: "GC", challenger_username: "gb", opponent_username: "gc", deck_a: DECK, target: 4,
    luck_a: 0.65, luck_b: 0.10, winner: B, score_a: 3 }) }, TB);
  const duel = ins.data && ins.data[0];
  ok("B crea la sfida", ins.status === 201 && !!duel, JSON.stringify(ins.data).slice(0, 200));
  ok("la sfida nasce pulita (niente vincitore/punti/fortuna scelti dal browser)",
    duel && duel.winner === null && duel.score_a === 0 && duel.status === "pending" && !(duel.luck_a === 0.65 && duel.luck_b === 0.10));
  const acc = await rest("duels?id=eq." + duel.id, { method: "PATCH", body: JSON.stringify({ deck_b: DECK, status: "in_corso" }) }, TC);
  ok("C accetta la sfida", acc.status === 200 && acc.data[0].status === "in_corso");
  const id = duel.id;

  const anon = await fetch(FN, { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ azione: "risolvi", tipo: "duello", id }) });
  ok("senza login: 401", anon.status === 401);
  ok("estraneo: 403", (await gioca(TA, { azione: "ordine", tipo: "duello", id, gruppo: 0, perm: [0, 1, 2] })).status === 403);
  ok("ordine non valido: 400", (await gioca(TB, { azione: "ordine", tipo: "duello", id, gruppo: 0, perm: [0, 0, 1] })).status === 400);
  ok("lancio prima degli ordini: 409", (await gioca(TB, { azione: "mossa", tipo: "duello", id, pos: 85 })).status === 409);

  let battaglie = 0, giri = 0, nascosto = true, perfetto = true, provaBaro = null, tattiche = true, tattMia = null, tattErr = null;
  for (;;) {
    let d = (await rest("duels?id=eq." + id)).data[0];
    if (d.status === "finito" || giri++ > 30) break;
    const g = Math.floor(d.battles.length / 3);
    if (!d.orders_a[g]) await gioca(TB, { azione: "ordine", tipo: "duello", id, gruppo: g, perm: [2, 0, 1] });
    if (!d.orders_b[g]) await gioca(TC, { azione: "ordine", tipo: "duello", id, gruppo: g, perm: [1, 2, 0] });
    if (!tattErr) tattErr = [
      (await gioca(TB, { azione: "mossa", tipo: "duello", id, pos: 85, incl: "su" })).status,
      (await gioca(TB, { azione: "mossa", tipo: "duello", id, pos: 85, dir: "indietro" })).status,
    ];
    const m1 = await gioca(TB, { azione: "mossa", tipo: "duello", id, pos: 85, incl: "dx", dir: "rovescio" });
    if (!tattMia) tattMia = m1.data && m1.data.riga && m1.data.riga.move_a;
    // Ciò che C vede del duello prima di lanciare: niente lancio né ordine di B
    const visto = (await rest("duels?id=eq." + id, {}, TC)).data[0];
    if (JSON.stringify(visto.move_a) !== JSON.stringify({ pronto: true }) || visto.orders_a.some((o) => Array.isArray(o))) nascosto = false;
    if (JSON.stringify({ ...visto, battles: [] }).includes("rovescio")) nascosto = false; // le battle già risolte sono pubbliche
    if (!provaBaro) {
      provaBaro = {
        doppio: (await gioca(TB, { azione: "mossa", tipo: "duello", id, pos: 85 })).status,
        mio: m1.data && m1.data.riga && m1.data.riga.move_a && m1.data.riga.move_a.pos,
      };
    }
    const m2 = await gioca(TC, { azione: "mossa", tipo: "duello", id, pos: 5000 });
    if (m2.data && m2.data.battle) {
      battaglie++;
      if (!m2.data.battle.launch_a.perfect || m2.data.battle.launch_b.pos !== 100) perfetto = false;
      const bt = m2.data.battle;
      if (bt.launch_a.incl !== "dx" || bt.launch_a.dir !== "rovescio" || bt.launch_b.incl !== "piatto" || bt.launch_b.dir !== "dritto" ||
          bt.urti !== 0 || typeof bt.tatt_mod_a !== "number" || bt.finish && bt.finish.type === "xtreme" && bt.winner === B) tattiche = false;
    }
  }
  const fine = (await rest("duels?id=eq." + id)).data[0];
  ok("il duello arriva alla fine passando dal server", fine.status === "finito" && !!fine.winner && battaglie === fine.battles.length,
    `stato ${fine.status}, battle ${fine.battles.length}, risolte ${battaglie}`);
  ok("punteggio coerente con il vincitore", Math.max(fine.score_a, fine.score_b) >= 4 &&
    fine.winner === (fine.score_a >= 4 ? B : C));
  ok("l'avversario non vede lancio, tattica e ordine prima della battle", nascosto);
  ok("tattica non valida: 400 (inclinazione e direzione)", tattErr && tattErr[0] === 400 && tattErr[1] === 400, JSON.stringify(tattErr));
  ok("chi lancia rivede la SUA tattica", tattMia && tattMia.incl === "dx" && tattMia.dir === "rovescio", JSON.stringify(tattMia));
  ok("tattica nella battle (mancante = piatto e dritto) e nessun Xtreme di rovescio", tattiche);
  ok("lancio doppio nella stessa battle: 409", provaBaro.doppio === 409, "ricevuto " + provaBaro.doppio);
  ok("chi lancia rivede il SUO lancio vero", provaBaro.mio === 85);
  ok("precisione calcolata dal server (85 = perfetto, oltre 100 ridotto a 100)", perfetto);
  ok("ordini rivelati sulla riga a duello finito? no, restano segni", fine.orders_b.every((o) => o === true));
  const segreti = await rest("segreti_partita?partita_id=eq." + id, {}, TC);
  ok("tabella segreti non leggibile dal browser", segreti.status >= 400 || (Array.isArray(segreti.data) && segreti.data.length === 0));
  const miei = await rest("rpc/miei_segreti", { method: "POST", body: JSON.stringify({ p_tipo: "duello", p_ids: [id] }) }, TC);
  ok("miei_segreti dà a C solo il suo lato", miei.status === 200 && miei.data.length === 1 && miei.data[0].lato === "b");
  const miei2 = await rest("rpc/miei_segreti", { method: "POST", body: JSON.stringify({ p_tipo: "duello", p_ids: [id] }) }, TA);
  ok("miei_segreti non dà nulla all'estraneo", miei2.status === 200 && miei2.data.length === 0);
  ok("duello finito: niente altri lanci (409)", (await gioca(TB, { azione: "mossa", tipo: "duello", id, pos: 85 })).status === 409);

  // Tentativi di barare dal browser sul duello finito
  await rest("duels?id=eq." + id, { method: "PATCH", body: JSON.stringify({ winner: fine.winner === B ? C : B, score_a: 0, score_b: 9 }) }, TB);
  await rest("duels?id=eq." + id, { method: "PATCH", body: JSON.stringify({ winner: fine.winner === B ? C : B, score_a: 0, score_b: 9 }) }, TC);
  const dopo = (await rest("duels?id=eq." + id)).data[0];
  ok("nessuno dei due cambia vincitore e punti dal browser", dopo.winner === fine.winner && dopo.score_a === fine.score_a && dopo.score_b === fine.score_b);
  const del = await rest("duels?id=eq." + id, { method: "DELETE" }, fine.winner === B ? TC : TB);
  ok("chi perde non cancella il duello finito", (await rest("duels?id=eq." + id)).data.length === 1, "delete " + del.status);

  // TORNEO: B organizza, B e C iscritti, una partita
  const tid = (await rest("tournaments", { method: "POST", body: JSON.stringify({ code: "G" + run.slice(-5).toUpperCase(), name: "Torneo G", organizer: B, status: "svizzera" }) })).data[0].id;
  await rest("tournament_players", { method: "POST", body: JSON.stringify([
    { tournament_id: tid, profile_id: B, display_name: "GB-" + run, deck: DECK },
    { tournament_id: tid, profile_id: C, display_name: "GC-" + run, deck: DECK }]) });
  const tp = await rest("tournament_players?tournament_id=eq." + tid + "&profile_id=eq." + B, { method: "PATCH", body: JSON.stringify({ wins: 99, battle_points: 99 }) }, TB);
  ok("B non si dà vittorie in classifica", tp.data && tp.data[0] && tp.data[0].wins === 0, JSON.stringify(tp.data).slice(0, 120));
  const mi = await rest("matches", { method: "POST", body: JSON.stringify({ tournament_id: tid, phase: "svizzera", round: 1, player_a: B, player_b: C,
    status: "finito", winner: B, score_a: 4 }) }, TB);
  const match = mi.data && mi.data[0];
  ok("l'organizzatore crea la partita, ma pulita", mi.status === 201 && match.status === "da_giocare" && match.winner === null && match.score_a === 0,
    JSON.stringify(mi.data).slice(0, 200));
  const bye = await rest("matches", { method: "POST", body: JSON.stringify({ tournament_id: tid, phase: "svizzera", round: 1, player_a: C, player_b: null,
    status: "da_giocare" }) }, TB);
  ok("turno di riposo: vittoria a tavolino decisa dal database", bye.data && bye.data[0].status === "finito" && bye.data[0].winner === C);
  await rest("matches?id=eq." + match.id, { method: "PATCH", body: JSON.stringify({ deck_a: DECK }) }, TB);
  await rest("matches?id=eq." + match.id, { method: "PATCH", body: JSON.stringify({ deck_b: DECK }) }, TC);
  let mg = 0;
  for (let i = 0; i < 40; i++) {
    const m = (await rest("matches?id=eq." + match.id)).data[0];
    if (m.status === "finito") break;
    const g = Math.floor(m.battles.length / 3);
    if (!m.orders_a[g]) await gioca(TB, { azione: "ordine", tipo: "partita", id: match.id, gruppo: g, perm: [0, 1, 2] });
    if (!m.orders_b[g]) await gioca(TC, { azione: "ordine", tipo: "partita", id: match.id, gruppo: g, perm: [0, 1, 2] });
    await gioca(TB, { azione: "mossa", tipo: "partita", id: match.id, pos: 40 });
    const r2 = await gioca(TC, { azione: "mossa", tipo: "partita", id: match.id, pos: 85 });
    if (r2.data && r2.data.battle) mg++;
  }
  const mf = (await rest("matches?id=eq." + match.id)).data[0];
  ok("la partita di torneo arriva alla fine", mf.status === "finito" && !!mf.winner && mg === mf.battles.length);
  const cl = (await rest("tournament_players?tournament_id=eq." + tid)).data;
  const pB = cl.find((x) => x.profile_id === B), pC = cl.find((x) => x.profile_id === C);
  const vittB = mf.winner === B ? 1 : 0, vittC = (mf.winner === C ? 1 : 0) + 1; // +1 riposo
  ok("classifica calcolata dal database (vittorie e punti)", pB.wins === vittB && pC.wins === vittC &&
    pB.battle_points === mf.score_a && pC.battle_points === mf.score_b, JSON.stringify(cl.map((x) => [x.wins, x.battle_points])));
  await rest("matches?id=eq." + match.id, { method: "PATCH", body: JSON.stringify({ winner: mf.winner === B ? C : B }) }, TB);
  ok("l'organizzatore non cambia il vincitore", (await rest("matches?id=eq." + match.id)).data[0].winner === mf.winner);
  await rest("tournaments?id=eq." + tid, { method: "PATCH", body: JSON.stringify({ status: "iscrizione" }) }, TC);
  ok("un iscritto non riporta il torneo alle iscrizioni", (await rest("tournaments?id=eq." + tid)).data[0].status === "svizzera");

  await rest("matches?tournament_id=eq." + tid, { method: "DELETE" });
  await rest("tournament_players?tournament_id=eq." + tid, { method: "DELETE" });
  await rest("tournaments?id=eq." + tid, { method: "DELETE" });
} catch (e) {
  fail++; console.log("FAIL errore nel test: " + e.message);
} finally {
  await rest("segreti_partita?aggiornato=gte.2000-01-01&partita_id=not.is.null", { method: "DELETE" }).catch(() => {});
  await rest(`duels?or=(challenger_id.eq.${B},opponent_id.eq.${B})`, { method: "DELETE" });
  await rest(`tournament_invites?invitee_id=in.(${A},${B},${C})`, { method: "DELETE" });
  await rest(`profiles?id=in.(${A},${B},${C})`, { method: "DELETE" });
  for (const u of [A, B, C]) await fetch(API + "/auth/v1/admin/users/" + u, { method: "DELETE", headers: adminH });
}
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
