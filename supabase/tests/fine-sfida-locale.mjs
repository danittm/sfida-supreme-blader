// Fine della sfida (richiesta di Daniele del 2/1/2027): le stelle si accendono a tutto schermo, una volta sola, e la pagina
// finale sta in una schermata, come la scelta dell'ordine. Duelli e partite di torneo. Supabase FINTO: nessun dato vero, non serve la copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/fine-sfida-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const PORTA = process.env.PORTA || "8799", SITO = "http://127.0.0.1:" + PORTA + "/index.html", SB = "http://127.0.0.1:54321", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) pass++; else fail++; console.log((cond ? "PASS " : "FAIL ") + nome + (cond || !extra ? "" : " — " + (typeof extra === "string" ? extra : JSON.stringify(extra)))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), min = (m) => new Date(Date.now() + m * 6e4).toISOString();
const ME = "11111111-1111-4111-8111-111111111111", OPP = "22222222-2222-4222-8222-222222222222", DID = "33333333-3333-4333-8333-333333333333", TID = "99999999-9999-4999-8999-999999999999";
const c = [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], DECK = { combos: c, lega: "difesa" };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), ora = Math.floor(Date.now() / 1000);
const USER = { id: ME, aud: "authenticated", role: "authenticated", email: "prova@esempio.it", app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" };
const SESSIONE = { access_token: b64({ alg: "HS256" }) + "." + b64({ sub: ME, role: "authenticated", exp: ora + 3600 }) + ".x", token_type: "bearer", expires_in: 3600, expires_at: ora + 3600, refresh_token: "r", user: USER };
const PROFILI = [{ id: ME, display_name: "Daniele Cantiere", username: "prova", username_default: false, deck: DECK, created_at: "2026-12-01T00:00:00Z" }, { id: OPP, display_name: "Guglielmo Alessandro", username: "guglielmo_nebula", username_default: false, deck: DECK, created_at: "2026-12-01T00:00:00Z" }];
const L = { dir: "dritto", pos: 47, incl: "piatto", label: "Buono", perfect: false, accuracy: 20 }, battles = (io) => [1, 2, 3].map((n) => { const w = n === 2 ? (io === ME ? OPP : ME) : io; return { n, winner: w, finish: { type: "over", name: "Nova", pts: 2 }, bey_a: c[n - 1], bey_b: c[n % 3], score_a: n === 3 ? 4 : 2, score_b: n === 1 ? 0 : 2, totals: [79, 52], c_a: 61, c_b: 50, urti: 0, quando: min(n - 3), launch_a: L, launch_b: L }; });
const duello = (vinco, k, quando) => ({ id: k ? DID.slice(0, -2) + String(k).padStart(2, "0") : DID, challenger_id: ME, opponent_id: OPP, challenger_name: "Daniele Cantiere", opponent_name: "Guglielmo Alessandro", challenger_username: "prova", opponent_username: "guglielmo_nebula", lampo: true, regola: "muro",
  deck_a: DECK, deck_b: DECK, orders_a: [], orders_b: [], battles: battles(vinco ? ME : OPP), score_a: vinco ? 4 : 2, score_b: vinco ? 2 : 4, target: 4, status: "finito", winner: vinco ? ME : OPP, created_at: quando || min(-3), updated_at: quando || min(0) });
// Come http.server, ma con una coda lunga: quello di serie perde file se più pagine caricano insieme, e la prova dava falsi rossi
const SERVER = "import sys,http.server as h\nclass S(h.ThreadingHTTPServer): request_queue_size=256\nS(('127.0.0.1',int(sys.argv[1])),h.SimpleHTTPRequestHandler).serve_forever()";
const server = spawn("python3", ["-c", SERVER, PORTA], { stdio: "ignore" }), browser = await chromium.launch();
await sleep(800);
async function apri(duelli, { vp = [390, 797], ridotto = false, lingua, partite = () => [], via = "?apri=duello&id=" + DID } = {}) {
  const p = await (await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, hasTouch: true, deviceScaleFactor: FOTO ? 2 : 1, reducedMotion: ridotto ? "reduce" : "no-preference" })).newPage(), errori = [];
  p.on("pageerror", (e) => errori.push(e.message));
  // 34 px liberi in basso, come sull'iPhone 12 aperto dall'icona
  if (vp[1] > 700) await (await p.context().newCDPSession(p)).send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: 34 } });
  await p.addInitScript(([s, l]) => { localStorage.setItem("sb-127-auth-token", JSON.stringify(s)); localStorage.setItem("ssb_tutorial", '{"never":true}'); if (l) localStorage.setItem("ssb_lingua", l); }, [SESSIONE, lingua]);
  const T = { id: TID, code: "PROVA5", name: "Torneo di prova", organizer: OPP, max_players: 4, status: "svizzera", current_round: 1, swiss_rounds: 2, cut_size: 2, avvisi: {}, created_at: min(-600) };
  const ISC = PROFILI.map((x, i) => ({ id: "44444444-4444-4444-8444-00000000000" + i, tournament_id: TID, profile_id: x.id, display_name: x.display_name, bey_type: "attacco", deck: DECK, wins: 0, battle_points: 0, buchholz: 0, eliminated: false, created_at: min(-500 + i) }));
  await p.route(SB + "/**", async (route) => {
    const q = route.request(), u = new URL(q.url()), v = u.pathname, uno = /pgrst\.object/.test(q.headers()["accept"] || ""), H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    const json = (b) => route.fulfill({ status: 200, contentType: "application/json", headers: H, body: JSON.stringify(b) }), righe = (l) => { const f = u.searchParams.get("id") || ""; if (f.startsWith("eq.")) l = l.filter((x) => x.id === f.slice(3)); if (u.searchParams.get("status") === "eq.finito") l = l.filter((x) => x.status === "finito"); return json(uno ? l[0] || null : l); };
    if (q.method() === "OPTIONS") return route.fulfill({ status: 200, headers: H });
    if (v === "/auth/v1/user") return json(USER); if (v === "/auth/v1/token") return json(SESSIONE);
    if (v === "/rest/v1/profiles") return righe(PROFILI); if (v === "/rest/v1/duels") return righe(duelli);
    if (v === "/rest/v1/tournaments") return righe([T]); if (v === "/rest/v1/tournament_players") return json(uno ? ISC[0] : ISC); if (v === "/rest/v1/matches") return righe(partite());
    if (v === "/rest/v1/percorso") { const r = { tappe: {}, premio_il: min(-99) }; return json(uno ? r : [r]); }
    if (v === "/rest/v1/stagione") { const r = { id: 1, da: "2026-11-01T00:00:00+01:00" }; return json(uno ? r : [r]); }
    if (v === "/rest/v1/premi") return json([{ id: "x-supernova-natale", tipo: "skin", kind: "lame", base: "squalo", nome: "Supernova Natale", immagine: "assets/premio-supernova-natale.jpg", punti: 50, stelle: 15, stato: "attivo", benvenuto: false, prezzo: null, creato_il: "2026-12-16T00:00:00Z" }]);
    if (v.startsWith("/functions/")) return json({});
    return json(uno ? null : []);
  });
  await p.goto(SITO + via); return { p, errori };
}
let nf = 0; const foto = (p, n) => FOTO ? p.screenshot({ path: `${FOTO}/${n}.png` }) : null;
const scena = (p) => p.evaluate(() => { const e = document.querySelector(".cu-stelle"); if (!e) return null; const r = e.getBoundingClientRect(), b = document.getElementById("cu-stelle-si").getBoundingClientRect(), cielo = e.querySelector(".cu-premi").getBoundingClientRect(), h = e.querySelector("h2").getBoundingClientRect();
  return { pieno: r.top === 0 && r.left === 0 && r.width === innerWidth && r.height === innerHeight, sopra: e.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)), dentro: b.bottom <= innerHeight && cielo.top >= 0 && cielo.bottom <= h.top, cielo: Math.round(cielo.height), su: e.querySelectorAll(".cp-s.su").length, testo: e.textContent }; });
