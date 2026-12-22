// Prova SOLO sulla copia locale: dove porta il tocco su una notifica
// (indirizzo ?apri=… o messaggio del service worker) e ordine delle pagine
// aperte dalla barra in Home (prima gli inviti ricevuti, poi «crea»).
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/notifiche-locale.mjs
import { createRequire } from "module";
import { spawn, execSync } from "child_process";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const env = Object.fromEntries(execSync("supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  .split("\n").map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const API = env.API_URL, SERVICE = env.SERVICE_ROLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API || "")) { console.log("Non è la copia locale: mi fermo"); process.exit(1); }
const SITE = "http://127.0.0.1:8765/index.html";
const MAIL = "http://127.0.0.1:54324/api/v1";
const run = Date.now().toString(36);
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adminH = { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json", Prefer: "return=representation" };
const rest = async (path, opts = {}) => { const r = await fetch(API + "/rest/v1/" + path, { ...opts, headers: { ...adminH, ...(opts.headers || {}) } }); const t = await r.text(); return t ? JSON.parse(t) : null; };

async function registra(browser, nome, user, email, errori) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errori.push(nome + ": " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errori.push(nome + ": " + m.text()); });
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  await page.goto(SITE);
  await page.waitForFunction(() => window.supabase && document.getElementById("btn-onl-register"));
  await page.evaluate(({ nome, user, email }) => {
    document.getElementById("auth-tab-register").click();
    document.getElementById("onl-name").value = nome;
    document.getElementById("onl-username").value = user;
    document.getElementById("onl-email").value = email;
    document.getElementById("btn-onl-register").click();
  }, { nome, user, email });
  let code = null;
  for (let i = 0; i < 30 && !code; i++) {
    const r = await (await fetch(MAIL + "/search?query=" + encodeURIComponent("to:" + email))).json();
    if (r.messages && r.messages.length) { const m = await (await fetch(MAIL + "/message/" + r.messages[0].ID)).json(); const c = (m.Text || m.HTML || "").match(/\b(\d{6})\b/); if (c) code = c[1]; }
    if (!code) await sleep(500);
  }
  await page.evaluate((code) => { document.getElementById("onl-code").value = code; document.getElementById("btn-onl-verify").click(); }, code);
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.includes("auth-token")), null, { timeout: 15000 });
  await sleep(2500);
  const id = await page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.includes("auth-token")); return JSON.parse(localStorage.getItem(k)).user.id; });
  // Account «di prima» del 23/12: qui si provano le pagine di Tornei e Club, non gli sblocchi graduali dei nuovi (percorso-locale)
  await rest("profiles?id=eq." + id, { method: "PATCH", body: JSON.stringify({ created_at: "2026-12-20T10:00:00+01:00" }) });
  await page.reload(); await sleep(2500);
  return { ctx, page, id };
}
const attiva = (page) => page.evaluate(() => (document.querySelector(".screen.active") || {}).id);
const aspettaSchermata = (page, id, ms = 15000) => page.waitForFunction((id) => (document.querySelector(".screen.active") || {}).id === id, id, { timeout: ms }).then(() => true, () => false);
const prima = (page, a, b) => page.evaluate(({ a, b }) => !!(document.querySelector(a).compareDocumentPosition(document.querySelector(b)) & Node.DOCUMENT_POSITION_FOLLOWING), { a, b });
const aperta = (page, id) => page.evaluate((id) => document.getElementById(id).classList.contains("open"), id);

const DECK = { combos: [
  { lama: "squalo", ratchet: "5-70", punta: "rush" },
  { lama: "cavaliere", ratchet: "4-60", punta: "needle" },
  { lama: "mago", ratchet: "3-60", punta: "ball" },
], lega: null };

