// Prova della guida passo passo (tutorial) SOLO sulla copia locale.
// A) da ospite: benvenuto → prima partita contro il computer fino alla fine → premio,
//    rigioca, ritorno; B) proposta automatica ai primi 3 accessi, «Ho già un account»;
// C) con account (Supabase locale, email da Mailpit): Lega, combo, sfida online.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tutorial-locale.mjs
import { createRequire } from "module";
import { spawn } from "child_process";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const SITE = "http://127.0.0.1:8765/index.html";
const MAIL = "http://127.0.0.1:54324/api/v1";
const run = Date.now().toString(36);
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const titolo = (page) => page.evaluate(() => document.getElementById("tut-layer").classList.contains("show") && getComputedStyle(document.getElementById("tut-box")).display !== "none" ? document.getElementById("tut-title").textContent : "");
const aspettaTitolo = (page, t, ms = 8000) => page.waitForFunction((t) => document.getElementById("tut-layer").classList.contains("show") && document.getElementById("tut-title").textContent === t, t, { timeout: ms }).then(() => true, () => false);
const bottone = (page, testo) => page.locator("#tut-actions button", { hasText: testo }).click();
// L'elemento evidenziato copre il bersaglio atteso?
const evidenzia = async (page, sel) => { await sleep(800); return page.evaluate((sel) => {
  const s = document.getElementById("tut-spot"), el = document.querySelector(sel);
  if (!el || getComputedStyle(s).display === "none") return false;
  const a = s.getBoundingClientRect(), b = el.getBoundingClientRect();
  return a.left <= b.left + 1 && a.top <= b.top + 1 && a.right >= b.right - 1 && a.bottom >= b.bottom - 1;
}, sel); };
// Il fumetto della guida non copre l'elemento?
const nonCopre = (page, sel) => page.evaluate((sel) => {
  const a = document.getElementById("tut-box").getBoundingClientRect(), b = document.querySelector(sel).getBoundingClientRect();
  return a.bottom <= b.top || a.top >= b.bottom;
}, sel);
const BENV = "Benvenuto in Astrospin!";
const pulsanti = async (page) => (await page.locator("#tut-actions button").allTextContents()).join("|");
// Visibile, dentro lo schermo (sopra la barra in basso) e non coperto da altro?
const vedi = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && (h === e || e.contains(h)); }, sel);
const scr = (page) => page.evaluate(() => (document.querySelector(".screen.active") || {}).id);

async function nuovaPagina(browser, errori, nome) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errori.push(nome + ": " + m.text()); });
  page.on("pageerror", (e) => errori.push(nome + ": " + e.message));
  return { ctx, page };
}
// Gioca la partita contro il computer fino alla fine (tattica, tocco, battle, ordine)
async function finoAllaFine(page, vistoScontro) {
  const t0 = Date.now();
  while (Date.now() - t0 < 600000) {
    const st = await page.evaluate(() => ({
      s: (document.querySelector(".screen.active") || {}).id,
      tatt: document.getElementById("ring-tatt").classList.contains("show") && !document.querySelector("#ring-tatt button[disabled]"),
      tap: !document.getElementById("ring-tap").disabled,
      ring: document.getElementById("ring-overlay").classList.contains("show"),
      next: (() => { const b = document.getElementById("btn-next"); return !!(b && b.getClientRects().length && document.getElementById("round-result").classList.contains("show")); })(),
      tit: document.getElementById("tut-layer").classList.contains("show") ? document.getElementById("tut-title").textContent : "",
    }));
    if (st.s === "screen-match-end") return true;
    if (st.tit === "Lo scontro") { if (st.next) vistoScontro.v = true; else vistoScontro.copre = true; }
    if (st.tatt) { await page.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]'); continue; }
    if (st.tap) { await sleep(1050); await page.mouse.click(200, 760); await sleep(300); continue; }
    if (st.ring) { await sleep(150); continue; }
    if (st.s === "screen-order") {
      const n = await page.locator("#screen-order .order-btn:not(.picked)").count();
      if (n) { await page.locator("#screen-order .order-btn:not(.picked)").first().click(); continue; }
      await page.click("#btn-order-confirm"); continue;
    }
    if (st.next) { const m = await page.evaluate(() => ({ v: document.getElementById("rr-title").textContent, t: document.getElementById("rr-pts").textContent })), n = m.t.match(/\+(\d+).*Punteggio (\d+) – (\d+)/);
      if (n && vistoScontro) { const p = vistoScontro.p || [0, 0], io = +n[2] - p[0], pc = +n[3] - p[1]; if (io + pc !== +n[1] || (io && pc)) vistoScontro.storto = m.v + " " + m.t; vistoScontro.p = [+n[2], +n[3]]; }
      await page.evaluate(() => document.getElementById("btn-next").click()); continue; }
    await sleep(300);
  }
  return false;
}

