// Salvataggio delle combo dalla sezione Combo: riaprendola si vedono quelle
// nuove, e cambiare Lega dopo non riporta sul server quelle vecchie.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/salva-combo.mjs
import { createRequire } from "module";
import { spawn } from "child_process";
import { apriSito, utente, patch, rest, sleep, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR + "/")("playwright");
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { if (c) { pass++; console.log("PASS " + n); } else { fail++; console.log("FAIL " + n + (x ? " — " + x : "")); } };
const PORTA = 8791, server = spawn("python3", ["-m", "http.server", String(PORTA), "--bind", "127.0.0.1"], { stdio: "ignore" });
await sleep(900);
const b = await chromium.launch();
try {
  const u = await utente("Salva" + Math.random().toString(36).slice(2, 7));
  await patch("profiles?id=eq." + u.id, { deck: DECK });
  const p = await apriSito(b, `http://127.0.0.1:${PORTA}/index.html`, u, []);
  await sleep(1200);
  const firma = (d) => d.map((c) => [c.lama, c.ratchet, c.punta].join("/")).join(" ");
  const server_ = async () => firma((await rest("profiles?select=deck&id=eq." + u.id)).data[0].deck.combos);
  const apri = async () => { await p.evaluate(() => document.querySelector('[data-tab="combo"]').click()); await sleep(700); };
  const testo = () => p.evaluate(() => document.getElementById("deck-beys").innerText);
  const cambia = async () => { const prima = await testo(); do { await p.evaluate(() => document.getElementById("btn-deck-random").click()); await sleep(150); } while (await testo() === prima); return testo(); };
  const salva = async () => { await p.evaluate(() => document.getElementById("btn-deck-save").click()); await sleep(1200); };

  const iniziale = await server_();
  await apri(); const nuove = await cambia(); await salva();
  const salvate = await server_();
  ok("le combo nuove arrivano sul server", salvate !== iniziale);
  await apri();
  ok("riaprendo Combo si vedono quelle nuove", await testo() === nuove, (await testo()).replace(/\n+/g, " | ").slice(0, 160));
  await p.evaluate(() => document.getElementById("btn-deck-cancel").click()); await sleep(300);
  await p.evaluate(() => document.querySelector('[data-plega="difesa"]') || document.getElementById("acct-displayname").click()); await sleep(600);
  await p.evaluate(() => { document.querySelector('[data-plega="difesa"]').click(); const si = document.getElementById("cu-lega-si"); if (si) si.click(); }); await sleep(1200);
  ok("cambiare Lega non riporta le combo vecchie", await server_() === salvate, await server_());

  // Il server rifiuta: il giocatore deve saperlo
  await p.evaluate(() => document.querySelector('[data-tab="home"]')?.click()); await sleep(300);
  await p.route(/rest\/v1\/profiles/, (r) => r.request().method() === "PATCH" ? r.fulfill({ status: 500, contentType: "application/json", body: '{"message":"prova"}' }) : r.continue());
  await apri(); await cambia(); await salva();
  ok("se il salvataggio non riesce lo dice", await p.evaluate(() => /non.*salv/i.test(document.getElementById("acct-deck-msg")?.innerText || "")));
  await p.unroute(/rest\/v1\/profiles/);
  await apri(); await salva();
  ok("riprovando si salva e l'avviso sparisce", await server_() !== salvate && await p.evaluate(() => !document.getElementById("acct-deck-msg")?.innerText));
} finally { await b.close(); server.kill(); }
console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
