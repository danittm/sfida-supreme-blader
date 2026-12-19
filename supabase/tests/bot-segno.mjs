// Solo chi gestisce il gioco riconosce i bot (🤖 sull'immagine). SOLO copia locale.
// Uso: PW_DIR=… node supabase/tests/bot-segno.mjs   (foto in $FOTO, se indicata)
import { spawn } from "child_process";
import { createRequire } from "module";
import { ok, fine, sleep, post, rest, utente, apriSito } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR + "/")("playwright");
const URL_ = "http://127.0.0.1:8777/index.html", errori = [];
const srv = spawn("python3", ["-m", "http.server", "8777", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(900);
const browser = await chromium.launch();
let capo;
const segnati = (p) => p.evaluate(() => { const s = document.getElementById("segna-bot"); if (!s) return 0;
  return [...document.querySelectorAll("#duel-players .mini-avatar")].filter((e) => getComputedStyle(e, "::after").content.includes("🤖")).length; });
const apriLista = async (p) => { await p.click("#tab-sfide"); await sleep(1200);
  // la lista dei Custodi sta in Nuova sfida › Sfida un giocatore
  await p.evaluate(() => { const c = [...document.querySelectorAll("#duel-folds .mode-card")].find((x) => !x.hidden && x.querySelector("#ns-giocatore")); if (c && !c.classList.contains("open")) c.querySelector(".mode-head").click(); }); await sleep(500);
  await p.click("#duel-players-fold .fold-head"); await sleep(2500); };
try {
  capo = await utente("Regia"); const io = await utente("Gioca");
  await post("amministratori", { id: capo.id });
  ok("un giocatore legge la tabella bot vuota", (await rest("bot?select=profile_id", {}, io.tok)).data.length === 0);
  ok("chi gestisce il gioco la legge", (await rest("bot?select=profile_id", {}, capo.tok)).data.length === 12);
  const a = await apriSito(browser, URL_, capo, errori); await apriLista(a);
  ok("chi gestisce vede 🤖 sui 12 bot", (await segnati(a)) === 12, await segnati(a));
  if (process.env.FOTO) { await a.locator("#duel-players .prow", { hasText: "@leo_spin" }).scrollIntoViewIfNeeded(); await sleep(500); await a.screenshot({ path: process.env.FOTO + "/d-bot-regia.png" }); }
  const g = await apriSito(browser, URL_, io, errori); await apriLista(g);
  ok("un giocatore non vede nessun 🤖", (await segnati(g)) === 0 && !(await g.evaluate(() => !!document.getElementById("segna-bot"))));
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 3));
} finally {
  if (capo) await rest("amministratori?id=eq." + capo.id, { method: "DELETE" });
  await browser.close(); srv.kill();
}
fine();
