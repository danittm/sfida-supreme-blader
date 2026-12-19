// Torneo completo a 4 giocatori SOLO sulla copia locale.
// L'organizzatore è nel browser vero (è il suo sito che fa partire i turni:
// svizzera, semifinali, finale e 3° posto); le partite si giocano tramite la
// funzione "gioca", come fa il sito. Alla fine controlla classifica ed eliminati.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/torneo-locale.mjs
import { createRequire } from "module";
import { spawn, execSync } from "child_process";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const env = Object.fromEntries(execSync("supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  .split("\n").map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const API = env.API_URL, ANON = env.ANON_KEY, SERVICE = env.SERVICE_ROLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API || "")) { console.log("Non è la copia locale: mi fermo"); process.exit(1); }
const SITE = "http://127.0.0.1:8765/index.html";
const PW = "Prova-locale-123";
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adminH = { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" };
async function rest(path, opts = {}, token = null) {
  const h = token ? { apikey: ANON, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "return=representation" }
                  : { ...adminH, Prefer: "return=representation" };
  const r = await fetch(API + "/rest/v1/" + path, { ...opts, headers: { ...h, ...(opts.headers || {}) } });
  const t = await r.text();
  return { status: r.status, data: t ? JSON.parse(t) : null };
}
async function gioca(tok, body) {
  const r = await fetch(API + "/functions/v1/gioca", { method: "POST",
    headers: { apikey: ANON, Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) };
}
const DECK = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" },
  { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };

const run = Date.now().toString(36);
const N = Number(process.env.GIOCATORI || 4); // 5 = con turno di riposo
const nomi = ["Org", "Bea", "Ciro", "Dora", "Ezio", "Fede"].slice(0, N);
const utenti = [];
for (const n of nomi) {
  const email = `torneo-${n.toLowerCase()}-${run}@test.local`;
  const u = await (await fetch(API + "/auth/v1/admin/users", { method: "POST", headers: adminH, body: JSON.stringify({ email, password: PW, email_confirm: true }) })).json();
  const tk = await (await fetch(API + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PW }) })).json();
  utenti.push({ nome: n, id: u.id, email, tok: tk.access_token });
}
const tokDi = Object.fromEntries(utenti.map((u) => [u.id, u.tok]));
await rest("profiles", { method: "POST", body: JSON.stringify(utenti.map((u) => ({ id: u.id, display_name: u.nome + run.slice(-3), username: u.nome.toLowerCase() + run }))) });
const org = utenti[0];
const t = (await rest("tournaments", { method: "POST", body: JSON.stringify({ code: "Q" + run.slice(-5).toUpperCase(), name: "Torneo a 4", organizer: org.id }) }, org.tok)).data[0];
for (const u of utenti) await rest("tournament_players", { method: "POST", body: JSON.stringify({ tournament_id: t.id, profile_id: u.id, display_name: u.nome, bey_type: "attacco", deck: DECK }) }, u.tok);

const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: process.cwd(), stdio: "ignore" });
await sleep(1000);
const browser = await chromium.launch();
const errori = [];
try {
  const page = await (await browser.newContext()).newPage();
  page.on("console", (m) => { if (m.type() === "error") errori.push(m.text()); });
  page.on("pageerror", (e) => errori.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} }); // guida passo passo spenta: la prova tutorial-locale.mjs la controlla
  await page.addInitScript(() => window.addEventListener("unhandledrejection", (e) => console.error("promessa fallita: " + (e.reason && (e.reason.stack || e.reason.message) || e.reason))));
  await page.goto(SITE);
  await page.waitForFunction(() => window.supabase);
  // login dell'organizzatore nella pagina (stessa memoria del gioco), poi ricarico
  await page.evaluate(async ({ email, pw }) => {
    const key = (document.documentElement.innerHTML.match(/SB_ANON = "(eyJ[^"]+)";\s*\n\s*}/) || [])[1];
    const sb = window.supabase.createClient("http://127.0.0.1:54321", key);
    await sb.auth.signInWithPassword({ email, password: pw });
  }, { email: org.email, pw: PW });
  await page.reload(); await sleep(3000);
  await page.evaluate(() => document.getElementById("btn-tm-online").click());
  await page.waitForSelector(".tourney-row", { state: "attached", timeout: 15000 });
  await page.evaluate(() => document.querySelector(".tourney-row").click());
  await page.waitForSelector("#btn-onl-start", { state: "visible", timeout: 15000 });
  await page.click("#btn-onl-start");
  await sleep(2000);
  const t1 = (await rest("tournaments?id=eq." + t.id)).data[0];
  ok("l'organizzatore avvia il torneo dal sito", t1.status === "svizzera" && t1.current_round === 1 && t1.swiss_rounds === 3 && t1.cut_size === 4, JSON.stringify(t1));

  // Si giocano le partite man mano che il sito dell'organizzatore le crea
  const inizio = Date.now();
  let giocate = 0;
  while (Date.now() - inizio < 8 * 60000) {
    const tt = (await rest("tournaments?id=eq." + t.id)).data[0];
    if (tt.status === "finito") break;
    const aperte = (await rest(`matches?tournament_id=eq.${t.id}&status=in.(da_giocare,in_corso)&player_b=not.is.null`)).data;
    if (!aperte.length) { await sleep(1500); continue; }
    for (const m of aperte) {
      for (let k = 0; k < 40; k++) {
        const r = (await rest("matches?id=eq." + m.id)).data[0];
        if (r.status === "finito") { giocate++; break; }
        // Partite a 7: prima il veto (LOGICHE 6 bis), poi ordini di 2 combo
        if (r.con_veto && !(typeof r.veti.a === "number" && typeof r.veti.b === "number")) {
          if (r.veti.a == null) await gioca(tokDi[r.player_a], { azione: "veto", tipo: "partita", id: r.id, combo: 0 });
          if (r.veti.b == null) await gioca(tokDi[r.player_b], { azione: "veto", tipo: "partita", id: r.id, combo: 2 });
          continue;
        }
        const k = r.con_veto ? 2 : 3, g = Math.floor(r.battles.length / k);
        if (!r.orders_a[g]) await gioca(tokDi[r.player_a], { azione: "ordine", tipo: "partita", id: r.id, gruppo: g, perm: k === 2 ? [0, 1] : [0, 1, 2] });
        if (!r.orders_b[g]) await gioca(tokDi[r.player_b], { azione: "ordine", tipo: "partita", id: r.id, gruppo: g, perm: k === 2 ? [1, 0] : [2, 1, 0] });
        if (!r.move_a) await gioca(tokDi[r.player_a], { azione: "mossa", tipo: "partita", id: r.id, pos: 20 + Math.random() * 70 });
        if (!r.move_b) await gioca(tokDi[r.player_b], { azione: "mossa", tipo: "partita", id: r.id, pos: 20 + Math.random() * 70 });
      }
    }
  }
  const tf = (await rest("tournaments?id=eq." + t.id)).data[0];
  const ms = (await rest(`matches?tournament_id=eq.${t.id}&order=created_at`)).data;
  const fasi = ms.map((m) => m.phase + m.round).join(",");
  ok("torneo arrivato alla fine (status finito)", tf.status === "finito", `stato ${tf.status} round ${tf.current_round}, partite: ${fasi}`);
  ok("3 turni di svizzera, 2 semifinali, finale e 3° posto",
    ms.filter((m) => m.phase === "svizzera").length === 3 * Math.ceil(N / 2) && ms.filter((m) => m.phase === "eliminazione").length === 2 &&
    ms.filter((m) => m.phase === "finale").length === 1 && ms.filter((m) => m.phase === "terzo").length === 1, fasi);
  if (N % 2) ok("turni di riposo: vittoria a tavolino", ms.filter((m) => !m.player_b).length === 3 && ms.filter((m) => !m.player_b).every((m) => m.status === "finito" && m.winner === m.player_a));
  ok("tutte le partite finite con un vincitore", ms.every((m) => m.status === "finito" && m.winner), "");
  const cl = (await rest("tournament_players?tournament_id=eq." + t.id)).data;
  const vinte = (pid) => ms.filter((m) => m.winner === pid).length;
  const punti = (pid) => ms.filter((m) => m.player_b).reduce((s, m) => s + (m.player_a === pid ? m.score_a : m.player_b === pid ? m.score_b : 0), 0);
  ok("vittorie in classifica = partite vinte", cl.every((p) => p.wins === vinte(p.profile_id)), JSON.stringify(cl.map((p) => [p.wins, vinte(p.profile_id)])));
  ok("punti battle in classifica = somma dei punti", cl.every((p) => p.battle_points === punti(p.profile_id)));
  const fin = ms.find((m) => m.phase === "finale");
  const campione = cl.find((p) => p.profile_id === fin.winner);
  ok("il campione non è eliminato, gli altri 3 della fase finale sì", campione && !campione.eliminated && cl.filter((p) => p.eliminated).length === 3,
    JSON.stringify(cl.map((p) => p.eliminated)));
  const gravi = errori.filter((e) => !/favicon|Failed to load resource/i.test(e));
  ok("nessun errore JavaScript nel sito dell'organizzatore", gravi.length === 0, gravi.slice(0, 5).join(" | "));
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message);
} finally {
  await browser.close();
  server.kill();
  await rest("matches?tournament_id=eq." + t.id, { method: "DELETE" });
  await rest("tournament_players?tournament_id=eq." + t.id, { method: "DELETE" });
  await rest("tournaments?id=eq." + t.id, { method: "DELETE" });
  await rest(`profiles?id=in.(${utenti.map((u) => u.id).join(",")})`, { method: "DELETE" });
  for (const u of utenti) await fetch(API + "/auth/v1/admin/users/" + u.id, { method: "DELETE", headers: adminH });
}
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
