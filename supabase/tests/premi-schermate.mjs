// Schermata «Il cielo» (ex Premi) nel gioco e prova di un premio contro il computer, a 375 px.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/premi-schermate.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
import * as M from "../functions/_shared/motore.js";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8768/";
const a = await utente("Pia"), b = await utente("Rino"); await patch("profiles?id=eq." + a.id, { deck: DECK });
const duello = (creato) => post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "finito", winner: a.id, score_a: 4, score_b: 0, target: 4, created_at: creato });
const inizio = (await rest("stagione?id=eq.1")).data[0].da; await patch("stagione?id=eq.1", { da: "2099-01-01T00:00:00Z" }); // qui si prova l'anteprima
await duello(new Date().toISOString()); await duello(new Date().toISOString()); await duello(new Date(Date.now() - 40 * 864e5).toISOString());
const server = spawn("python3", ["-m", "http.server", "8768", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(1000);
const browser = await chromium.launch(), errori = [];
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); }, largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const schermo = (p) => p.evaluate(() => document.querySelector(".screen.active").id), aspetta = (p, id) => p.waitForFunction((x) => document.querySelector(".screen.active").id === x, id, { timeout: 15000 });
async function apri(p, nome) { await p.evaluate(() => document.getElementById("card-premi-head").click()); await p.click('[data-cielo="mappa"]'); await p.locator(".premio-riga", { hasText: nome }).click(); await aspetta(p, "screen-premio"); }
async function ordina(p) { await p.waitForSelector("#screen-order.active .order-btn", { timeout: 15000 }); for (let i = 0; i < 3; i++) await p.locator("#screen-order .order-btn:not(.picked)").first().click(); }
async function lancia(p) { await p.waitForSelector("#ring-overlay.show", { timeout: 15000 }); await p.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]'); await p.waitForSelector("#ring-tap:not([disabled])", { timeout: 8000 }); await sleep(1100); await p.mouse.click(40, 780); await aspetta(p, "screen-battle"); }
try {
  const p = await apriSito(browser, BASE + "index.html", a, errori), salvate = JSON.stringify((await rest("profiles?id=eq." + a.id)).data[0].deck), locali = () => p.evaluate(() => JSON.stringify([localStorage.ssb_my_deck, localStorage.ssb_deck_slot0])), prima = await locali();
  await p.locator("#card-premi-head").scrollIntoViewIfNeeded(); await foto(p, "p-home"); await p.click("#card-premi-head"); await p.click('[data-cielo="mappa"]'); await p.locator(".premio-riga").first().waitFor(); await sleep(1200); await foto(p, "p-premi");
  const t = await p.textContent("#premi-punti"), v = await p.textContent("#premi-lista");
  // Cielo: 2 stelle 40 giorni fa + 2 vittorie oggi (2+2), Fiamma spenta in mezzo = 6 stelle, più le missioni di quei giorni
  // (cambiano con la data: il totale si rifà con il motore sulle stesse partite)
  const G = M.cieloStelle(M.gamesOfPlayer((await rest("duels?status=eq.finito&challenger_id=eq." + a.id)).data, [], a.id, null));
  ok("6 stelle dalle partite, più al massimo 6 di missioni", G >= 6 && G <= 12, G);
  // Più le stelle delle tappe del Percorso del Custode (dal 23/12: combo salvate, prima partita online…)
  const S = M.cieloStelle(M.gamesOfPlayer((await rest("duels?status=eq.finito&challenger_id=eq." + a.id)).data, [], a.id, null), M.percorsoStelle(((await rest("percorso?profile_id=eq." + a.id)).data?.[0] || {}).tappe || {}));
  ok("stelle: tutte le partite online, capitolo 1", t.includes("⭐ " + S) && /Tappa 1 · /.test(t), t); ok("quanto manca al prossimo premio", ((soglia, nome) => t.includes((soglia - S === 1 ? "mancherebbe " : "mancherebbero ") + (soglia - S) + " a «" + nome + "»"))(...(S < 15 ? [15, "Supernova Natale"] : [45, "Vortice"])), t);
  ok("mappa: capitoli in ordine con i premi, poi il regalo della beta", /Tappa 1.*Supernova Natale.*Vortice.*Tappa 2.*Titano Galassia.*Tappa 3.*Nettuno.*Regali.*Cometa Pioniere.*È per te/s.test(v), v); ok("immagini caricate", await p.evaluate(() => [...document.querySelectorAll("#premi-lista img")].every((i) => i.complete && i.naturalWidth > 0))); ok("premi dentro lo schermo", await largo(p));
  await p.locator(".premio-riga", { hasText: "Nettuno" }).click(); await sleep(500); await foto(p, "p-eclissi"); ok("scheda con superpotere e punto debole", /Scudo.*Punto debole/s.test(await p.textContent("#premio-corpo"))); ok("scheda dentro lo schermo", await largo(p));
  // Partita di prova fino in fondo
  await p.click("#btn-premio-prova"); await ordina(p); await foto(p, "p-ordine"); ok("si parte dalle mie combo con il pezzo nuovo", /Nettuno/.test(await p.textContent("#screen-order"))); await p.locator("#screen-order button", { hasText: "Gioca" }).click();
  let spiegato = false;
  for (let n = 1; n < 30; n++) {
    await lancia(p); await p.waitForFunction(() => !document.getElementById("round-result").classList.contains("show"), null, { timeout: 20000 }); await p.waitForSelector("#round-result.show", { timeout: 90000 }); if (n === 1) { await foto(p, "p-battle"); spiegato = /Superpotere/.test(await p.textContent("#screen-battle")); ok("prima battle: si vede la combo «Nettuno»", /Nettuno/.test(await p.textContent("#scoreboard"))); }
    await p.click("#btn-next"); await sleep(600); const s = await schermo(p); if (s === "screen-match-end") break; if (s === "screen-order") { await ordina(p); await p.locator("#screen-order button", { hasText: "Gioca" }).click(); }
  }
  ok("partita di prova finita", (await schermo(p)) === "screen-match-end"); ok("il riepilogo spiega il superpotere", spiegato); await foto(p, "p-fine"); { const v = p.viewportSize(); await p.setViewportSize({ width: 390, height: 797 }); await sleep(300); const x = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight); ok("fine partita contro il computer in una schermata", x <= 0, x); await foto(p, "p-fine-390"); await p.setViewportSize(v); }
  await p.click("#btn-rematch"); await ordina(p); ok("rigioca: ancora con il premio", /Nettuno/.test(await p.textContent("#screen-order")));
  await p.evaluate(() => document.querySelector("#screen-order [data-nav-back-fn]").click()); await sleep(600); ok("indietro: si torna al premio", (await schermo(p)) === "screen-premio", await schermo(p));
  ok("le combo salvate non cambiano", (await locali()) === prima && JSON.stringify((await rest("profiles?id=eq." + a.id)).data[0].deck) === salvate);
  for (const n of ["Supernova Natale", "Vortice", "Orbita Media 7"]) { await apri(p, n); await p.click("#btn-premio-prova"); await p.waitForSelector("#screen-order.active .order-btn"); ok(`«${n}» si prova`, (await p.textContent("#screen-order")).includes(n)); if (n === "Supernova Natale") await foto(p, "p-skin"); await p.evaluate(() => document.querySelector("#screen-order [data-nav-back-fn]").click()); await sleep(400); }
  // Scelta della combo di prova
  await apri(p, "Nettuno"); const mie = JSON.parse(salvate).combos || JSON.parse(salvate);
  await p.selectOption("#premio-dove", "1"); ok("cambio combo: arrivano ratchet e punta di quella combo", (await p.inputValue("#premio-ratchet")) === mie[1].ratchet && (await p.inputValue("#premio-punta")) === mie[1].punta);
  await p.selectOption("#premio-ratchet", { label: "Orbita Media 7" }); await p.selectOption("#premio-punta", mie[2].punta); await p.evaluate(() => document.getElementById("premio-combo").scrollIntoView()); await foto(p, "p-combo"); ok("scelta della combo dentro lo schermo", await largo(p));
  await p.click("#btn-premio-prova"); await p.waitForSelector("#screen-order.active .order-btn"); const o = await p.locator("#screen-order .order-btn").allTextContents();
  ok("Nettuno è nella seconda combo, con Orbita Media 7", o.length === 3 && !/Nettuno/.test(o[0]) && /Nettuno.*Orbita Media 7/s.test(o[1]), o); const punte = o.map((x) => ["Fulmine", "Fuoco", "Terra", "Acqua", "Aria", "Luce", "Vento", "Ghiaccio", "Ombra"].find((n) => x.includes(n))); ok("pezzo preso da un'altra combo: scambiato, mai doppio", new Set(punte).size === 3, [punte, o]); await foto(p, "p-combo-ordine");
  await ordina(p); await p.locator("#screen-order button", { hasText: "Gioca" }).click(); await lancia(p); await p.waitForSelector("#round-result.show", { timeout: 40000 }); ok("battle giocata con due premi nella stessa combo", true);
  await p.reload(); await sleep(2500); await apri(p, "Vortice"); await p.selectOption("#premio-lama", { label: "Titano Galassia" }); await p.click("#btn-premio-prova"); await p.waitForSelector("#screen-order.active .order-btn"); ok("skin scelta: la Lama normale passa altrove", (await p.locator("#screen-order .order-btn").allTextContents()).filter((x) => /Titano/.test(x)).length === 1);
  ok("le combo salvate non cambiano neanche così", (await locali()) === prima && JSON.stringify((await rest("profiles?id=eq." + a.id)).data[0].deck) === salvate); await p.evaluate(() => document.querySelector("#screen-order [data-nav-back-fn]").click()); await sleep(400);
  // Fuori dalla prova tutto come sempre
  await p.evaluate(() => { document.getElementById("btn-qm-cpu").click(); document.getElementById("btn-cpu-start").click(); }); await aspetta(p, "screen-deck"); ok("partita normale: combo di sempre, nessun premio", !/Nettuno|Vortice|Orbita Media 7|Natale/.test(await p.textContent("#screen-deck")));
  // Bozza: la vede e la prova solo chi gestisce il gioco
  await post("premi", { id: "x-super", tipo: "pezzo", kind: "lame", nome: "Superpotente", type: "attacco", a: 12, d: 12, s: 12, immagine: "assets/premio-eclissi.jpg", punti: 900, stato: "bozza" });
  await p.evaluate(() => document.getElementById("card-premi-head").click()); await sleep(1500); ok("gli altri non vedono la bozza", !/Superpotente/.test(await p.textContent("#premi-lista")));
  await post("amministratori", { id: b.id }); const z = await apriSito(browser, BASE + "index.html", b, errori); await apri(z, "Superpotente"); await foto(z, "p-bozza"); ok("chi gestisce la vede segnata come bozza", /la vedi solo tu/.test(await z.textContent("#premio-corpo")) && await largo(z));
  await z.click("#btn-premio-prova"); await ordina(z); ok("senza punti la prova lo stesso", /Superpotente/.test(await z.textContent("#screen-order"))); await z.locator("#screen-order button", { hasText: "Gioca" }).click(); await lancia(z); await z.waitForSelector("#round-result.show", { timeout: 40000 }); ok("battle giocata con la bozza", true);
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 500)); } finally { await patch("stagione?id=eq.1", { da: inizio }); await browser.close(); server.kill(); await rest("premi?id=eq.x-super", { method: "DELETE" }); }
fine();
