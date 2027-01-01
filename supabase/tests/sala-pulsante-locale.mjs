// Sala del torneo: «Gioca contro…» si vede appena si apre la sala, senza scorrere, anche con 16 iscritti.
// Supabase FINTO, nessun dato vero.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/sala-pulsante-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const PORTA = process.env.PORTA || "8788", SITO = "http://127.0.0.1:" + PORTA + "/index.html", SB = "http://127.0.0.1:54321", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) pass++; else fail++; console.log((cond ? "PASS " : "FAIL ") + nome + (cond || !extra ? "" : " — " + extra)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const id = (n) => "11111111-1111-4111-8111-" + String(n).padStart(12, "0"), mid = (n) => "55555555-5555-4555-8555-" + String(n).padStart(12, "0"), TID = "99999999-9999-4999-8999-999999999999";
const ME = id(1), min = (m) => new Date(Date.now() + m * 6e4).toISOString();
const DECK = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), ora = Math.floor(Date.now() / 1000);
const USER = { id: ME, aud: "authenticated", role: "authenticated", email: "prova@esempio.it", app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" };
const SESSIONE = { access_token: b64({ alg: "HS256" }) + "." + b64({ sub: ME, role: "authenticated", exp: ora + 3600 }) + ".x", token_type: "bearer", expires_in: 3600, expires_at: ora + 3600, refresh_token: "r", user: USER };
const NOMI = ["Prova", "Guglielmo Alessandro", "Ada", "Bea", "Ciro", "Dino", "Eva", "Fabio", "Gaia", "Hugo", "Ines", "Luca", "Mara", "Nino", "Olga", "Pino"];
const PROFILI = NOMI.map((n, i) => ({ id: id(i + 1), display_name: n, username: "g" + (i + 1), username_default: false, deck: DECK, created_at: min(-9999) }));
const ISCRITTI = PROFILI.map((p, i) => ({ id: id(100 + i), tournament_id: TID, profile_id: p.id, display_name: p.display_name, bey_type: "attacco", deck: DECK, wins: 0, battle_points: 0, buchholz: 0, eliminated: false, created_at: min(-500 + i) }));
const partita = (n, a, b, stato = "da_giocare") => ({ id: mid(n), tournament_id: TID, phase: "svizzera", round: 1, player_a: a, player_b: b, status: stato, score_a: stato === "finito" ? 4 : 0, score_b: 0, winner: stato === "finito" ? a : null, battles: [], orders_a: [], orders_b: [], target: 4, created_at: min(-1) });
const altre = [2, 3, 4, 5, 6, 7, 8].map((n) => partita(n, id(n * 2 - 1), id(n * 2)));
const server = spawn("python3", ["-m", "http.server", PORTA, "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch();
await sleep(800);
async function caso(nome, vp, mia, { stato = "svizzera", tema = "light" } = {}) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: FOTO ? 2 : 1, colorScheme: tema }), p = await ctx.newPage(), errori = [];
  const T = { id: TID, code: "PROVA5", name: "Torneo di prova", organizer: id(5), max_players: 16, status: stato, current_round: stato === "svizzera" ? 1 : 0, swiss_rounds: 4, cut_size: 4, minuti_turno: 15, turno_scade: stato === "svizzera" ? min(12) : null, inizio_il: min(stato === "svizzera" ? -3 : 60), iscrizioni_fino: min(stato === "svizzera" ? -8 : 55), aperto: true, ufficiale: true, avvisi: {}, created_at: min(-999) };
  p.on("pageerror", (e) => errori.push(e.message));
  await p.addInitScript((s) => { localStorage.setItem("sb-127-auth-token", JSON.stringify(s)); localStorage.setItem("ssb_tutorial", '{"never":true}'); }, SESSIONE);
  await p.route(SB + "/**", async (route) => {
    const q = route.request(), u = new URL(q.url()), via = u.pathname, uno = /pgrst\.object/.test(q.headers()["accept"] || "");
    const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, json = (b) => route.fulfill({ status: 200, contentType: "application/json", headers: H, body: JSON.stringify(b) });
    const righe = (l) => { const f = u.searchParams.get("id") || ""; if (f.startsWith("eq.")) l = l.filter((x) => x.id === f.slice(3)); return json(uno ? l[0] || null : l); };
    if (q.method() === "OPTIONS") return route.fulfill({ status: 200, headers: H });
    if (via === "/auth/v1/user") return json(USER);
    if (via === "/auth/v1/token") return json(SESSIONE);
    if (via === "/rest/v1/profiles") return righe(PROFILI);
    if (via === "/rest/v1/tournaments") return righe([T]);
    if (via === "/rest/v1/tournament_players") return json(uno ? ISCRITTI[0] : ISCRITTI);
    if (via === "/rest/v1/matches") return righe(stato === "svizzera" ? [...altre, ...(mia ? [mia] : [])] : []);
    if (via === "/rest/v1/percorso") { const r = { tappe: {}, premio_il: min(-99) }; return json(uno ? r : [r]); }
    if (via.startsWith("/functions/")) return json({});
    return json(uno ? null : []);
  });
  await p.goto(SITO); await sleep(1500);
  await p.click("#tab-tornei"); await sleep(1200);
  await p.locator(".screen.active button:visible", { hasText: "I miei" }).first().click(); await sleep(900);
  await p.locator("button:visible", { hasText: "Apri la sala" }).first().click();
  await p.waitForSelector("#onl-room-players .prow", { timeout: 10000 }); await sleep(600);
  const r = await p.evaluate(() => {
    const b = document.getElementById("btn-onl-mymatch"), q = b.getBoundingClientRect(), barra = document.getElementById("tabbar").getBoundingClientRect();
    const fine = barra.height ? Math.min(innerHeight, barra.top) : innerHeight;
    return { vede: q.height > 0, testo: b.textContent, grigio: b.classList.contains("ghost"), intero: scrollY === 0 && q.top >= 0 && q.bottom <= fine, y: Math.round(q.top), fine, alto: Math.round(q.height), largo: document.documentElement.scrollWidth <= innerWidth };
  });
  if (FOTO) await p.screenshot({ path: FOTO + "/" + nome + ".png" });
  if (mia && !r.grigio) { await p.click("#btn-onl-mymatch", { timeout: 5000 }); await sleep(600); r.apre = await p.evaluate(() => document.getElementById("screen-online-match").classList.contains("active")); }
  await ctx.close();
  console.log("  " + nome + ":", JSON.stringify(r));
  ok(nome + ": nessun errore JavaScript, niente fuori dai lati", errori.length === 0 && r.largo, errori.join(" | "));
  return r;
}
try {
  const G = { width: 390, height: 797 }, S = { width: 375, height: 667 }, da = partita(1, ME, id(2));
  for (const [n, vp, tema] of [["da-giocare-iphone12", G, "light"], ["da-giocare-scuro", G, "dark"], ["da-giocare-piccolo", S, "light"]]) {
    const r = await caso(n, vp, da, { tema });
    ok(n + ": «Gioca contro…» si vede intero senza scorrere", r.vede && r.intero && /^Gioca contro Guglielmo/.test(r.testo) && !r.grigio, JSON.stringify(r));
    ok(n + ": il tocco apre la partita", r.apre === true);
  }
  const fatta = await caso("finita", G, partita(1, ME, id(2), "finito"));
  ok("partita finita: lo dice in alto, in grigio", fatta.intero && fatta.grigio && /è finita/.test(fatta.testo));
  const riposo = await caso("riposo", G, partita(1, ME, null, "finito"));
  ok("riposo: lo dice in alto, in grigio", riposo.intero && riposo.grigio && /riposi/.test(riposo.testo));
  ok("eliminato o solo spettatore: nessun pulsante", !(await caso("senza-partita", G, null)).vede);
  ok("iscrizioni aperte: nessun pulsante", !(await caso("iscrizioni", G, null, { stato: "iscrizione" })).vede);
} catch (e) { ok("eccezione: " + e.message.split("\n")[0], false); } finally { await browser.close(); server.kill(); }
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
