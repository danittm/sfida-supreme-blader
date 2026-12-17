// Distintivo «Pioniere»: alone dorato sull’immagine di chi ha il regalo della beta, riga nel proprio Profilo.
// Solo copia locale. Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/pionieri.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, utente, sleep, apriSito } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8770/";
const [pio, altro] = [await utente("Pio"), await utente("Nuovo")];
await post("premi_presi", { profile_id: pio.id, premio_id: "x-cometa-pioniere" });
const lista = (u) => rest("rpc/pionieri", { method: "POST", body: "{}" }, u.tok);
let r = await lista(altro); ok("un altro giocatore sa chi è pioniere", r.status === 200 && r.data.includes(pio.id) && !r.data.includes(altro.id), r);
// Pioniere da subito: partita online finita prima della data di inizio (non a tavolino, non bot)
const [gio, ava, tav, robo] = [await utente("Gio"), await utente("Ava"), await utente("Tav"), await utente("Robo")];
const inizioPrima = (await rest("stagione?id=eq.1")).data[0].da;
await patch("stagione?id=eq.1", { da: "2099-01-01T00:00:00Z" });
const finita = (x, y, extra = {}) => post("duels", { challenger_id: x.id, opponent_id: y.id, challenger_name: x.nome, opponent_name: y.nome, challenger_username: "x", opponent_username: "y", status: "finito", winner: x.id, score_a: 4, score_b: 0, target: 4, ...extra });
await post("bot", { profile_id: robo.id, lega: "attacco" });
await finita(gio, robo); await finita(tav, ava, { a_tavolino: true });
await post("duels", { challenger_id: ava.id, opponent_id: tav.id, challenger_name: "a", opponent_name: "t", challenger_username: "x", opponent_username: "y", target: 4 }); // non finita
r = await lista(altro);
ok("chi ha finito una partita online prima dell'inizio è pioniere (anche contro un bot)", r.data.includes(gio.id), r);
ok("il bot non è pioniere", !r.data.includes(robo.id));
ok("a tavolino o non finita non conta", !r.data.includes(tav.id) && !r.data.includes(ava.id));
await patch("stagione?id=eq.1", { da: new Date(Date.now() - 864e5 * 400).toISOString() });
ok("una partita giocata dopo l'inizio non fa pioniere", !(await lista(altro)).data.includes(gio.id));
await patch("stagione?id=eq.1", { da: inizioPrima });
await rest("bot?profile_id=eq." + robo.id, { method: "DELETE" });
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
