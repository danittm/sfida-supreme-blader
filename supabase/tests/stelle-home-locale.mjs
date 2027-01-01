// Le stelle in Home, nel Profilo e nel Cielo comprendono quelle del Percorso del Custode anche se le tappe arrivano tardi
// (difetto della 4.3: la Home si disegnava prima e restava con 2-4 stelle in meno). Supabase FINTO, nessun dato vero.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/stelle-home-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const PORTA = process.env.PORTA || "8787", SITO = "http://127.0.0.1:" + PORTA + "/index.html", SB = "http://127.0.0.1:54321", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) pass++; else fail++; console.log((cond ? "PASS " : "FAIL ") + nome + (cond || !extra ? "" : " — " + extra)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ME = "11111111-1111-4111-8111-111111111111", OPP = "22222222-2222-4222-8222-222222222222";
const DECK = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), ora = Math.floor(Date.now() / 1000);
const USER = { id: ME, aud: "authenticated", role: "authenticated", email: "prova@esempio.it", app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" };
const SESSIONE = { access_token: b64({ alg: "HS256" }) + "." + b64({ sub: ME, role: "authenticated", exp: ora + 3600 }) + ".x", token_type: "bearer", expires_in: 3600, expires_at: ora + 3600, refresh_token: "r", user: USER };
const PROFILO = { id: ME, display_name: "Prova", username: "prova", username_default: false, deck: DECK, created_at: new Date().toISOString() };
const DUELLO = { id: "33333333-3333-4333-8333-333333333333", challenger_id: ME, opponent_id: OPP, challenger_name: "Prova", opponent_name: "Igor", deck_a: DECK, deck_b: DECK, orders_a: [], orders_b: [],
  battles: [{ winner: ME, finish: { type: "xtreme", name: "Xtreme", pts: 3 } }, { winner: ME, finish: { type: "spin", name: "Spin", pts: 1 } }], score_a: 4, score_b: 0, target: 4, status: "finito", winner: ME, created_at: new Date(Date.now() - 3 * 864e5).toISOString() };
const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const server = spawn("python3", ["-m", "http.server", PORTA, "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch();
await sleep(800);
// ritardo = quanto tardano le tappe (ms)
async function caso(nome, ritardo, finito = null) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTO ? 2 : 1 }), p = await ctx.newPage(), errori = [];
  let tappe = { combo: "fatta", lanci: "fatta", partita: "fatta" };
  p.on("pageerror", (e) => errori.push(e.message));
  await p.addInitScript((s) => { localStorage.setItem("sb-127-auth-token", JSON.stringify(s)); localStorage.setItem("ssb_tutorial", '{"never":true}'); }, SESSIONE);
  await p.route(SB + "/**", async (route) => {
    const q = route.request(), u = new URL(q.url()).pathname, uno = /pgrst\.object/.test(q.headers()["accept"] || ""), json = (b) => route.fulfill({ status: 200, contentType: "application/json", headers: H, body: JSON.stringify(b) });
    if (q.method() === "OPTIONS") return route.fulfill({ status: 200, headers: H });
    if (u === "/auth/v1/user") return json(USER);
    if (u === "/auth/v1/token") return json(SESSIONE);
    if (u === "/rest/v1/profiles") return json(uno ? PROFILO : [PROFILO]);
    if (u === "/rest/v1/duels") return json(uno ? DUELLO : [DUELLO]);
    if (u === "/rest/v1/percorso") { await sleep(ritardo); return json(uno ? { tappe, premio_il: finito } : [{ tappe, premio_il: finito }]); }
    if (u === "/rest/v1/rpc/percorso_segna") { tappe = { ...tappe, [JSON.parse(q.postData()).p_tappa]: "fatta" }; return json({ tappe, premio_il: finito }); }
    if (u.startsWith("/functions/")) return json({});
    return json(uno ? null : []);
  });
  await p.goto(SITO);
  await p.waitForFunction(() => /stell/.test(document.getElementById("acct-xp").textContent), null, { timeout: 15000 });
  await sleep(ritardo + 1200);
  const n = (t) => +((t || "").match(/⭐ (\d+)/) || [])[1];
  const home = n(await p.textContent("#acct-xp")), prof = n(await p.textContent("#profile-xp"));
  const percorso = finito ? 0 : n(await p.textContent(".pc-num"));
  const lucchetti = await p.evaluate(() => document.querySelectorAll(".tab-lock").length);
  if (FOTO) await p.screenshot({ path: FOTO + "/" + nome + ".png" });
  await p.evaluate(() => document.querySelector("#acct-xp [data-premi]").click()); await sleep(1500);
  const cielo = +((await p.textContent("#premi-punti .xp-total")).match(/\d+/) || [])[0];
  await ctx.close();
  console.log("  " + nome + ":", JSON.stringify({ home, prof, cielo, percorso }));
  ok(nome + ": nessun errore JavaScript", errori.length === 0, errori.join(" | "));
  return { home, prof, cielo, percorso, lucchetti };
}
try {
  const [subito, tardi, finito] = await Promise.all([caso("tappe-subito", 0), caso("tappe-in-ritardo", 2500), caso("percorso-finito-in-ritardo", 2500, new Date().toISOString())]);
  ok("account nuovo: Tornei e Club con il lucchetto", tardi.lucchetti === 2, String(tardi.lucchetti));
  ok("percorso finito: via il lucchetto da Tornei e Club, anche se le tappe arrivano tardi", finito.lucchetti === 0, String(finito.lucchetti));
  ok("la prova ha tappe con stelle", tardi.percorso > 0);
  for (const k of ["home", "prof", "cielo"]) ok(k + ": stelle uguali dappertutto, anche con le tappe in ritardo", subito.cielo > subito.percorso && tardi[k] === subito.cielo && subito[k] === subito.cielo, JSON.stringify({ subito, tardi }));
} catch (e) { ok("eccezione: " + e.message.split("\n")[0], false); } finally { await browser.close(); server.kill(); }
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
