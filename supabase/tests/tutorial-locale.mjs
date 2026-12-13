// Prova della guida passo passo (tutorial) SOLO sulla copia locale.
// A) da ospite: benvenuto → regole → «Gioca senza account» → prima partita
//    contro il computer fino alla fine; B) proposta automatica ai primi 3
//    accessi, «Non mostrarla più», riapertura da «Come si gioca»;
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
  while (Date.now() - t0 < 240000) {
    const st = await page.evaluate(() => ({
      s: (document.querySelector(".screen.active") || {}).id,
      tatt: document.getElementById("ring-tatt").classList.contains("show") && !document.querySelector("#ring-tatt button[disabled]"),
      tap: !document.getElementById("ring-tap").disabled,
      ring: document.getElementById("ring-overlay").classList.contains("show"),
      next: (() => { const b = document.getElementById("btn-next"); return !!(b && b.getClientRects().length && document.getElementById("round-result").classList.contains("show")); })(),
      tit: document.getElementById("tut-layer").classList.contains("show") ? document.getElementById("tut-title").textContent : "",
    }));
    if (st.s === "screen-match-end") return true;
    if (st.tit === "Lo scontro") { vistoScontro.v = true; await bottone(page, "Ok, ho capito"); continue; }
    if (st.tatt) { await page.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]'); continue; }
    if (st.tap) { await sleep(1050); await page.mouse.click(200, 760); await sleep(300); continue; }
    if (st.ring) { await sleep(150); continue; }
    if (st.s === "screen-order") {
      const n = await page.locator("#screen-order .order-btn:not(.picked)").count();
      if (n) { await page.locator("#screen-order .order-btn:not(.picked)").first().click(); continue; }
      await page.click("#btn-order-confirm"); continue;
    }
    if (st.next) { await page.evaluate(() => document.getElementById("btn-next").click()); continue; }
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
    ok("primo accesso: la guida si apre da sola sul benvenuto", await aspettaTitolo(page, "Benvenuto, Blader!", 6000));
    ok("benvenuto: Iniziamo, Più tardi, Non mostrarla più", (await page.locator("#tut-actions button").allTextContents()).join("|") === "Iniziamo|Più tardi|Non mostrarla più");
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-1-benvenuto.png" });
    await bottone(page, "Iniziamo");
    ok("poi le regole", await aspettaTitolo(page, "Come si vince"));
    await bottone(page, "Avanti");
    ok("da ospite: passo account sulle schede Accedi/Crea", await aspettaTitolo(page, "Il tuo account") && await evidenzia(page, "#account-guest .auth-tabs"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-2-account.png" });
    await bottone(page, "Gioca senza account");
    ok("senza account: si salta a SFIDA RAPIDA", await aspettaTitolo(page, "La prima partita"));
    await sleep(500);
    const head = await page.evaluate(() => { const b = document.getElementById("btn-home-quick"); return !!b.closest(".mode-card").querySelector(".mode-head"); });
    ok("evidenziata la scheda SFIDA RAPIDA (chiusa)", head && await page.evaluate(() => {
      const s = document.getElementById("tut-spot").getBoundingClientRect(), h = document.getElementById("btn-home-quick").closest(".mode-card").querySelector(".mode-head").getBoundingClientRect();
      return s.top <= h.top + 1 && s.bottom >= h.bottom - 1; }));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-3-rapida.png" });
    await page.evaluate(() => document.getElementById("btn-home-quick").closest(".mode-card").querySelector(".mode-head").click());
    await sleep(600);
    ok("aperta la scheda, evidenziato «Entra»", await evidenzia(page, "#btn-home-quick"));
    await page.click("#btn-home-quick");
    ok("contro chi giochi?", await aspettaTitolo(page, "Contro chi giochi?") && await evidenzia(page, "#quick-grid"));
    await page.evaluate(() => document.querySelector("#qm-card-cpu .mode-head").click());
    ok("aperta «Contro il computer»: evidenziato il suo «Entra», non coperto dal fumetto", await evidenzia(page, "#btn-qm-cpu") && await nonCopre(page, "#btn-qm-cpu"));
    await page.click("#btn-qm-cpu");
    ok("ramo computer: «Inizia la sfida» evidenziato", await aspettaTitolo(page, "Pronto?") && await evidenzia(page, "#btn-cpu-start"));
    await page.click("#btn-cpu-start");
    ok("combo della partita", await aspettaTitolo(page, "Le combo della partita"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-4-deck.png" });
    await page.locator("button", { hasText: "Scegli l'ordine di lancio" }).first().click();
    ok("ordine segreto, lista evidenziata", await aspettaTitolo(page, "L'ordine segreto") && await evidenzia(page, "#order-list"));
    for (let i = 0; i < 3; i++) await page.locator("#screen-order .order-btn:not(.picked)").first().click();
    await page.click("#btn-order-confirm");
    ok("lancio: spiegazione in alto sopra l'anello", await aspettaTitolo(page, "Il lancio"));
    await sleep(400);
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-5-lancio.png" });
    const passa = await page.evaluate(() => getComputedStyle(document.getElementById("tut-box")).pointerEvents === "none");
    ok("il fumetto del lancio non blocca i tocchi", passa);
    const visto = { v: false };
    ok("partita contro il computer giocata fino alla fine", await finoAllaFine(page, visto));
    ok("durante lo scontro la guida spiega la battle", visto.v);
    ok("fine partita: «Sei dentro!»", await aspettaTitolo(page, "Sei dentro!"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-6-fine.png" });
    await bottone(page, "Fine");
    const stato = await page.evaluate(() => JSON.parse(localStorage.getItem("ssb_tutorial")));
    ok("guida completata e salvata", stato && stato.done === true && !(await page.evaluate(() => document.getElementById("tut-layer").classList.contains("show"))));
    await page.reload(); await sleep(2500);
    ok("completata: non si ripropone", (await titolo(page)) === "");
    await page.evaluate(() => { const b = document.getElementById("btn-tutorial-open"); b.closest(".mode-card").querySelector(".mode-head").click(); });
    await sleep(300);
    await page.click("#btn-tutorial-open");
    ok("si riapre da «Come si gioca» (senza «Non mostrarla più»)", await aspettaTitolo(page, "Benvenuto, Blader!") &&
      (await page.locator("#tut-actions button").allTextContents()).join("|") === "Iniziamo|Più tardi");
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
      if (await aspettaTitolo(page, "Benvenuto, Blader!", 3500)) { volte++; await bottone(page, "Più tardi"); }
    }
    ok("proposta da sola ai primi 3 accessi, non al quarto", volte === 3, "volte " + volte);
    await ctx.close();
    const n = await nuovaPagina(browser, errori, "mai");
    await n.page.goto(SITE);
    await aspettaTitolo(n.page, "Benvenuto, Blader!", 4000);
    await bottone(n.page, "Non mostrarla più");
    await n.page.reload();
    ok("«Non mostrarla più»: al nuovo accesso non compare", !(await aspettaTitolo(n.page, "Benvenuto, Blader!", 3500)));
    await n.ctx.close();
  }

  // ---------- C) con account: Lega, combo, sfida online ----------
  {
    const { ctx, page } = await nuovaPagina(browser, errori, "account");
    await page.goto(SITE);
    await aspettaTitolo(page, "Benvenuto, Blader!", 6000);
    await bottone(page, "Iniziamo"); await bottone(page, "Avanti");
    await aspettaTitolo(page, "Il tuo account");
    const email = "tut" + run + "@test.local";
    await page.click("#auth-tab-register");
    await page.fill("#onl-name", "Tut" + run.slice(-4));
    await page.fill("#onl-username", "tut" + run);
    await page.fill("#onl-email", email);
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
    await page.click("#acct-head");
    ok("Lega: evidenziata la scheda", await aspettaTitolo(page, "Scegli la tua Lega"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-7-lega.png" });
    await page.evaluate(() => { const h = document.getElementById("profile-lega").closest(".mode-card").querySelector(".mode-head"); h.click(); });
    await sleep(500);
    ok("aperta la scheda, evidenziate le 3 Leghe", await evidenzia(page, "#profile-lega"));
    await page.click('#profile-lega [data-plega="difesa"]');
    ok("scelta la Lega: torna alla Home", await aspettaTitolo(page, "Torna alla Home"));
    await page.click("#btn-profile-back");
    ok("in Home: «Le mie combo»", await aspettaTitolo(page, "Le tue 3 combo"));
    await page.evaluate(() => document.getElementById("row-deck").closest(".mode-card").querySelector(".mode-head").click());
    await sleep(400);
    await page.click("#row-deck");
    ok("editor: costruisci le combo", await aspettaTitolo(page, "Costruisci le combo"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-8-combo.png" });
    await page.click("#btn-deck-random");
    await sleep(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll("#screen-deck button")].find((x) => /^Salva/.test(x.textContent.trim()) && x.getClientRects().length); b && b.click(); });
    ok("combo salvate: si passa alla prima partita", await aspettaTitolo(page, "La prima partita", 10000));
    await page.evaluate(() => document.getElementById("btn-home-quick").closest(".mode-card").querySelector(".mode-head").click());
    await sleep(300);
    await page.click("#btn-home-quick");
    await aspettaTitolo(page, "Contro chi giochi?");
    await page.evaluate(() => document.querySelector("#qm-card-online .mode-head").click());
    ok("aperta «Online»: evidenziato il suo «Entra», non coperto dal fumetto", await evidenzia(page, "#btn-qm-online") && await nonCopre(page, "#btn-qm-online"));
    await page.click("#btn-qm-online");
    ok("ramo online: sfida un amico, campo @nome evidenziato", await aspettaTitolo(page, "Sfida un amico") && await evidenzia(page, "#duel-opp-username"));
    await sleep(900); await page.screenshot({ path: "/tmp/sb-e2e/tut-9-amico.png" });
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
