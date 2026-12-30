// Negozio del cielo nel sito, SOLO copia locale: saldo, skin con prezzo, conferma, «È tua», stelle che calano solo nel saldo.
// Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/negozio-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8787/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const inizioPrima = (await rest("stagione?id=eq.1")).data[0].da;
const [u, w] = [await utente("Shop"), await utente("Shw")]; await patch("profiles?id=eq." + u.id, { deck: DECK });
// Stelle vere: 4 giorni con 3 vittorie al giorno (6 stelle al giorno più Fiamma e missioni) = tra 25 e 49
const giorno = (n, h) => new Date(Date.now() - n * 864e5 + h * 6e4).toISOString();
for (const n of [4, 3, 2, 1]) for (const h of [0, 1, 2]) await post("duels", { challenger_id: u.id, opponent_id: w.id, challenger_name: u.nome, opponent_name: w.nome,
  challenger_username: "u", opponent_username: "w", deck_a: DECK, deck_b: DECK, status: "finito", winner: u.id, score_a: 4, score_b: 0, target: 4, created_at: giorno(n, h) });
const server = spawn("python3", ["-m", "http.server", "8787", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  await patch("stagione?id=eq.1", { da: new Date(Date.now() - 6 * 864e5).toISOString() });
  const p = await apriSito(browser, SITO, u, errori); await sleep(1500);
  p.on("dialog", (d) => d.accept());
  await p.click("#acct-xp [data-premi]"); await p.click('[data-cielo="negozio"]'); await p.waitForSelector("#negozio .negozio-riga", { timeout: 10000 }).catch(() => {}); await sleep(1500);
  let box = await p.textContent("#negozio");
  const S = (await rest("cielo?profile_id=eq." + u.id)).data[0]?.stelle;
  ok("stelle vere tra 25 e 49", S >= 25 && S < 50, S);
  ok("negozio: saldo uguale alle stelle del server", box.includes("Hai ⭐ " + S + " da spendere"), box.slice(0, 200));
  ok("3 skin con il prezzo", (await p.locator("#negozio .negozio-riga").count()) === 3 && /Supernova Ghiaccio/.test(box) && /Titano Ametista/.test(box) && /Cometa Rubino/.test(box));
  ok("si compra solo quello che basta", !(await p.isDisabled('[data-compra="x-supernova-ghiaccio"]')) && await p.isDisabled('[data-compra="x-cometa-rubino"]') &&
    (await p.isDisabled('[data-compra="x-titano-ametista"]')) === (S < 35));
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.locator("#negozio-tit").scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -60)); await foto(p, "n1-negozio");
  await p.click('[data-compra="x-supernova-ghiaccio"]'); await sleep(1500);
  box = await p.textContent("#negozio");
  ok("comprata: «È tua» e il saldo cala di 25", /È tua/.test(box) && box.includes("Hai ⭐ " + (S - 25) + " da spendere") && /è tua: la scegli nelle combo/.test(box), box.slice(0, 300));
  ok("nel server: la skin è sua, la mappa non cala", (await rest("premi_presi?profile_id=eq." + u.id + "&premio_id=eq.x-supernova-ghiaccio")).data.length === 1 && (await rest("cielo?profile_id=eq." + u.id)).data[0].stelle === S);
  await p.locator("#negozio-tit").scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -60)); await foto(p, "n2-comprata");
  await p.emulateMedia({ colorScheme: "dark" }); await sleep(400);
  await foto(p, "n3-scuro");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { await patch("stagione?id=eq.1", { da: inizioPrima }); server.kill(); await browser.close(); }
fine();
