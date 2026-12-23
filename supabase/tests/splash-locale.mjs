// Prova dello splash all'ingresso e del nome grafico in Home. Non serve Supabase: bastano i file del gioco.
// Uso: python3 -m http.server 8765 --bind 127.0.0.1 (dalla cartella del gioco), poi
//      PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/splash-locale.mjs
// Con FOTO=/cartella salva anche le immagini.
import { createRequire } from "module";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");
const SITE = "http://127.0.0.1:8765/index.html", FOTO = process.env.FOTO;
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const b = await chromium.launch();
async function nuova(opz = {}, prima) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opz });
  const p = await ctx.newPage(); p.errori = [];
  p.on("pageerror", (e) => p.errori.push(e.message));
  p.on("console", (m) => { if (/Content Security Policy/.test(m.text())) p.errori.push(m.text()); });
  await p.addInitScript(() => localStorage.setItem("ssb_tutorial", JSON.stringify({ opens: 5, done: true, skip: true })));
  // Misura quanto resta a schermo, dal momento in cui compare
  await p.addInitScript(() => { new MutationObserver((_, o) => {
    const s = document.getElementById("splash");
    if (s && !window.__da) { window.__da = performance.now(); }
    if (window.__da && !s) { window.__durata = performance.now() - window.__da; o.disconnect(); }
  }).observe(document, { childList: true, subtree: true }); });
  if (prima) await p.addInitScript(prima);
  return p;
}
const classe = (p) => p.evaluate(() => { const s = document.getElementById("splash"); return s ? s.className || "intero" : null; });
const durata = async (p) => { await p.waitForFunction(() => window.__durata, null, { timeout: 8000 }); return p.evaluate(() => Math.round(window.__durata)); };
const fermaA = (p, ms) => p.evaluate((t) => document.getAnimations().filter((a) => a.effect.target.closest("#splash")).forEach((a) => { a.pause(); a.currentTime = t; }), ms);

// 1. Prima apertura del giorno, poi riapertura, poi il giorno dopo
let p = await nuova();
await p.goto(SITE + "?splash=1", { waitUntil: "commit" }); await p.waitForSelector("#splash");
ok("prima apertura: splash intero", (await classe(p)) === "intero", await classe(p));
let d = await durata(p); ok("intero: circa 3 secondi, poi sparisce", d > 2700 && d < 3700, d + " ms");
ok("Home visibile e toccabile dopo", await p.locator("#btn-guest-subito").click({ trial: true, timeout: 2000 }).then(() => true, () => false));
await p.reload({ waitUntil: "commit" }); await p.waitForSelector("#splash");
ok("riapertura nello stesso giorno: corto", (await classe(p)) === "corto");
d = await durata(p); ok("corto: circa 1 secondo", d > 900 && d < 1900, d + " ms");
await p.evaluate(() => localStorage.setItem("ssb_splash", "2026-1-1"));
await p.reload({ waitUntil: "commit" }); await p.waitForSelector("#splash");
ok("un altro giorno: di nuovo intero", (await classe(p)) === "intero");
await p.waitForTimeout(300);
const dove = await p.locator("#btn-guest-subito").boundingBox();
await p.mouse.click(dove.x + 20, dove.y + 20); d = await durata(p);
ok("un tocco lo salta", d < 2000, d + " ms");
ok("il tocco non preme i pulsanti sotto", await p.evaluate(() => document.getElementById("screen-home").classList.contains("active")));
ok("nessun errore in pagina", p.errori.length === 0, p.errori.join(" | "));

// 2. Link diretti e notifiche: niente splash
for (const q of ["sfida=ABC123", "torneo=ABC123", "apri=sfide"]) {
  p = await nuova(); await p.goto(SITE + "?splash=1&" + q, { waitUntil: "domcontentloaded" });
  ok("niente splash con ?" + q.split("=")[0], (await classe(p)) === null);
}
// 3. Fuori dalle prove automatiche parte da solo, senza ?splash=1
p = await nuova({}, () => Object.defineProperty(navigator, "webdriver", { get: () => false }));
await p.goto(SITE, { waitUntil: "commit" }); await p.waitForSelector("#splash"); ok("dal telefono vero parte da solo", (await classe(p)) === "intero");
// 4. Riduci movimento
p = await nuova({ reducedMotion: "reduce" }); await p.goto(SITE + "?splash=1", { waitUntil: "commit" }); await p.waitForSelector("#splash .l-uni");
ok("riduci movimento: immagine ferma", (await classe(p)) === "fermo" && (await p.evaluate(() => document.getAnimations().filter((a) => a.effect.target.closest("#splash")).length)) === 0);
d = await durata(p); ok("ferma: circa 1 secondo", d < 1900, d + " ms");
// 5. Memoria del dispositivo bloccata: parte lo stesso e se ne va
p = await nuova({}, () => { const v = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (k === "ssb_splash") throw new Error("bloccata"); return v.call(this, k); }; });
await p.goto(SITE + "?splash=1", { waitUntil: "commit" }); d = await durata(p); ok("memoria bloccata: sparisce lo stesso", d < 3700, d + " ms");
// 6. Il nome sta nello schermo, su ogni formato; Home con il nome grafico
for (const [n, w, h] of [["iphone", 390, 844], ["iphone-piccolo", 375, 667], ["stretto", 320, 568], ["orizzontale", 844, 390], ["computer", 1280, 800]]) {
  p = await nuova({ viewport: { width: w, height: h } }); await p.goto(SITE + "?splash=1", { waitUntil: "commit" }); await p.waitForSelector("#splash .l-uni"); await p.waitForTimeout(150);
  await fermaA(p, 2300);
  const r = await p.evaluate(() => { const b = document.querySelector("#splash .logo").getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && b.width > 180; });
  ok("nome intero nello schermo: " + n, r);
  if (FOTO) await p.screenshot({ path: `${FOTO}/splash-${n}.png` });
}
for (const [n, opz] of [["chiaro", { colorScheme: "light" }], ["scuro", { colorScheme: "dark" }], ["stretto", { viewport: { width: 320, height: 568 } }]]) {
  p = await nuova(opz); await p.goto(SITE); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const i = document.querySelector("#screen-home .nome-gioco"), b = i.getBoundingClientRect(); return { w: i.naturalWidth, alt: i.alt, dentro: b.right <= innerWidth, largo: document.documentElement.scrollWidth <= innerWidth }; });
  ok("nome grafico in Home: " + n, r.w > 0 && r.alt === "Astrospin Universe" && r.dentro && r.largo, JSON.stringify(r));
  if (FOTO) await p.screenshot({ path: `${FOTO}/home-${n}.png` });
}
await b.close();
console.log(`\n${pass} ok, ${fail} no`); process.exit(fail ? 1 : 0);
