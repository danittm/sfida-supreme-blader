// Partita lampo nel sito, SOLO copia locale: «⚡ Gioca ora» in Home, attesa, accoppiamento con un'altra
// persona, tempo per la mossa, avversario automatico dopo 30 secondi. Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/lampo-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, patch, funzione, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8781/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const fa = (s) => new Date(Date.now() - s * 1000).toISOString();
const a = await utente("Ivo"), b = await utente("Ada"), c = await utente("Teo");
for (const u of [a, b, c]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const server = spawn("python3", ["-m", "http.server", "8781", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  // 1. Con un'altra persona
  const p = await apriSito(browser, SITO, a, errori);
  ok("Home: pulsante «⚡ Gioca ora»", await p.isVisible("#btn-lampo"));
  await p.locator("#btn-lampo").scrollIntoViewIfNeeded(); await foto(p, "l1-home");
  await p.click("#btn-lampo"); await p.waitForSelector("#screen-lampo.active", { timeout: 8000 }); await sleep(2500);
  const att = await p.textContent("#lampo-num"); ok("attesa con il conto alla rovescia", /^0:(2\d|30)$/.test(att), att);
  ok("in attesa niente «Riprova»", !(await p.isVisible("#btn-lampo-riprova")));
  ok("le mie combo nell'attesa", (await p.textContent("#lampo-combo")).length > 10);
  await foto(p, "l2-attesa");
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  const r = await funzione("gioca", { azione: "lampo_entra", deck: DECK }, b.tok);
  ok("Ada entra e trova Ivo", r.data?.stato === "pronto", r);
  await p.waitForSelector("#screen-online-duel.active", { timeout: 10000 }); await sleep(1500);
  const t = await p.textContent("#duel-lampo"); ok("partita in diretta: tempo per l'ordine", /Scegli l'ordine/.test(t) && /0:[0-3]\d/.test(t), t);
  ok("titolo: Partita lampo", /Partita lampo/.test(await p.textContent("#duel-over")));
  await foto(p, "l3-ordine");
  // Ada sceglie l'ordine, Ivo non fa nulla: a tempo scaduto il server lo sceglie per lui
  await funzione("gioca", { azione: "ordine", tipo: "duello", id: r.data.duello, gruppo: 0, perm: [0, 1, 2] }, b.tok);
  await patch("duels?id=eq." + r.data.duello, { scade_il: fa(3) });
  await p.waitForFunction(() => /Tocca a te: lancia|lancio/.test(document.getElementById("duel-lampo").textContent), null, { timeout: 15000 }).catch(() => {});
  const t2 = await p.textContent("#duel-lampo"); ok("tempo scaduto: il server sceglie l'ordine, ora si lancia", /lancia|lancio/.test(t2), t2);
  const d = (await rest("duels?id=eq." + r.data.duello)).data[0]; ok("una mossa saltata segnata", d.saltate_a === 1, d.saltate_a);
  await foto(p, "l4-lancio");
  ok("nessuna notifica nella partita lampo", (await rest("push_log_duels?duel_id=eq." + r.data.duello)).data?.length === 0);

  // 2. Nessuno libero: avversario automatico
  const q = await apriSito(browser, SITO, c, errori);
  await q.click("#btn-lampo"); await q.waitForSelector("#screen-lampo.active"); await sleep(2500);
  await patch("coda_lampo?profile_id=eq." + c.id, { entrata: fa(31) });
  await q.waitForSelector("#screen-online-duel.active", { timeout: 10000 }); await sleep(1500);
  const bot = (await rest("bot?attivo=eq.true")).data.map((x) => x.profile_id);
  const dq = (await rest("duels?lampo=eq.true&challenger_id=eq." + c.id)).data[0];
  ok("dopo 30 secondi un avversario automatico", dq && bot.includes(dq.opponent_id));
  await q.emulateMedia({ colorScheme: "dark" }); await sleep(1200); await foto(q, "l5-bot-scuro");
  // Annulla: si esce dalla coda
  await q.evaluate(() => document.getElementById("btn-duel-arena-back").click()); await sleep(500);
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
