// Prova delle guide «Le tue combo» e «Scegliere i pezzi» (Come si gioca ›
// Guide passo passo) e della riga dei punti forti nell'editor delle combo.
// SOLO sulla copia locale, da ospite: non serve Supabase.
// Uso: python3 -m http.server 8765 --bind 127.0.0.1 (dalla cartella del gioco), poi
//      PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/guide-locale.mjs
import { createRequire } from "module";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const SITE = "http://127.0.0.1:8765/index.html";
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const aspetta = (page, t, ms = 6000) => page.waitForFunction((t) => document.getElementById("tut-layer").classList.contains("show") && document.getElementById("tut-title").textContent === t, t, { timeout: ms }).then(() => true, () => false);
const bottone = (page, testo) => page.locator("#tut-actions button", { hasText: testo }).click();
const evidenzia = async (page, sel) => { await sleep(700); return page.evaluate((sel) => {
  const s = document.getElementById("tut-spot"), el = document.querySelector(sel);
  if (!el || getComputedStyle(s).display === "none") return false;
  const a = s.getBoundingClientRect(), b = el.getBoundingClientRect();
  return a.left <= b.left + 1 && a.top <= b.top + 1 && a.right >= b.right - 1 && a.bottom >= b.bottom - 1;
}, sel); };
const SHOT = process.env.SHOT_DIR || "/tmp/sb-e2e";

async function apriGuida(page, id) {
  await page.evaluate(() => { const c = document.getElementById("guide-fold").closest(".mode-card"); if (!c.classList.contains("open")) c.querySelector(".mode-head").click(); });
  await sleep(300);
  if (!(await page.evaluate(() => document.getElementById("guide-fold").classList.contains("open")))) await page.click("#guide-fold .fold-head");
  await sleep(300);
  await page.click(`[data-guida="${id}"]`);
}

