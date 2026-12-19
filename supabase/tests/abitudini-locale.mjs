// Abitudini dell'avversario nel sito, SOLO copia locale: scheda sopra l'ordine del duello, aperta la prima volta e poi
// chiusa; con meno di 5 partite solo la frase. Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/abitudini-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, post, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8786/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const [u, leo, ada, z] = [await utente("Tea"), await utente("Leo"), await utente("Ada"), await utente("Zed")];
for (const x of [u, leo, ada]) await patch("profiles?id=eq." + x.id, { deck: DECK });
const SQ = { lama: "squalo", ratchet: "5-70", punta: "rush" }, MA = { lama: "mago", ratchet: "3-60", punta: "ball" };
const L = (acc, perf) => ({ pos: 80, accuracy: acc, perfect: perf, incl: "dx", dir: "dritto" });
const duello = (a, b, extra) => ({ challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome,
  challenger_username: a.nome.toLowerCase(), opponent_username: b.nome.toLowerCase(), target: 4, ...extra });
for (let i = 0; i < 6; i++) await post("duels", duello(leo, z, { status: "finito", winner: leo.id,
  battles: [1, 2].map((n) => ({ n, bey_a: SQ, bey_b: MA, launch_a: L(n === 1 ? 92 : 70, n === 1), launch_b: L(20, false), winner: leo.id, finish: { type: "spin", pts: 1 } })) }));
const d1 = (await post("duels", duello(u, leo, { status: "in_corso", deck_a: DECK, deck_b: DECK }))).data[0];
const d2 = (await post("duels", duello(u, ada, { status: "in_corso", deck_a: DECK, deck_b: DECK }))).data[0];
const server = spawn("python3", ["-m", "http.server", "8786", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
const apri = async (p, id) => { await p.goto(SITO + "?apri=duello&id=" + id); await p.waitForSelector("#abit-box", { timeout: 10000 }).catch(() => {}); await sleep(500); };
try {
  const p = await apriSito(browser, SITO, u, errori);
  await apri(p, d1.id);
  const box = await p.textContent("#abit-box").catch(() => "");
  ok("scheda «Abitudini di Leo» sopra l'ordine", /Abitudini di Leo/.test(box) && /ultime 6 partite/.test(box), box);
  ok("aperta la prima volta", await p.evaluate(() => document.getElementById("abit-box").open));
  ok("apre con Attacco 6 su 6", /Apre con\s*Attacco 6 volte su 6/.test(box), box);
  ok("lancio medio e perfetti", /81% · 6 perfetti su 12/.test(box), box);
  ok("tattica e finale", /inclinato a destra, dritto/.test(box) && /Vince più spesso con/.test(box), box);
  ok("sopra l'ordine", await p.evaluate(() => { const b = document.getElementById("abit-box"); return !!b && b.compareDocumentPosition(document.querySelector("#duel-main .field-label")) & 4; }));
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.locator("#abit-box").scrollIntoViewIfNeeded(); await foto(p, "h1-abitudini");
  await p.click("#abit-box summary"); await sleep(300);
  await apri(p, d1.id);
  ok("chiusa le volte dopo", await p.evaluate(() => !document.getElementById("abit-box").open));
  await apri(p, d2.id);
  ok("meno di 5 partite: solo la frase", /meno di 5 partite/.test(await p.textContent("#abit-box").catch(() => "")));
  await p.emulateMedia({ colorScheme: "dark" }); await apri(p, d1.id);
  await p.click("#abit-box summary"); await sleep(300);
  await p.locator("#abit-box").scrollIntoViewIfNeeded(); await foto(p, "h2-abitudini-scuro");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