const pagina = (p) => p.evaluate(() => { scrollTo(0, 0); return { scorre: document.documentElement.scrollHeight - innerHeight, largo: document.documentElement.scrollWidth - innerWidth, avanzo: innerHeight - Math.round([...document.querySelectorAll(".screen.active .btn")].filter((x) => x.offsetParent).pop().getBoundingClientRect().bottom), blocchi: [...document.querySelector(".screen.active").children].filter((x) => x.offsetHeight).map((x) => (x.id || x.className) + " " + x.offsetHeight) }; });
async function sfida(nome, vinco, o = {}, margine = 0) {
  const { p, errori } = await apri([duello(vinco)], o);
  await p.waitForSelector(".cu-stelle", { timeout: 20000 }); await sleep(900); await foto(p, nome + "-1-stelle");
  const a = await scena(p); ok(nome + ": le stelle a tutto schermo, sopra la pagina", a && a.pieno && a.sopra && a.dentro && a.cielo >= 150, a);
  ok(nome + ": dice com'è andata, stelle e XP", a && (o.lingua ? /You won!.*stars.*XP.*1 for the mission/ : vinco ? /Hai vinto!.*\+\d+ stell.*XP/ : /Bella partita!.*\+\d+ stell.*XP/).test(a.testo), a && a.testo);
  if (!o.ridotto) { await p.mouse.click(195, 200); await sleep(200); }
  const b = await scena(p); ok(nome + ": un tocco salta alla fine, tutte accese", b && b.su > 0 && b.su >= a.su && /\+[1-9]\d* XP$|\+[1-9]\d* XP/.test(b.testo), b); await sleep(500); await foto(p, nome + "-2-accese");
  await p.click("#cu-stelle-si"); await sleep(300); ok(nome + ": il tocco dopo chiude", !(await scena(p)));
  await sleep(3000); const m = await pagina(p); ok(nome + ": pagina finale in una schermata", m.scorre <= margine && m.largo <= 0, m); await foto(p, nome + "-3-pagina");
  ok(nome + ": rivincita, condividi e statistiche in vista", await p.isVisible("#btn-duel-rematch") && await p.isVisible("#duel-punti [data-condividi]") && await p.isVisible("#duel-history .partita-stat summary"));
  await p.evaluate(() => document.getElementById("btn-duel-arena-refresh").click()); await sleep(2200); ok(nome + ": aggiornando non torna", !(await scena(p)));
  await p.goto(SITO + "?apri=duello&id=" + DID); await p.waitForSelector(".punti-fine", { timeout: 20000 }); await sleep(2000); ok(nome + ": riaprendo la partita non torna", !(await scena(p)));
  ok(nome + ": nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
async function vecchia() {
  const { p } = await apri([duello(true, 0, min(-90))]); await p.waitForSelector(".punti-fine", { timeout: 20000 }); await sleep(2200);
  ok("partita finita da un'ora: niente scena, solo il riquadro", !(await scena(p))); await p.context().close();
}
async function ordine(nome, o = {}, extra = {}) {
  const { p, errori } = await apri([{ ...duello(true), status: "in_corso", winner: null, score_a: 2, score_b: 2, battles: battles(ME), ...extra }], o);
  await p.waitForSelector("#duel-main .order-btn", { timeout: 20000 }); await sleep(900); const m = await pagina(p); await foto(p, "ordine-" + nome);
  const tutto = await p.evaluate(() => { const b = [...document.querySelectorAll("#duel-main .btn")].pop().getBoundingClientRect(); return b.bottom <= innerHeight; });
  ok("ordine " + nome + ": combo e conferma in vista senza scorrere", tutto && m.largo <= 0, m); if (!o.vp) ok("ordine " + nome + ": tutta la pagina in una schermata", m.scorre <= 0, m);
  ok("ordine " + nome + ": nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
async function torneo() {
  const base = { id: "55555555-5555-4555-8555-555555555555", tournament_id: TID, phase: "svizzera", round: 1, player_a: ME, player_b: OPP, target: 4, deck_a: DECK, deck_b: DECK, orders_a: [0, 1, 2], orders_b: [0, 1, 2], created_at: min(-5) };
  let m = { ...base, status: "in_corso", score_a: 2, score_b: 2, winner: null, battles: battles(ME).slice(0, 2) };
  const { p, errori } = await apri([], { via: "", partite: () => [m] });
  await sleep(1500); await p.click("#tab-tornei"); await sleep(1200); await p.locator(".screen.active button:visible", { hasText: "I miei" }).first().click(); await sleep(900);
  await p.locator("button:visible", { hasText: "Apri la sala" }).first().click(); await p.waitForSelector("#onl-room-players .prow"); await sleep(600); await p.click("#btn-onl-mymatch"); await sleep(600);
  m = { ...base, status: "finito", score_a: 4, score_b: 2, winner: ME, battles: battles(ME) };
  await p.evaluate(() => document.getElementById("btn-onl-match-refresh").click());
  // Guarda lo scontro come un giocatore: tocca «avanti» finché arriva la fine
  const t0 = Date.now(); while (!(await scena(p)) && Date.now() - t0 < 60000) { await p.evaluate(() => { const b = [...document.querySelectorAll(".screen.active .btn, .tc-overlay .btn")].find((x) => x.offsetParent && /Salta|Avanti|Continua|Prossim|Risultato|Vai/i.test(x.textContent)); if (b) b.click(); }); await sleep(500); }
  const a = await scena(p); ok("torneo: vista l'ultima battle, stelle a tutto schermo", a && a.pieno && a.dentro && /Hai vinto!/.test(a.testo), a || await p.textContent(".screen.active"));
  if (a) { await foto(p, "torneo-1-stelle"); await p.mouse.click(195, 200); await sleep(200); if (await scena(p)) await p.click("#cu-stelle-si"); await sleep(3000); }
  const g = await pagina(p); ok("torneo: pagina finale in una schermata", g.scorre <= 0 && g.largo <= 0, g); await foto(p, "torneo-2-pagina");
  ok("torneo: nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
try {
  await Promise.all([sfida("vinta", true), sfida("persa", false), sfida("piccolo", true, { vp: [375, 667] }, 60), sfida("ridotto", true, { ridotto: true }), sfida("inglese", true, { lingua: "en" }), vecchia(), torneo()]);
  await Promise.all([ordine("duello"), ordine("amico", {}, { lampo: false }), ordine("piccolo", { vp: [375, 667] })]);
} catch (e) { ok("la prova arriva in fondo", false, e.message.slice(0, 400)); } finally { server.kill(); await browser.close(); }
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