const browser = await chromium.launch();
const errori = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errori.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::/.test(m.text())) errori.push(m.text()); });
  await page.addInitScript(() => { if (!localStorage.getItem("ssb_tutorial")) localStorage.setItem("ssb_tutorial", JSON.stringify({ opens: 1 })); });
  await page.goto(SITE); await sleep(2500);
  // la prima guida si propone da sola (secondo accesso): la chiudo con «Più tardi»
  if (await aspetta(page, "Benvenuto in Astrospin!", 2500)) await bottone(page, "Più tardi");

  // ---------- Le tue combo ----------
  ok("in Guide passo passo ci sono cinque guide", (await page.locator("#guide-fold .help-link").count()) === 5);
  await apriGuida(page, "combo");
  ok("«Le tue combo»: benvenuto senza «Non mostrarla più»", await aspetta(page, "Le tue combo") &&
    (await page.locator("#tut-actions button").allTextContents()).join("|") === "Iniziamo|Più tardi");
  ok("in alto il nome della guida", (await page.textContent("#tut-step")) === "Guida · Le tue combo");
  await bottone(page, "Iniziamo");
  ok("apri le combo: evidenziata la voce Combo", await aspetta(page, "Apri le combo") && await evidenzia(page, "#tab-combo"));
  await page.click("#tab-combo");
  ok("apri una combo: evidenziata la prima", await aspetta(page, "Apri una combo") && await evidenzia(page, ".cc-testa"));
  await page.locator(".cc-testa").first().click();
  ok("tocca un pezzo: evidenziati i tre pezzi", await aspetta(page, "Tocca un pezzo") && await evidenzia(page, ".cc-pezzi"));
  await page.click(".cc-pz[data-k=lame]");
  ok("scegli il pezzo nuovo: evidenziata la fila", await aspetta(page, "Scegli il pezzo nuovo") && await evidenzia(page, ".cc-riga"));
  ok("riga dei punti forti sotto la fila", (await page.locator(".cc-forti").count()) === 1);
  await page.locator('[data-pezzo="lame:squalo"]').click().catch(() => {});
  if (await page.evaluate(() => document.querySelector('[data-pezzo="lame:squalo"]').classList.contains("sel")) && !(await aspetta(page, "I punti forti", 1500))) {
    await page.locator('[data-pezzo="lame:cavaliere"]').click();
  }
  ok("cambiato il pezzo: si passa ai punti forti", await aspetta(page, "I punti forti") && await evidenzia(page, ".cc-forti"));
  await page.locator('[data-pezzo="lame:squalo"]').click().catch(() => {});
  await sleep(300);
  const forti = await page.textContent(".cc-forti");
  ok("Supernova: valori e punti forti", /Supernova · Attacco 9 · Difesa 2 · Stamina 3 · 35\sg/.test(forti) && /Molto forte in Attacco, debole in Difesa, pesante/.test(forti), forti);
  await page.screenshot({ path: SHOT + "/guide-combo-forti.png" });
  await bottone(page, "Ok, ho capito");
  ok("la scheda della combo", await aspetta(page, "La scheda della combo") && await evidenzia(page, ".cc-corpo .td"));
  await bottone(page, "Ok, ho capito");
  ok("salva: evidenziato «Salva le combo»", await aspetta(page, "Salva") && await evidenzia(page, "#btn-deck-save"));
  await page.click("#btn-deck-save");
  ok("fine guida «Fatto!»", await aspetta(page, "Fatto!"));
  await bottone(page, "Torna alle guide");
  await sleep(500);
  ok("torna in Home › Come si gioca con le guide aperte", await page.evaluate(() => document.querySelector(".screen.active").id === "screen-home" &&
    document.getElementById("home-card-regole").classList.contains("open") && document.getElementById("guide-fold").classList.contains("open")));
  ok("«Le tue combo» segnata ✓ Fatta", /✓ Fatta/.test(await page.textContent('[data-guida-segno="combo"]')));
  ok("«La prima partita» indicata come prossima", /Prossima/.test(await page.textContent('[data-guida-segno="prima"]')));
  await page.screenshot({ path: SHOT + "/guide-ritorno.png" });
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ssb_tutorial")));
  ok("la prima guida resta da proporre (non segnata come fatta)", st && !st.done && !st.never, JSON.stringify(st));

  // ---------- Scegliere i pezzi ----------
  await apriGuida(page, "pezzi");
  ok("«Scegliere i pezzi»: benvenuto", await aspetta(page, "Scegliere i pezzi"));
  await bottone(page, "Iniziamo");
  ok("apri le combo", await aspetta(page, "Apri le combo"));
  await page.click("#tab-combo");
  await aspetta(page, "Apri una combo");
  await page.locator(".cc-testa").nth(1).click();
  ok("guarda la Lama: evidenziata la Lama", await aspetta(page, "Guarda la Lama") && await evidenzia(page, ".cc-pz[data-k=lame]"));
  await page.click(".cc-pz[data-k=lame]");
  ok("valori e punti forti", await aspetta(page, "Valori e punti forti") && await evidenzia(page, ".cc-forti"));
  await bottone(page, "Ok, ho capito");
  ok("chi batte chi (al centro)", await aspetta(page, "Chi batte chi"));
  await bottone(page, "Ok, ho capito");
  ok("tre pezzi insieme: evidenziata la scheda", await aspetta(page, "Tre pezzi insieme") && await evidenzia(page, ".cc-corpo .td"));
  await bottone(page, "Ok, ho capito");
  ok("il peso: evidenziato il peso", await aspetta(page, "Il peso") && await evidenzia(page, ".cc-corpo .cc-peso"));
  await page.screenshot({ path: SHOT + "/guide-pezzi-peso.png" });
  await bottone(page, "Ok, ho capito");
  ok("le 3 combo insieme", await aspetta(page, "Le 3 combo insieme"));
  await bottone(page, "Ok, ho capito");
  ok("«Ora tocca a te» nell'editor", await aspetta(page, "Ora tocca a te"));
  await bottone(page, "Ok, ho capito");
  ok("poi «Salva»", await aspetta(page, "Salva") && await evidenzia(page, "#btn-deck-save"));
  await page.click("#btn-deck-save");
  ok("fine «Ben fatto!»", await aspetta(page, "Ben fatto!"));
  await bottone(page, "Torna alle guide");
  await sleep(500);
  ok("di nuovo alle guide, due ✓", !(await page.evaluate(() => document.getElementById("tut-layer").classList.contains("show"))) &&
    (await page.evaluate(() => document.querySelector(".screen.active").id)) === "screen-home" &&
    (await page.locator("#guide-fold .g-segno.fatta").count()) === 2);
  await page.click("#tab-combo"); await sleep(400);
  await page.locator(".cc-testa").first().click(); await sleep(300);

  // ---------- punti forti di altri pezzi ----------
  await page.click(".cc-pz[data-k=punte]"); await sleep(200);
  const p2 = await page.evaluate(() => { const b = document.querySelector('[data-pezzo="punte:point"]'); b.click(); return true; });
  await sleep(200);
  const f2 = await page.textContent(".cc-forti");
  ok("Aria: equilibrata", /Aria · Attacco 5 · Difesa 4 · Stamina 3 · 2\sg/.test(f2) && /Equilibrata/.test(f2), f2);
  ok("nessun errore JavaScript", errori.length === 0, errori.join(" | "));
  await ctx.close();
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message);
} finally {
  await browser.close();
}
console.log(pass + " passati, " + fail + " falliti");
process.exit(fail ? 1 : 0);
