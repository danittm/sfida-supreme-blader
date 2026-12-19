// Reazioni in partita nel sito, SOLO copia locale: due giocatori in una partita lampo, uno manda 🔥,
// l'altro la vede sopra il nome; interruttore nel Profilo. Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/reazioni-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8782/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const a = await utente("Lia"), b = await utente("Max");
for (const u of [a, b]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const server = spawn("python3", ["-m", "http.server", "8782", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  const p = await apriSito(browser, SITO, a, errori), q = await apriSito(browser, SITO, b, errori);
  await p.click("#btn-lampo"); await p.waitForSelector("#screen-lampo.active"); await sleep(2200);
  await q.click("#btn-lampo");
  await p.waitForSelector("#screen-online-duel.active", { timeout: 12000 }); await q.waitForSelector("#screen-online-duel.active", { timeout: 12000 }); await sleep(2000);
  ok("in partita: le 6 faccine", (await p.locator("#duel-reazioni [data-reaz]").count()) === 6);
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.evaluate(() => { const r = document.getElementById("duel-reazioni"); scrollTo(0, r.getBoundingClientRect().top + scrollY - 420); }); await foto(p, "r2-faccine");
  await p.click("[data-reaz=fuoco]"); await sleep(300);
  ok("la mia faccina grande a tutto schermo", (await p.textContent(".reaz-grande.mia .reaz-faccia").catch(() => "")) === "🔥" && await p.evaluate(() => { const r = document.querySelector(".reaz-grande .reaz-faccia").getBoundingClientRect(); return r.width > 150; }));
  ok("dopo averla mandata, 3 secondi di pausa", await p.isDisabled("[data-reaz=wow]"));
  // L'avversario ha scorso in fondo alla pagina: la faccina gli arriva comunque a tutto schermo
  await q.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await q.waitForSelector(".reaz-grande.sua", { timeout: 6000 }).catch(() => {});
  const bolla = await q.locator(".reaz-grande.sua").textContent().catch(() => "");
  ok("l'avversario la vede grande, con il mio nome", bolla === "🔥" + a.nome, bolla);
  ok("non blocca i tocchi", await q.evaluate(() => getComputedStyle(document.querySelector(".reaz-grande")).pointerEvents === "none"));
  ok("anche scorrendo la barra resta nello schermo", await q.evaluate(() => { const r = document.querySelector("#duel-reazioni .reaz-riga").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  await sleep(450); await foto(q, "r1-arriva");
  const d = (await rest("reazioni?da=eq." + a.id)).data; ok("salvata dal server", d.length === 1 && d[0].faccina === "fuoco");
  await sleep(2200); ok("dopo 2 secondi la faccina sparisce", (await q.locator(".reaz-bolla").count()) === 0);
  // Spente nel Profilo: niente faccine, e niente bolle in arrivo
  await q.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await q.evaluate(() => { const c = document.getElementById("reaz-attive"); c.checked = false; c.dispatchEvent(new Event("change")); }); await sleep(800);
  ok("spente: nessuna faccina in partita", (await q.locator("#duel-reazioni [data-reaz]").count()) === 0);
  await sleep(500); await p.click("[data-reaz=applauso]"); await sleep(2500);
  ok("spente: non arrivano", (await q.locator(".reaz-bolla").count()) === 0);
  // Interruttore nel Profilo (foto in tema scuro)
  await q.evaluate(() => { document.getElementById("reaz-attive").checked = true; document.getElementById("reaz-attive").dispatchEvent(new Event("change")); });
  await q.evaluate(() => document.getElementById("btn-duel-arena-back")?.click()); await sleep(800);
  await q.evaluate(() => document.getElementById("tab-home").click()); await sleep(800); await q.click("#acct-head");
  await sleep(600);
  await q.locator("#reaz-attive").evaluate((el) => el.closest(".mode-card").querySelector(".mode-head").click());
  await q.evaluate(() => { const c = document.getElementById("reaz-attive").closest(".mode-card"); scrollTo(0, c.getBoundingClientRect().top + scrollY - 120); }); await sleep(400);
  ok("Profilo: interruttore «Reazioni in partita»", await q.isVisible("#reaz-attive"));
  await foto(q, "r3-profilo-scuro");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
