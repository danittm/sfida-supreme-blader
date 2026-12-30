// Spiegazioni come bolle (richiesta di Daniele del 19/12), SOLO copia locale: i testi di spiegazione stanno dietro una «i»,
// la bolla si apre toccandola e si richiude da sola o toccando altrove; restano visibili accesso, avvisi e conferme. Foto a 375 px.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/bolle-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8791/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const u = await utente("Bolle"); await patch("profiles?id=eq." + u.id, { deck: DECK });
const server = spawn("python3", ["-m", "http.server", "8791", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  // Da ospite: le istruzioni per entrare restano visibili
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } }), g = await ctx.newPage();
  await g.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  await g.goto(SITO); await sleep(1500);
  const visibili = await g.evaluate(() => [...document.querySelectorAll("p.hint")].filter((p) => p.offsetParent && !p.id && !p.closest(".info-panel") && !p.hasAttribute("data-resta")).map((p) => p.textContent.slice(0, 50)));
  ok("nessuna spiegazione fissa visibile senza la «i»", visibili.length === 0, visibili);
  ok("ci sono le «i» delle bolle", (await g.locator(".ib-btn").count()) >= 30, await g.locator(".ib-btn").count());
  await ctx.close();
  const p = await apriSito(browser, SITO, u, errori); await sleep(1500);
  await p.click("#acct-xp .cielo-riga"); await sleep(1500); await p.click('[data-cielo="storia"]');
  const riga = p.locator("#screen-premi .ib-riga").first();
  ok("nel cielo «Come le hai riaccese» è dietro la «i»", !(await riga.locator("p").isVisible()));
  const btn = async () => { const b = riga.locator(".ib-btn"); return (await b.count()) ? b : riga.locator("xpath=preceding-sibling::*[1]").locator(".ib-btn"); };
  await (await btn()).scrollIntoViewIfNeeded(); await (await btn()).click(); await sleep(300);
  ok("toccata la «i»: la bolla si apre", await riga.locator("p").isVisible());
  ok("la bolla sta dentro lo schermo", await p.evaluate(() => { const r = document.querySelector(".ib-riga.aperta p").getBoundingClientRect(); return r.left >= 0 && r.right <= 375; }));
  await p.evaluate(() => scrollBy(0, -80)); await foto(p, "b1-bolla");
  await p.mouse.click(300, 100); await sleep(300);
  ok("un tocco altrove la richiude", !(await riga.locator("p").isVisible()));
  await (await btn()).click(); await sleep(300);
  await sleep(16500);
  ok("dopo qualche secondo si richiude da sola", !(await riga.locator("p").isVisible()));
  // La «i» della schermata: anche lei si richiude da sola
  await p.evaluate(() => document.getElementById("tab-sfide").click()); await sleep(1200);
  const ib = p.locator(".screen.active .sec-head .info-btn").first();
  await ib.click(); await sleep(300);
  ok("la «i» della schermata apre la sua spiegazione", (await ib.getAttribute("aria-expanded")) === "true");
  await foto(p, "b2-schermata");
  await p.mouse.click(300, 700); await sleep(300);
  ok("e un tocco altrove la richiude", (await ib.getAttribute("aria-expanded")) === "false");
  await p.emulateMedia({ colorScheme: "dark" }); await p.click("#acct-xp [data-premi]").catch(() => {});
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
