// Distintivo «Pioniere»: alone dorato sull’immagine di chi ha il regalo della beta, riga nel proprio Profilo.
// Solo copia locale. Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/pionieri.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, utente, sleep, apriSito } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8770/";
const [pio, altro] = [await utente("Pio"), await utente("Nuovo")];
await post("premi_presi", { profile_id: pio.id, premio_id: "x-cometa-pioniere" });
const lista = (u) => rest("rpc/pionieri", { method: "POST", body: "{}" }, u.tok);
let r = await lista(altro); ok("un altro giocatore sa chi è pioniere", r.status === 200 && r.data.includes(pio.id) && !r.data.includes(altro.id), r);
ok("i premi presi restano privati", (await rest("premi_presi?profile_id=eq." + pio.id, {}, altro.tok)).data.length === 0);
const server = spawn("python3", ["-m", "http.server", "8770", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
const segno = (p, id) => p.evaluate((id) => (document.getElementById("segna-pionieri")?.textContent || "").includes(id), id);
const riga = (p) => p.evaluate(() => { return ["profile-pioniere", "acct-pioniere"].every((k) => { const e = document.getElementById(k); return !!e && !e.hidden; }); });
try {
  await sleep(800);
  let p = await apriSito(browser, BASE, altro, errori); await sleep(2500);
  ok("chi non è pioniere vede l’alone dorato sul pioniere", await segno(p, pio.id));
  ok("chi non è pioniere non ha la riga in Home e Profilo", await p.evaluate(() => ["profile-pioniere", "acct-pioniere"].every((k) => document.getElementById(k).hidden)));
  await p.context().close();
  p = await apriSito(browser, BASE, pio, errori); await sleep(2500);
  ok("il pioniere ha la riga in Home e nel Profilo", await riga(p));
  if (FOTO) await p.screenshot({ path: FOTO + "/pioniere-home.png" });
  if (FOTO) { // come appare l’alone su un'immagine di giocatore
    await p.context().close(); p = await apriSito(browser, BASE, altro, errori);
    await p.evaluate((id) => { const d = document.createElement("div"); d.id = "prova-chip"; d.style = "position:fixed;top:120px;left:20px;padding:20px;z-index:9999;background:#fff;padding:16px;font-size:17px;display:flex;gap:10px;align-items:center";
      d.innerHTML = '<span class="mini-avatar" data-pid="' + id + '"><span class="mini-initial">P</span></span><b>Pio</b>'; document.body.appendChild(d); }, pio.id);
    await (await p.$("#prova-chip")).screenshot({ path: FOTO + "/pioniere-chip.png" });
  }
  ok("nessun errore nella pagina (tranne il tempo reale spento nella prova)", errori.filter((e) => !/realtime/.test(e)).length === 0, errori);
} finally { await browser.close(); server.kill(); }
fine();
