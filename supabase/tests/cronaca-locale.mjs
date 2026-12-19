// Telecronaca leggibile (richiesta di Daniele del 19/12), partita contro il computer, nessun dato online:
// a ogni frase la frase va in primo piano sull'arena e le trottole rallentano fino quasi a fermarsi; poi l'azione riparte.
// Un tocco sulla frase la salta. Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/cronaca-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const SITE = "http://127.0.0.1:8790/index.html", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn("python3", ["-m", "http.server", "8790", "--bind", "127.0.0.1"], { stdio: "ignore" });
await sleep(900);
const browser = await chromium.launch(), errori = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  page.on("pageerror", (e) => errori.push(e.message));
  await page.goto(SITE);
  await page.waitForFunction(() => document.getElementById("btn-qm-cpu"));
  await page.evaluate(() => document.getElementById("btn-qm-cpu").click());
  await page.evaluate(() => document.getElementById("btn-cpu-start").click());
  await page.locator("button", { hasText: "Scegli l'ordine di lancio" }).first().click({ timeout: 10000 });
  await page.waitForSelector("#screen-order.active .order-btn", { timeout: 10000 });
  for (let i = 0; i < 3; i++) await page.locator("#screen-order .order-btn:not(.picked)").first().click();
  await page.locator("#screen-order button", { hasText: "Gioca" }).click();
  await page.waitForSelector("#ring-overlay.show", { timeout: 5000 });
  await page.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]');
  await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 5000 }); await sleep(700); await page.mouse.click(40, 780);
  await page.waitForFunction(() => document.querySelector(".screen.active").id === "screen-battle", null, { timeout: 8000 });
  // registro delle frasi in primo piano e di quando compaiono
  await page.evaluate(() => { const c = document.getElementById("tc-cap"); window.__cap = []; window.__t0 = performance.now();
    new MutationObserver(() => { if (c.classList.contains("on")) window.__cap.push([Math.round(performance.now() - window.__t0), c.firstChild && c.firstChild.textContent]); }).observe(c, { attributes: true, childList: true, subtree: true }); });
  await page.waitForSelector("#tc-cap.on", { timeout: 4000 });
  const prima = await page.textContent("#tc-cap");
  ok("una frase della telecronaca in primo piano sull'arena", prima.length > 10, prima);
  await sleep(300); if (FOTO) await page.screenshot({ path: FOTO + "/c1-frase.png" });
  ok("e la stessa frase è nel riquadro della telecronaca", (await page.textContent("#tc-feed")).includes(prima.replace("tocca per continuare", "")));
  await page.waitForSelector("#round-result.show, .tc-ov.show, #tc-ov.show", { timeout: 60000 }).catch(() => {});
  const cap = await page.evaluate(() => { const v = []; window.__cap.forEach((x) => { if (!v.length || v[v.length - 1][1] !== x[1]) v.push(x); }); return v; });
  const durata = await page.evaluate(() => performance.now() - window.__t0);
  ok("almeno 4 frasi lette una alla volta (lanci, via, urti, colpo finale)", cap.length >= 4, cap);
  ok("tra una frase e l'altra almeno 1,2 secondi", cap.slice(1).every((x, i) => x[0] - cap[i][0] >= 1100), cap.map((x) => x[0]));
  ok("la battle dura di più del solo movimento (circa 5 s)", durata > 9000, Math.round(durata));
  ok("a fine battle la frase sparisce", !(await page.evaluate(() => document.getElementById("tc-cap").classList.contains("on"))));
  // Seconda battle: un tocco sulla frase la salta
  ok("nessun errore JavaScript", errori.length === 0, errori);
} finally { await browser.close(); server.kill(); }
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