const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: process.cwd(), stdio: "ignore" });
await sleep(1000);
const browser = await chromium.launch();
const errori = [];
try {
  const A = await registra(browser, "NotA" + run.slice(-4), "nota" + run, "nota" + run + "@test.local", errori);
  const B = await registra(browser, "NotB" + run.slice(-4), "notb" + run, "notb" + run + "@test.local", errori);
  // B sfida A (dati finti, con la chiave di servizio solo in locale)
  const duel = (await rest("duels", { method: "POST", body: JSON.stringify({ challenger_id: B.id, opponent_id: A.id, challenger_name: "NotB", opponent_name: "NotA",
    challenger_username: "notb" + run, opponent_username: "nota" + run, deck_a: DECK, target: 4 }) }))[0];
  ok("sfida finta creata", !!(duel && duel.id));

  // Ordine della pagina duelli (17/12): ricevute, Nuova sfida, Richieste aperte, in corso, finiti
  ok("duelli: sfide ricevute prima di «Nuova sfida»", await prima(A.page, "#duel-fold-received", "#duel-fold-new"));
  ok("duelli: «Nuova sfida» prima dei miei duelli", await prima(A.page, "#duel-fold-new", "#duel-fold-live"));
  ok("tornei: scheda inviti prima di «I miei tornei»", await prima(A.page, "#tcard-invites", "#tcard-mine"));
  ok("club: scheda inviti prima di «I miei club»", await prima(A.page, "#ccard-invites", "#ccard-mine"));

  // Notifica «Ti ha sfidato!» con il gioco chiuso: indirizzo ?apri=sfide
  await A.page.goto(SITE + "?apri=sfide");
  ok("?apri=sfide: pagina duelli", await aspettaSchermata(A.page, "screen-online-duels"));
  await A.page.waitForFunction(() => document.querySelectorAll("#duel-received .prow, #duel-received button").length > 0, null, { timeout: 10000 }).catch(() => {});
  const ric = await A.page.evaluate(() => { const r = document.getElementById("duel-received").getBoundingClientRect(), f = document.querySelector("#duel-fold-new .mode-head").getBoundingClientRect(); return { n: document.getElementById("duel-received").textContent.length, sopra: r.top < f.top, aperta: document.getElementById("duel-fold-received").classList.contains("open") }; });
  ok("la sfida ricevuta si vede, già aperta, sopra «Nuova sfida»", ric.n > 0 && ric.sopra && ric.aperta, JSON.stringify(ric));
  ok("indirizzo ripulito dopo l'apertura", !(await A.page.evaluate(() => location.search)));

  // A accetta: poi notifica «È il tuo turno» del duello: ?apri=duello&id=
  await rest("duels?id=eq." + duel.id, { method: "PATCH", body: JSON.stringify({ deck_b: DECK, status: "in_corso" }) });
  await A.page.goto(SITE + "?apri=duello&id=" + duel.id);
  ok("?apri=duello: si apre proprio quel duello", await aspettaSchermata(A.page, "screen-online-duel"));

  // Notifica di invito a un torneo: ?apri=tornei → scheda inviti aperta
  await A.page.goto(SITE + "?apri=tornei");
  ok("?apri=tornei: pagina tornei", await aspettaSchermata(A.page, "screen-online-menu"));
  await sleep(500);
  ok("…con la scheda inviti aperta", await aperta(A.page, "tcard-invites"));

  // Gioco già aperto: il service worker manda il messaggio
  await A.page.goto(SITE);
  await sleep(3000);
  await A.page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { tipo: "apri", url: location.origin + "/index.html?apri=club" } })));
  ok("messaggio dal service worker: pagina club", await aspettaSchermata(A.page, "screen-clubs"));
  await sleep(500);
  ok("…con la scheda inviti ai club aperta", await aperta(A.page, "ccard-invites"));

  // Barra in basso: Tornei → elenco dei tornei aperti
  await A.page.goto(SITE); await sleep(3000);
  await A.page.evaluate(() => document.getElementById("tab-tornei").click());
  await sleep(500);
  ok("barra «Tornei»: pagina tornei sui tornei aperti", (await attiva(A.page)) === "screen-online-menu" && await aperta(A.page, "tcard-open"));

  // Guida passo passo: non si apre sopra una notifica
  const C = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pc = await C.newPage();
  await pc.goto(SITE + "?apri=sfide");
  await sleep(3000);
  ok("aperto da notifica: la guida non compare", !(await pc.evaluate(() => document.getElementById("tut-layer").classList.contains("show"))));
  await C.close();

  // pulizia dei dati finti
  await rest("duels?id=eq." + duel.id, { method: "DELETE" });
  ok("nessun errore JavaScript", errori.filter((e) => !/favicon|Failed to load resource/i.test(e)).length === 0, errori.join(" | ").slice(0, 500));
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message.split("\n").slice(0, 8).join(" / "));
} finally {
  await browser.close();
  server.kill();
}
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
