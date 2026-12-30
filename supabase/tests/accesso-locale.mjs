// Prova di cosa succede quando il server non riconosce l'accesso mentre si
// salva l'ordine di un duello online (errore «il tuo accesso è scaduto»).
// SOLO sulla copia locale, con un Supabase FINTO (le risposte le dà questa
// prova): non serve Supabase e non tocca nessun dato vero.
// Uso: python3 -m http.server 8765 --bind 127.0.0.1 (dalla cartella del gioco), poi
//      PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/accesso-locale.mjs
// Casi:
//  A. accesso chiuso dal server (rinnovo rifiutato): l'app esce da sola su
//     questo dispositivo, dice di rientrare e prepara l'accesso con l'email;
//  B. rinnovo riuscito ma il server dice ancora di no: messaggio
//     «non ha riconosciuto», si resta dentro;
//  C. rinnovo riuscito e il server accetta: l'ordine si salva senza errori;
//  D. rete assente proprio durante il rinnovo (iPhone appena riaperto): NON
//     si esce, si dice di riprovare.
import { createRequire } from "module";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const SITE = "http://127.0.0.1:8765/index.html";
const SB = "http://127.0.0.1:54321";
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ME = "11111111-1111-4111-8111-111111111111", OPP = "22222222-2222-4222-8222-222222222222", DUEL = "33333333-3333-4333-8333-333333333333";
const EMAIL = "prova@esempio.it";
const DECK = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (n) => b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: ME, role: "authenticated", email: EMAIL, exp: Math.floor(Date.now() / 1000) + 3600, n }) + ".x";
const USER = { id: ME, aud: "authenticated", role: "authenticated", email: EMAIL, app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" };
const sessione = (n) => ({ access_token: jwt(n), token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r" + n, user: USER });
const PROFILO = { id: ME, display_name: "Prova", username: "prova", username_default: false, deck: DECK, xp: 0 };
const duello = (ordini) => ({ id: DUEL, challenger_id: ME, opponent_id: OPP, challenger_name: "Prova", opponent_name: "Igor", challenger_username: "prova", opponent_username: "igor",
  deck_a: DECK, deck_b: DECK, orders_a: ordini, orders_b: [], battles: [], score_a: 0, score_b: 0, target: 4, status: "in_corso", winner: null,
  created_at: new Date().toISOString(), updated_at: new Date().toISOString() });

async function caso(browser, nome, rinnovo, secondaRisposta) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errori = [], chiamate = { gioca: 0, refresh: 0, logout: 0 };
  page.on("pageerror", (e) => errori.push(e.message));
  await page.addInitScript(([s]) => {
    localStorage.setItem("sb-127-auth-token", JSON.stringify(s));
    localStorage.setItem("ssb_tutorial", JSON.stringify({ opens: 5, done: true, skip: true }));
  }, [sessione(1)]);
  await page.route(SB + "/**", async (route) => {
    const u = new URL(route.request().url()), p = u.pathname, json = (st, b) => route.fulfill({ status: st, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (p === "/auth/v1/user") return json(200, USER);
    if (p === "/auth/v1/token") {
      chiamate.refresh++;
      if (rinnovo === "rete" && chiamate.gioca > 0) return route.abort("internetdisconnected");
      return rinnovo ? json(200, sessione(10 + chiamate.refresh)) : json(400, { code: "refresh_token_already_used", error_code: "refresh_token_already_used", msg: "Invalid Refresh Token: Already Used" });
    }
    if (p === "/auth/v1/logout") { chiamate.logout++; return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); }
    if (p === "/functions/v1/gioca") {
      // Conta solo il salvataggio dell'ordine: all'avvio il gioco chiama
      // gioca anche per i premi (azione «premi»), e quella deve andare bene.
      const corpo = JSON.parse(route.request().postData() || "{}");
      if (corpo.azione !== "ordine") return json(200, {});
      chiamate.gioca++;
      if (chiamate.gioca === 1 || secondaRisposta === 401) return json(401, { error: "login richiesto" });
      return json(200, { riga: duello([[0, 1, 2]]) });
    }
    if (p.startsWith("/functions/")) return json(200, {});
    const single = /vnd\.pgrst\.object/.test(route.request().headers()["accept"] || "");
    if (p === "/rest/v1/profiles") return json(200, single ? PROFILO : [PROFILO]);
    if (p === "/rest/v1/duels") return json(200, single ? duello([]) : [duello([])]);
    return json(200, single ? null : []);
  });
  await page.goto(SITE + "?apri=duello&id=" + DUEL);
  const aperto = await page.waitForSelector("#screen-online-duel.active .order-btn", { timeout: 15000 }).then(() => true, () => false);
  ok(nome + ": si apre l'ordine delle combo", aperto);
  if (!aperto) { await ctx.close(); return; }
  for (let i = 0; i < 3; i++) await page.locator(".order-btn").nth(i).click();
  await page.locator("#screen-online-duel .btn", { hasText: "Conferma l'ordine" }).click();
  // con la rete assente supabase-js riprova il rinnovo per qualche secondo
  await page.waitForFunction(() => (document.getElementById("duel-play-msg").textContent || "").length > 0, null, { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  const msg = (await page.textContent("#duel-play-msg").catch(() => "")) || "";
  const stato = await page.evaluate(() => ({ token: localStorage.getItem("sb-127-auth-token"), email: document.getElementById("onl-email-login").value,
    ospite: getComputedStyle(document.getElementById("account-guest")).display !== "none" }));
  if (nome.startsWith("A")) {
    ok("A: rinnovo provato una volta", chiamate.refresh >= 1, String(chiamate.refresh));
    ok("A: messaggio dice di rientrare con l'email", /entra di nuovo con la tua email/.test(msg) && /non ho salvato/.test(msg), msg);
    ok("A: niente più «riprova tra un momento»", !/riprova tra un momento/.test(msg), msg);
    ok("A: accesso tolto da questo dispositivo", !stato.token, String(stato.token).slice(0, 40));
    ok("A: email già scritta nell'accesso", stato.email === EMAIL, stato.email);
    await page.click("#btn-home, .home-btn, [data-a=home]").catch(() => {});
    await sleep(500);
    ok("A: in Home c'è l'accesso con email", await page.evaluate(() => getComputedStyle(document.getElementById("account-guest")).display !== "none"));
  } else if (nome.startsWith("B")) {
    ok("B: ritentato dopo il rinnovo", chiamate.gioca === 2 && chiamate.refresh >= 1, JSON.stringify(chiamate));
    ok("B: messaggio «non ha riconosciuto», riprova", /non ha riconosciuto il tuo accesso/.test(msg) && /riprova/.test(msg), msg);
    ok("B: si resta dentro", !!stato.token && chiamate.logout === 0);
  } else if (nome.startsWith("D")) {
    ok("D: rinnovo provato", chiamate.refresh >= 1, JSON.stringify(chiamate));
    ok("D: messaggio di rete, non di accesso", /errore di rete/.test(msg) && !/entra di nuovo/.test(msg), msg);
    ok("D: si resta dentro (accesso non tolto)", !!stato.token && chiamate.logout === 0, JSON.stringify(chiamate));
  } else {
    ok("C: ritentato dopo il rinnovo", chiamate.gioca === 2 && chiamate.refresh >= 1, JSON.stringify(chiamate));
    ok("C: nessun messaggio d'errore", msg.trim() === "", msg);
    ok("C: si resta dentro", !!stato.token && chiamate.logout === 0);
  }
  ok(nome + ": nessun errore JavaScript", errori.length === 0, errori.join(" | "));
  await ctx.close();
}

const browser = await chromium.launch();
try {
  await caso(browser, "A (accesso chiuso)", false, 401);
  await caso(browser, "B (rinnovo ok, ancora no)", true, 401);
  await caso(browser, "C (rinnovo ok, salvato)", true, 200);
  await caso(browser, "D (rete assente durante il rinnovo)", "rete", 401);
} finally { await browser.close(); }
console.log(`\n${pass} passate, ${fail} fallite`);
process.exit(fail ? 1 : 0);
