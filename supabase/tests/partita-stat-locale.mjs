// Fine partita ridisegnata (richiesta di Daniele del 19/12), SOLO copia locale: riquadro compatto, rivincita, stelle e XP,
// tutte le statistiche in un pulsante «Statistiche della partita» chiuso, schede delle battle leggibili. Foto a 375 px.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/partita-stat-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, post, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8789/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const [a, b] = [await utente("Dani"), await utente("Sofi")];
for (const u of [a, b]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const c = DECK.combos, F = (type, pts) => ({ type, pts });
const battles = [
  { n: 1, winner: b.id, finish: F("spin", 1), bey_a: c[0], bey_b: c[1], score_a: 0, score_b: 1 },
  { n: 2, winner: a.id, finish: F("over", 2), bey_a: c[1], bey_b: c[2], score_a: 2, score_b: 1 },
  { n: 3, winner: b.id, finish: F("spin", 1), bey_a: c[2], bey_b: c[0], score_a: 2, score_b: 2 },
  { n: 4, winner: a.id, finish: F("over", 2), bey_a: c[0], bey_b: c[2], score_a: 4, score_b: 2 },
];
const d = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b",
  deck_a: DECK, deck_b: DECK, status: "finito", winner: a.id, score_a: 4, score_b: 2, target: 4, battles })).data[0];
const server = spawn("python3", ["-m", "http.server", "8789", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  const p = await apriSito(browser, SITO, a, errori);
  await p.goto(SITO + "?apri=duello&id=" + d.id);
  await p.waitForSelector("#screen-online-duel.active", { timeout: 15000 }).catch(() => {}); await sleep(2500);
  const ban = await p.textContent("#duel-main");
  ok("riquadro compatto: vinto, punteggio e rivincita", /Duello finito · 4 – 2/.test(ban) && /Hai vinto tu!/.test(ban) && await p.isVisible("#btn-duel-rematch"), ban.slice(0, 160));
  ok("statistiche in un pulsante, chiuso", (await p.locator("details.partita-stat[data-stat]").count()) === 1 && (await p.getAttribute("details.partita-stat[data-stat]", "open")) === null && !(await p.isVisible(".bt-row")));
  ok("niente pannello dei grafici fuori dal pulsante", (await p.locator("#duel-stats .stats-panel").count()) === 0);
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await foto(p, "s1-fine");
  if (await p.isVisible("#cu-stelle-si")) { await p.click("#cu-stelle-si"); if (await p.isVisible("#cu-stelle-si")) await p.click("#cu-stelle-si"); } // le stelle a tutto schermo: un tocco salta, uno chiude
  await p.click("details.partita-stat[data-stat] summary"); await sleep(500);
  ok("aperto: 4 schede delle battle e i grafici", (await p.locator(".bt-row").count()) === 4 && (await p.locator("details.partita-stat[data-stat] .stats-panel").count()) === 1);
  ok("scheda leggibile: esito su una riga, combo sotto", await p.evaluate(() => { const r = document.querySelector(".bt-row"), t = r.querySelector(".bt-top span"); return t.getBoundingClientRect().height < 40 && /Vinta da/.test(t.textContent) && r.querySelectorAll(".bt-c").length === 2; }));
  ok("colori: vinte verdi, perse rosse", (await p.locator(".bt-row.vinta").count()) === 2 && (await p.locator(".bt-row.persa").count()) === 2);
  await p.locator("details.partita-stat[data-stat]").scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -40)); await foto(p, "s2-battle");
  await p.evaluate(() => document.getElementById("btn-duel-arena-refresh").click()); await sleep(2000);
  ok("resta aperto dopo un aggiornamento", await p.evaluate(() => document.querySelector("details.partita-stat[data-stat]").open));
  await p.emulateMedia({ colorScheme: "dark" }); await sleep(300); await foto(p, "s3-scuro");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