const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: process.cwd(), stdio: "ignore" });
await sleep(1000);
const browser = await chromium.launch();
const errori = [];
try {
  // ---------- A) ospite, prima partita contro il computer ----------
  {
    const { ctx, page } = await nuovaPagina(browser, errori, "ospite");
    await page.goto(SITE);
    ok("primo accesso: la guida si apre da sola sul benvenuto", await aspettaTitolo(page, BENV, 6000));
    ok("benvenuto a tutto schermo con le trottole, pulsanti tutti in vista", await page.evaluate(() => document.getElementById("tut-layer").classList.contains("eroe") && [...document.querySelectorAll("#tut-actions button")].every((b) => b.getBoundingClientRect().bottom <= innerHeight) && document.querySelector(".te-a").getBoundingClientRect().width > 100));
    ok("una sola schermata, due scelte: Gioca e Ho già un account (× per chiudere)", await pulsanti(page) === "▶ Gioca|Ho già un account", await pulsanti(page));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-1-benvenuto.png" });
    await bottone(page, "Gioca");
    ok("un tocco e si lancia: niente ordine da scegliere alla prima battle", await aspettaTitolo(page, "Il lancio") && (await scr(page)) !== "screen-order");
    ok("prima la freccia, una cosa alla volta", /freccia/.test(await page.textContent("#tut-text")) && !/verde/.test(await page.textContent("#tut-text")));
    ok("partita a 3 punti contro il computer", await page.evaluate(() => /Prima partita/.test(document.body.textContent)));
    ok("lancio: spiegazione in alto sopra l'anello", await aspettaTitolo(page, "Il lancio"));
    await sleep(400);
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-5-lancio.png" });
    const passa = await page.evaluate(() => getComputedStyle(document.getElementById("tut-box")).pointerEvents === "none");
    ok("il fumetto del lancio non blocca i tocchi", passa);
    const visto = { v: false };
    ok("partita contro il computer giocata fino alla fine", await finoAllaFine(page, visto));
    ok("ogni battle vinta sposta il punteggio dei suoi punti", !visto.storto, visto.storto);
    ok("la guida spiega i punti col risultato, mai sopra l'arena", visto.v && !visto.copre, visto);
    const fin = (await page.textContent("#match-end-score")).split("–").map((x) => +x.trim());
    ok("la vince il giocatore, il computer resta sotto i 3 punti", fin[0] >= 3 && fin[1] <= 2, fin.join("-"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-4-premio.png" });
    ok("fine partita: la trottola che ha vinto, «Hai vinto!» e niente coppa", await page.evaluate(() => { const i = document.querySelector("#match-end-scena .lama-thumb"); return !!i && i.naturalWidth > 0 && /Hai vinto!/.test(document.getElementById("match-end-name").textContent) && !document.querySelector("#screen-match-end .trophy") && !!document.querySelector("#match-end-eroe.vinta .fe-raggi"); }));
    ok("a fine partita la skin «Prima Scintilla»", /Prima Scintilla/.test(await page.textContent("#match-end-premio")));
    ok("nessun fumetto della guida davanti", (await titolo(page)) === "");
    ok("«Tieni il premio» e «Rigioca subito» in vista senza scorrere", await vedi(page, "#btn-mp-account") && await vedi(page, "#btn-rematch"));
    ok("statistiche chiuse, in un pulsante", await page.evaluate(() => !document.getElementById("match-end-dettagli").open));
    ok("il premio aspetta sul telefono", (await page.evaluate(() => localStorage.getItem("ssb_prima_partita"))) === "vinta");
    // Iscrizione da qui: solo l'email, il nome è già proposto
    const proposto = await page.textContent("#mp-nome");
    ok("nome da giocatore già proposto, massimo 18 lettere", /^\S{4,18}$/.test(proposto), proposto);
    let chiesto = null;
    await page.route("**/auth/v1/otp*", (r) => { chiesto = r.request().postDataJSON(); return r.fulfill({ status: 200, contentType: "application/json", body: "{}", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } }); });
    await page.click("#mp-email"); await page.keyboard.type("prova@test.local"); await page.click("#btn-mp-account");
    await page.waitForSelector("#onl-code-step", { state: "visible", timeout: 8000 }).catch(() => {});
    ok("scritta l'email si va dritti alla casella del codice", await page.isVisible("#onl-code"));
    ok("il codice parte per quell'email con il nome proposto", !!chiesto && chiesto.email === "prova@test.local" && chiesto.data.display_name === proposto, chiesto);
    await page.unroute("**/auth/v1/otp*"); await page.click("#btn-onl-auth-back");
    await page.evaluate(() => document.getElementById("btn-rematch").click()); await sleep(600);
    ok("«Rigioca subito»: si va dritti all'ordine, combo già pronte", (await scr(page)) === "screen-order" && (await titolo(page)) === "", await scr(page));
    await page.reload(); await sleep(6000);
    ok("riaprendo: il premio è ancora in Home, con «Nuova partita»", await vedi(page, "#btn-guest-premio") && /Nuova partita/.test(await page.textContent("#btn-guest-subito")));
    await page.screenshot({ path: "/tmp/sb-e2e/tut-6-ritorno.png" });
    await page.click("#btn-guest-subito"); await sleep(600);
    ok("«Nuova partita»: si gioca con un tocco", (await scr(page)) === "screen-order", await scr(page));
    await page.reload(); await sleep(4000);
    ok("già giocata: non si ripropone", (await titolo(page)) === "");
    await page.evaluate(() => { const b = document.getElementById("btn-tutorial-open"); b.closest(".mode-card").querySelector(".mode-head").click(); });
    await sleep(300);
    ok("in «Come si gioca» guide e regole sono chiuse", await page.evaluate(() => !document.getElementById("guide-fold").classList.contains("open") && !document.getElementById("regole-fold").classList.contains("open") && !document.getElementById("btn-tutorial-open").getClientRects().length));
    await page.click("#guide-fold .fold-head");
    await sleep(300);
    await page.click("#btn-tutorial-open");
    ok("si riapre da «Come si gioca»", await aspettaTitolo(page, BENV));
    await page.click("#tut-close");
    ok("× chiude la guida", (await titolo(page)) === "");
    await ctx.close();
  }

  // ---------- B) proposta ai primi 3 accessi ----------
  {
    const { ctx, page } = await nuovaPagina(browser, errori, "accessi");
    let volte = 0;
    for (let i = 0; i < 4; i++) {
      await page.goto(SITE);
      if (await aspettaTitolo(page, BENV, 3500)) { volte++; await page.click("#tut-close"); }
    }
    ok("proposta da sola ai primi 3 accessi, non al quarto", volte === 3, "volte " + volte);
    await ctx.close();
    const n = await nuovaPagina(browser, errori, "rientro");
    await n.page.goto(SITE);
    await aspettaTitolo(n.page, BENV, 6000);
    await bottone(n.page, "Ho già un account"); await sleep(400);
    ok("«Ho già un account»: guida chiusa, campo dell'email pronto", (await titolo(n.page)) === "" && await n.page.evaluate(() => document.activeElement.id === "onl-email-login"));
    await n.ctx.close();
  }

  // ---------- C) con account: Lega, combo, sfida online ----------
  {
    const { ctx, page } = await nuovaPagina(browser, errori, "account");
    await page.goto(SITE);
    await aspettaTitolo(page, BENV, 6000);
    await bottone(page, "Gioca");
    ok("con la guida: prima partita giocata", await finoAllaFine(page, { v: false }));
    await sleep(900); await page.click("#btn-mp-account"); await sleep(1200);
    ok("«Tieni il premio»: registrazione già aperta", await page.evaluate(() => document.getElementById("auth-tab-register").classList.contains("sel")));
    const liberi = await page.evaluate(() => ["onl-name", "onl-email", "btn-onl-register"].filter((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== e; }));
    ok("nome, email e pulsante liberi, nessuno coperto", !liberi.length, liberi.join());
    ok("il @nome non si chiede", !(await page.locator("#onl-username").count()));
    await page.screenshot({ path: "/tmp/sb-e2e/tut-6b-account.png" });
    const email = "tut" + run + "@test.local";
    // tocchi veri, come sul telefono (fill() scriverebbe anche in un campo coperto)
    await page.click("#onl-name"); await page.keyboard.type("Tut" + run.slice(-4));
    await page.click("#onl-email"); await page.keyboard.type(email);
    await page.click("#btn-onl-register");
    let code = null;
    for (let i = 0; i < 30 && !code; i++) {
      const r = await (await fetch(MAIL + "/search?query=" + encodeURIComponent("to:" + email))).json();
      if (r.messages && r.messages.length) { const m = await (await fetch(MAIL + "/message/" + r.messages[0].ID)).json(); const c = (m.Text || m.HTML || "").match(/\b(\d{6})\b/); if (c) code = c[1]; }
      if (!code) await sleep(500);
    }
    await page.fill("#onl-code", code || "");
    await page.click("#btn-onl-verify");
    ok("dopo l'accesso la guida passa al profilo", await aspettaTitolo(page, "Il tuo profilo", 20000) && await evidenzia(page, "#acct-head"));
    await sleep(1500);
    ok("con l'account il premio è suo", (await page.evaluate(() => localStorage.getItem("ssb_prima_partita"))) === "presa");
    await page.click("#acct-head");
    ok("Lega: evidenziata la scheda", await aspettaTitolo(page, "Scegli la tua Lega"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-7-lega.png" });
    await page.evaluate(() => { const h = document.getElementById("profile-lega").closest(".mode-card").querySelector(".mode-head"); h.click(); });
    await sleep(500);
    ok("aperta la scheda, evidenziate le 3 Leghe", await evidenzia(page, "#profile-lega"));
    await page.click('#profile-lega [data-plega="difesa"]');
    ok("scelta la Lega: torna alla Home", await aspettaTitolo(page, "Torna alla Home"));
    await page.click('[data-nav-back="btn-profile-back"]');
    ok("in Home: «Le mie combo»", await aspettaTitolo(page, "Le tue 3 combo"));
    await sleep(400);
    ok("evidenziata la voce Combo della barra", await evidenzia(page, "#tab-combo") && await nonCopre(page, "#tab-combo"));
    await page.click("#tab-combo");
    ok("Combo: mostra la Lega già scelta, anche senza combo salvate", /La tua Lega è Petrax · Difesa/.test(await page.textContent("#deck-lega")), await page.textContent("#deck-lega"));
    ok("editor: costruisci le combo", await aspettaTitolo(page, "Costruisci le combo"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-8-combo.png" });
    await page.click("#btn-deck-random");
    await sleep(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll("#screen-deck button")].find((x) => /^Salva/.test(x.textContent.trim()) && x.getClientRects().length); b && b.click(); });
    // Dal 23/12 la guida finisce qui e passa il testimone al Percorso del Custode (Home)
    ok("combo salvate: «Sei dentro!» e rimando al Percorso", await aspettaTitolo(page, "Sei dentro!", 10000) && /percorso/i.test(await page.textContent("#tut-layer")));
    await page.evaluate(() => { const b = [...document.querySelectorAll("#tut-layer button")].find((x) => /Vai al percorso|Torna alle guide/.test(x.textContent)); b && b.click(); });
    await sleep(800);
    ok("in Home c'è il Percorso con la tappa combo fatta", await page.isVisible("#percorso-home") && /Il tuo percorso/.test(await page.textContent("#percorso-home")) && /[1-6]\/6/.test(await page.textContent("#percorso-home")));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-9-percorso.png" });
    await ctx.close();
  }
  ok("nessun errore JavaScript", errori.filter((e) => !/favicon|Failed to load resource/i.test(e)).length === 0, errori.join(" | ").slice(0, 600));
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message.split("\n").slice(0, 12).join(" / "));
} finally {
  await browser.close();
  server.kill();
}
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
