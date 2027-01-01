// Inglese in prova (23/12): senza scelta il gioco resta in italiano; con «English» (o ?lang=en) i testi si traducono,
// i nomi dei pezzi restano in italiano, nessun errore; «Italiano» riporta indietro. SOLO copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/inglese-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8786/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const server = spawn("python3", ["-m", "http.server", "8786", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
const testo = (p) => p.evaluate(() => document.body.innerText);
try {
  // Ospite con il telefono in inglese: resta l'italiano finché non si sceglie
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: "en-US" });
  const g = await ctx.newPage();
  g.on("pageerror", (e) => errori.push(e.message));
  await g.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  await g.goto(SITO); await sleep(1500);
  ok("senza scelta resta l'italiano (anche con il telefono in inglese)", /Accedi/.test(await testo(g)) && await g.evaluate(() => window.SSB_LINGUA) === "it");
  ok("pulsante «English» in fondo alla Home", /English/.test(await g.textContent(".app-version")));
  await g.evaluate(() => document.querySelector(".lingua-btn").click()); await g.waitForLoadState("load"); await sleep(1500);
  const t = await testo(g);
  ok("con «English» la Home è in inglese", /Log in/.test(t) && /Create an account/.test(t) && /How to play/.test(t) && !/Come si gioca/.test(t), t.slice(0, 300));
  ok("la scelta resta sul dispositivo e cambia la lingua della pagina", await g.evaluate(() => localStorage.getItem("ssb_lingua") === "en" && document.documentElement.lang === "en"));
  await foto(g, "en-1-ospite");
  await g.evaluate(() => document.querySelector(".lingua-btn").click()); await g.waitForLoadState("load"); await sleep(1500);
  ok("«Italiano» riporta l'italiano", /Accedi/.test(await testo(g)) && await g.evaluate(() => window.SSB_LINGUA) === "it");
  await ctx.close();

  // Giocatore con l'account, da link ?lang=en: Home, Combo, Sfide
  const a = await utente("Eng"); await patch("profiles?id=eq." + a.id, { deck: DECK });
  const p = await apriSito(browser, SITO + "?lang=en", a, errori);
  await sleep(1000);
  const h = await testo(p);
  ok("con ?lang=en la Home del giocatore è in inglese", /Play now/.test(h) && !/Gioca ora/.test(h), h.slice(0, 400));
  const num = await p.evaluate(() => ["15 partite giocate", "Mancano 114 XP al Livello 5", "Mancano 12 punti a Cometa", "3 per le battle vinte"].map(window.ssbT).join("|"));
  ok("frasi con i numeri tutte in inglese", num === "15 matches played|114 XP to Level 5|12 points to Cometa|3 for the battles won", num);
  await foto(p, "en-2-home");
  await p.click("#tab-combo"); await sleep(1200);
  const c = await testo(p);
  ok("Combo in inglese, nomi dei pezzi in italiano", /combo/i.test(c) && /(Supernova|Meteora|Cometa|Titano|Nebulosa|Luna)/.test(c) && !/Orbit (Bassa|Media|Alta)/.test(c), c.slice(0, 400));
  await foto(p, "en-3-combo");
  await p.click("#tab-sfide"); await sleep(1200);
  ok("Sfide in inglese", /Challenge/i.test(await testo(p)));
  await foto(p, "en-4-sfide");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} catch (e) {
  ok("eccezione: " + e.message.split("\n")[0], false);
} finally {
  await browser.close(); server.kill();
}
fine();
