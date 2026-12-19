// Schermata del lancio compatta (richiesta di Daniele del 19/12), SOLO copia locale: in una partita lampo,
// dopo l'ordine delle combo, il pulsante «Lancia la combo» si vede senza scorrere su un iPhone 12 (390×844)
// e su uno schermo da 375×667; poi una battle con il dettaglio a barre. Foto se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lancio-compatto-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8793/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const a = await utente("Ivo"), b = await utente("Ugo");
for (const u of [a, b]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const server = spawn("python3", ["-m", "http.server", "8793", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
const ordina = async (x) => { await x.waitForSelector("#screen-online-duel.active .order-btn", { timeout: 15000 });
  for (let i = 0; i < 3; i++) await x.locator("#screen-online-duel .order-btn:not(.picked)").first().click();
  await x.locator("#screen-online-duel button", { hasText: "Conferma" }).first().click(); };
const sotto = (x) => x.evaluate(() => { const r = document.getElementById("btn-duel-pronti").getBoundingClientRect(); const bar = document.querySelector("#duel-reazioni .reaz-riga"); const lim = bar ? bar.getBoundingClientRect().top : innerHeight; return { basso: Math.round(r.bottom), lim: Math.round(lim), h: innerHeight }; });
try {
  const p = await apriSito(browser, SITO, a, errori), q = await apriSito(browser, SITO, b, errori);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("#btn-lampo"); await p.waitForSelector("#screen-lampo.active"); await sleep(2200);
  await q.click("#btn-lampo");
  await p.waitForSelector("#screen-online-duel.active", { timeout: 12000 }); await q.waitForSelector("#screen-online-duel.active", { timeout: 12000 });
  await ordina(p); await ordina(q);
  await p.waitForSelector("#btn-duel-pronti", { timeout: 15000 }); await sleep(800);
  await p.evaluate(() => scrollTo(0, 0)); await sleep(200);
  let m = await sotto(p); ok("iPhone 12: «Lancia la combo» si vede senza scorrere, sopra le faccine", m.basso <= m.lim, m);
  await foto(p, "l1-lancio");
  await p.setViewportSize({ width: 375, height: 667 }); await p.evaluate(() => scrollTo(0, 0)); await sleep(300);
  m = await sotto(p); ok("anche su uno schermo piccolo (375×667)", m.basso <= m.lim, m);
  await p.setViewportSize({ width: 390, height: 844 });
  ok("niente scritte lunghe sopra il lancio", !(await p.locator("#duel-main .format-info").count()) && !(await p.isVisible("#duel-main p.hint.ib-testo")));
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
