// Prova dell'anello del lancio in una partita contro il computer (nessun
// dato online: la partita contro il computer resta sul dispositivo).
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lancio-locale.mjs
import { createRequire } from "module";
import { spawn } from "child_process";
import { readFileSync } from "fs";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const SITE = "http://127.0.0.1:8765/index.html";
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const attiva = (page) => page.evaluate(() => (document.querySelector(".screen.active") || {}).id);

async function finoAllAnello(page) {
  await page.goto(SITE);
  await page.waitForFunction(() => document.getElementById("btn-qm-cpu"));
  await page.evaluate(() => document.getElementById("btn-qm-cpu").click());
  await page.evaluate(() => document.getElementById("btn-cpu-start").click());
  // conferma del deck, poi ordine di lancio e «Gioca»
  await page.locator("button", { hasText: "Scegli l'ordine di lancio" }).first().click({ timeout: 10000 });
  await page.waitForSelector("#screen-order.active .order-btn", { timeout: 10000 });
  for (let i = 0; i < 3; i++) await page.locator("#screen-order .order-btn:not(.picked)").first().click();
  await page.locator("#screen-order button", { hasText: "Gioca" }).click();
  await page.waitForSelector("#ring-overlay.show", { timeout: 5000 });
}

const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: process.cwd(), stdio: "ignore" });
await sleep(1000);
const browser = await chromium.launch();
const errori = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} }); // guida passo passo spenta: la prova tutorial-locale.mjs la controlla
  page.on("console", (m) => { if (m.type() === "error") errori.push(m.text()); });
  page.on("pageerror", (e) => errori.push(e.message));

  // 1. Dopo «Gioca» compare subito l'anello con il 3-2-1 al centro e l'istruzione
  await finoAllAnello(page);
  // cronometro dentro la pagina: dallo sblocco del tocco all'esito
  await page.evaluate(() => {
    const tap = document.getElementById("ring-tap"), res = document.getElementById("ring-res");
    window.__t = {};
    new MutationObserver(() => { if (!tap.disabled && !window.__t.via) window.__t.via = performance.now(); }).observe(tap, { attributes: true });
    new MutationObserver(() => { if (res.textContent && !window.__t.fine) window.__t.fine = performance.now(); }).observe(res, { childList: true, characterData: true, subtree: true });
    const fill = document.getElementById("ring-fill"), C = 2 * Math.PI * 120;
    window.__t.campioni = [];
    new MutationObserver(() => { if (window.__t.via && !window.__t.fine) window.__t.campioni.push([performance.now() - window.__t.via, parseFloat(fill.getAttribute("stroke-dasharray")) / C * 100]); }).observe(fill, { attributes: true });
  });
  const scelta = await page.evaluate(() => ({ pad: document.getElementById("ring-tatt").classList.contains("show"), bottoni: document.querySelectorAll("#ring-tatt button:not(.ring-aiuto)").length, aiuto: !!document.querySelector("#ring-tatt .ring-aiuto"), num: document.getElementById("ring-num").textContent, tap: document.getElementById("ring-tap").disabled, hint: document.getElementById("ring-hint").textContent }));
  ok("dopo «Gioca» si sceglie la tattica (6 frecce e «Quale freccia conviene?»), niente conto", scelta.pad && scelta.bottoni === 6 && scelta.aiuto && scelta.num === "" && scelta.tap && /scegli il lancio/i.test(scelta.hint), JSON.stringify(scelta));
  await sleep(400); await page.screenshot({ path: "/tmp/sb-e2e/anello-tattica.png" });
  await page.click('#ring-tatt button[data-incl="dx"][data-dir="rovescio"]');
  await page.waitForFunction(() => document.getElementById("ring-num").textContent === "3", null, { timeout: 2000 });
  const inizio = await page.evaluate(() => ({ num: document.getElementById("ring-num").textContent, hint: document.getElementById("ring-hint").textContent, tap: document.getElementById("ring-tap").disabled, pad: document.getElementById("ring-tatt").classList.contains("show") }));
  ok("scelta la tattica: anello con il conto al centro", inizio.num === "3" && inizio.hint.length > 10 && inizio.tap && !inizio.pad, JSON.stringify(inizio));
  await page.screenshot({ path: "/tmp/sb-e2e/anello-conto.png" });
  await page.mouse.click(200, 700); // un tocco durante il conto non conta
  await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 5000 });
  const via = await page.evaluate(() => ({ num: document.getElementById("ring-num").textContent, hint: document.getElementById("ring-hint").textContent, res: document.getElementById("ring-res").textContent }));
  ok("al via restano solo l'anello e il tocco", via.num === "" && via.hint === "" && via.res === "", JSON.stringify(via));
  // 2. Senza toccare, il tempo dura circa 2 secondi
  await page.waitForFunction(() => window.__t.fine, null, { timeout: 6000 });
  const durata = await page.evaluate(() => (window.__t.fine - window.__t.via) / 1000);
  const atteso = Number(/var LAUNCH_SECONDS = ([\d.]+);/.exec(readFileSync("index.html", "utf8"))[1]);
  ok("tempo per toccare = LAUNCH_SECONDS (" + atteso + " s)", durata > atteso - 0.15 && durata < atteso + 0.3, durata.toFixed(2) + " s");
  ok("tempo scaduto segnalato", (await page.textContent("#ring-res")) === "Tempo scaduto!");
  const camp = await page.evaluate(() => window.__t.campioni);
  const meta = camp.reduce((b, c) => Math.abs(c[0] - atteso * 500) < Math.abs(b[0] - atteso * 500) ? c : b, [1e9, 0]);
  ok("l'anello accelera (a metà tempo è sotto metà corsa)", meta[1] > 15 && meta[1] < 45, JSON.stringify(meta));
  ok("l'esito mostra la tattica scelta", /inclinato a destra, di rovescio/.test(await page.textContent("#ring-sub")));
  await page.waitForFunction(() => document.querySelector(".screen.active") && document.querySelector(".screen.active").id === "screen-battle", null, { timeout: 6000 });
  ok("poi parte lo scontro", (await attiva(page)) === "screen-battle");

  // 3. Toccando lo schermo in un punto qualsiasi il lancio si ferma
  await finoAllAnello(page);
  await page.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]');
  await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 5000 });
  await sleep(900);
  await page.mouse.click(40, 780);
  await page.waitForFunction(() => document.getElementById("ring-res").textContent !== "", null, { timeout: 2000 });
  const r = await page.evaluate(() => ({ res: document.getElementById("ring-res").textContent, sub: document.getElementById("ring-sub").textContent }));
  ok("tocco ovunque ferma il lancio e mostra l'esito", r.res !== "Tempo scaduto!" && /Potenza \d+%/.test(r.sub), JSON.stringify(r));
  await page.screenshot({ path: "/tmp/sb-e2e/anello-esito.png" });
  await page.waitForFunction(() => document.querySelector(".screen.active").id === "screen-battle", null, { timeout: 6000 });
  ok("dopo l'esito parte lo scontro", true);
  ok("nessun errore JavaScript", errori.filter((e) => !/favicon|Failed to load resource/i.test(e)).length === 0, errori.join(" | "));
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message);
} finally {
  await browser.close();
  server.kill();
}
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
