// Home compatta (richiesta di Daniele del 19/12), SOLO copia locale: «Gioca ora» in evidenza subito sotto il profilo,
// sotto «oppure sfida un amico» che apre Sfide › Nuova sfida, regola della settimana in una riga dopo. Foto a 375 px.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/home-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8788/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const u = await utente("Home"); await patch("profiles?id=eq." + u.id, { deck: DECK });
const server = spawn("python3", ["-m", "http.server", "8788", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  const p = await apriSito(browser, SITO, u, errori); await sleep(2500);
  const y = (s) => p.evaluate((s) => { const e = document.querySelector(s); return e && e.offsetParent ? e.getBoundingClientRect().top : -1; }, s);
  const [yl, ya, yr, yp] = [await y("#btn-lampo"), await y("#btn-home-amico"), await y("#regola-home"), await y("#acct-head")];
  ok("ordine: profilo, Gioca ora, sfida un amico, regola", yp >= 0 && yp < yl && yl < ya && ya <= yr, [yp, yl, ya, yr]);
  ok("Gioca ora si vede senza scorrere", yl > 0 && yl + 60 < 812 - 70, yl);
  ok("niente frase «Tocca per il profilo»", !/Tocca per il profilo/.test(await p.textContent("#account-logged")));
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await foto(p, "h1-home");
  await p.emulateMedia({ colorScheme: "dark" }); await sleep(300); await foto(p, "h2-scuro"); await p.emulateMedia({ colorScheme: "light" });
  await p.click("#btn-home-amico"); await p.waitForSelector("#screen-online-duels.active", { timeout: 8000 }).catch(() => {}); await sleep(1200);
  ok("«sfida un amico» apre Sfide con Nuova sfida aperta", await p.evaluate(() => document.getElementById("screen-online-duels").classList.contains("active") && document.getElementById("duel-fold-new").classList.contains("open")));
  await foto(p, "h3-sfide");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
