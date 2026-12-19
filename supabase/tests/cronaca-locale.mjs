// Telecronaca leggibile (richiesta di Daniele del 19/12), partita contro il computer, nessun dato online:
// lo scontro scorre a velocità normale, poi i momenti chiave tornano in replay al rallentatore con la frase in primo piano.
// Un tocco sul replay lo salta. Foto a 375 px se si passa una cartella.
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
    new MutationObserver(() => { if (c.classList.contains("on")) window.__cap.push([Math.round(performance.now() - window.__t0), c.textContent]); }).observe(c, { attributes: true, childList: true, subtree: true }); });
  // Lo scontro scorre a velocità normale, senza scritte sopra
  await sleep(3000);
  ok("durante lo scontro nessuna scritta sopra l'arena", (await page.evaluate(() => window.__cap.length)) === 0, await page.evaluate(() => window.__cap));
  ok("il riquadro della telecronaca sotto l'arena non c'è più", !(await page.isVisible("#tc-box")));
  await page.waitForSelector("#tc-cap.on", { timeout: 6000 });
  const prima = await page.textContent("#tc-cap");
  ok("poi il replay al rallentatore con la frase in primo piano", /REPLAY/.test(prima) && prima.length > 20, prima);
  ok("la frase del replay sta sotto l'arena, non la copre", await page.evaluate(() => document.getElementById("tc-cap").getBoundingClientRect().top >= document.getElementById("arena").getBoundingClientRect().bottom - 1));
  await sleep(300); if (FOTO) await page.screenshot({ path: FOTO + "/c1-frase.png" });
  await sleep(700); if (FOTO) await page.screenshot({ path: FOTO + "/c1b-sorvolo.png" });
  await page.waitForSelector("#tc-overlay.show, #round-result.show", { timeout: 60000 }).catch(() => {});
  const cap = await page.evaluate(() => { const v = []; window.__cap.forEach((x) => { if (!v.length || v[v.length - 1][1] !== x[1]) v.push(x); }); return v; });
  const durata = await page.evaluate(() => performance.now() - window.__t0);
  ok("da 2 a 3 momenti chiave rivisti, uno alla volta", cap.length >= 2 && cap.length <= 3, cap);
  ok("il replay parte dopo lo scontro (circa 5 s)", cap[0] && cap[0][0] >= 4000, cap.map((x) => x[0]));
  ok("ogni momento resta il tempo di leggerlo (almeno 1 s)", cap.slice(1).every((x, k) => x[0] - cap[k][0] >= 1000), cap.map((x) => x[0]));
  ok("la battle non annoia: tra 7 e 16 secondi fino all'esito", durata > 7000 && durata < 16000, Math.round(durata));
  // Dettaglio della battle: barre sottili invece della tabella
  await page.waitForSelector("#round-result.show", { timeout: 15000 }); await page.click("#btn-rr-details"); await sleep(300);
  ok("dettaglio della battle a barre (combinazione, lancio, prestazione)", (await page.locator("#breakdown-body .rrb-voce").count()) >= 2 && (await page.locator("#breakdown-body .rrb-bar").count()) >= 4);
  ok("il dettaglio sta nello schermo", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator("#breakdown-body").scrollIntoViewIfNeeded(); if (FOTO) await page.screenshot({ path: FOTO + "/c2-barre.png" });
  ok("finito il replay l'arena torna dritta e intera", await page.evaluate(() => { const m = document.getElementById("arena").getContext("2d").getTransform(); return m.a === 1 && m.b === 0 && m.c === 0 && m.d === 1 && m.e === 0 && m.f === 0; }));
  ok("a fine replay la frase sparisce", !(await page.evaluate(() => document.getElementById("tc-cap").classList.contains("on"))));
  // Seconda battle: un tocco sul replay lo salta
  await page.waitForSelector("#round-result.show", { timeout: 15000 }); await page.click("#btn-next");
  await page.waitForSelector("#ring-overlay.show", { timeout: 8000 });
  await page.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]');
  await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 5000 }); await sleep(700); await page.mouse.click(40, 780);
  await page.waitForSelector("#tc-cap.on", { timeout: 12000 }); const t1 = Date.now();
  await page.click("#tc-cap"); await page.waitForSelector("#tc-overlay.show, #round-result.show", { timeout: 15000 }).catch(() => {});
  ok("un tocco sul replay lo salta", Date.now() - t1 < 2500, Date.now() - t1);
  ok("nessun errore JavaScript", errori.length === 0, errori);
} finally { await browser.close(); server.kill(); }
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
