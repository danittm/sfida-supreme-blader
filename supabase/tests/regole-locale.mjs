// Regola della settimana nel sito, SOLO copia locale: riquadro in Home, pillola nella partita online.
// Mette a mano la regola di questa settimana e la rimette com'era. Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/regole-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8784/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const lunedi = (await rest("rpc/settimana_inizio", { method: "POST", body: "{}" })).data;
const prima = (await rest("regole_calendario?settimana=eq." + encodeURIComponent(lunedi))).data;
const metti = (regola) => rest("regole_calendario", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ settimana: lunedi, regola }) });
const u = await utente("Rino"), v = await utente("Vale");
for (const x of [u, v]) await patch("profiles?id=eq." + x.id, { deck: DECK });
const server = spawn("python3", ["-m", "http.server", "8784", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  await metti("arena");
  const p = await apriSito(browser, SITO, u, errori); await sleep(1500);
  const box = await p.textContent("#regola-home").catch(() => "");
  ok("Home: «Arena stretta» con la spiegazione", /Arena stretta/.test(box) && /Fuori orbita/.test(box), box);
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.locator("#regola-home").scrollIntoViewIfNeeded(); await foto(p, "g1-home-arena");
  // una partita nata questa settimana mostra la sua regola
  const d = (await post("duels", { challenger_id: u.id, opponent_id: v.id, challenger_name: u.nome, opponent_name: v.nome, challenger_username: "u", opponent_username: "v", deck_a: DECK, deck_b: DECK, status: "in_corso", target: 4 })).data[0];
  ok("la partita nasce con la regola della settimana", d.regola === "arena");
  await p.goto(SITO + "?apri=duello&id=" + d.id); await sleep(2500);
  await p.waitForSelector("#screen-online-duel.active", { timeout: 8000 }).catch(() => {}); await sleep(1500);
  ok("in partita la pillola «Arena stretta»", /Arena stretta/.test(await p.textContent("#duel-regola").catch(() => "")));
  await p.evaluate(() => scrollTo(0, 0)); await foto(p, "g2-partita");
  // cambia la settimana: la partita resta Arena stretta, la Home mostra la nuova
  await metti("notte");
  await p.emulateMedia({ colorScheme: "dark" });
  await p.reload(); await sleep(2500);
  ok("Home: settimana nuova, «Notte lunga»", /Notte lunga/.test(await p.textContent("#regola-home")));
  await p.locator("#regola-home").scrollIntoViewIfNeeded(); await foto(p, "g3-home-notte-scuro");
  await metti("normale"); await p.reload(); await sleep(2500);
  ok("settimana normale: nessun riquadro", (await p.textContent("#regola-home")).trim() === "");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally {
  await rest("regole_calendario?settimana=eq." + encodeURIComponent(lunedi), { method: "DELETE" });
  if (prima && prima.length) await post("regole_calendario", prima[0]);
  server.kill(); await browser.close();
}
fine();
