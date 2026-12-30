// Assistenza nel gioco: Profilo › Assistenza e Come si gioca › Assistenza, messaggio salvato con segnala().
// Profilo che si apre con tutte le schede chiuse. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/assistenza.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, utente, sleep, apriSito } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8771/";
const gio = await utente("Assi");
const server = spawn("python3", ["-m", "http.server", "8771", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
try {
  await sleep(800);
  const p = await apriSito(browser, BASE, gio, errori);
  await p.evaluate(() => document.getElementById("acct-displayname").click()); await sleep(800);
  ok("il Profilo si apre con tutte le schede chiuse", await p.evaluate(() => document.querySelectorAll("#profile-sections > .mode-card.open").length === 0));
  if (FOTO) await p.screenshot({ path: FOTO + "/profilo-chiuso.png" });
  // apro una scheda, esco e rientro: di nuovo tutto chiuso
  await p.click("#profile-sections > .mode-card:first-child > .mode-head");
  ok("toccando «Dati del giocatore» si apre", await p.evaluate(() => document.querySelector("#profile-sections > .mode-card:first-child").classList.contains("open")));
  await p.click('[data-nav-back="btn-profile-back"]'); await sleep(500);
  await p.evaluate(() => document.getElementById("acct-displayname").click()); await sleep(800);
  ok("rientrando nel Profilo le schede sono di nuovo chiuse", await p.evaluate(() => document.querySelectorAll("#profile-sections > .mode-card.open").length === 0));
  await p.click("#btn-profile-assistenza"); await sleep(400);
  ok("il pulsante Assistenza apre il riquadro", await p.evaluate(() => document.getElementById("ass-ov").classList.contains("show")));
  ok("il riquadro dice versione e dispositivo allegati", /versione del gioco \(4\.[0-9]/.test(await p.textContent("#ass-nota")));
  await p.click("#ass-manda"); await sleep(300);
  ok("senza scegliere il tipo non parte", /Scegli di che cosa/.test(await p.textContent("#ass-msg")));
  await p.click('[data-ass="gioco"]');
  await p.fill("#ass-testo", "Il lancio si blocca <b>a volte</b>");
  if (FOTO) await p.screenshot({ path: FOTO + "/assistenza.png" });
  await p.click("#ass-manda"); await sleep(1500);
  ok("messaggio arrivato", /Grazie/.test(await p.textContent("#ass-msg")), await p.textContent("#ass-msg"));
  const r = (await rest("segnalazioni?profile_id=eq." + gio.id)).data;
  ok("salvato con tipo, testo, versione e dispositivo", r.length === 1 && r[0].tipo === "gioco" && r[0].testo.includes("<b>a volte</b>") && /^4\.\d/.test(r[0].versione) && /dal browser/.test(r[0].dispositivo), r);
  const mio = await rest("segnalazioni", {}, gio.tok);
  ok("il giocatore non rilegge i messaggi dalla tabella", mio.status >= 400 || (Array.isArray(mio.data) && mio.data.length === 0), mio);
  await p.click("#ass-x"); await sleep(300);
  ok("il riquadro si chiude", !(await p.evaluate(() => document.getElementById("ass-ov").classList.contains("show"))));
  // Ospite: dalla guida «Come si gioca» vede l'invito a entrare
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } }), o = await ctx.newPage();
  o.on("pageerror", (e) => errori.push(e.message));
  await o.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  await o.goto(BASE); await sleep(2000);
  await o.evaluate(() => document.querySelector("#home-modes .ass-apri").click()); await sleep(300);
  ok("un ospite vede «entra con il tuo account» e niente modulo", await o.evaluate(() => getComputedStyle(document.getElementById("ass-form")).display === "none" && getComputedStyle(document.getElementById("ass-ospite")).display !== "none"));
  ok("nessun errore nella pagina (tranne il tempo reale spento nella prova)", errori.filter((e) => !/realtime/i.test(e)).length === 0, errori);
} finally { await browser.close(); server.kill(); }
fine();
