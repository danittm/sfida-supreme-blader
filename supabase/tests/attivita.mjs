// Avvisi cancellabili o bloccati, attività dei giocatori, classifica dei pezzi. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/attivita.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { randomUUID } from "crypto";
import { ok, fine, rest, post, patch, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8771/", rpc = (n, b, tok) => rest("rpc/" + n, { method: "POST", body: JSON.stringify(b) }, tok), tra = (g) => new Date(Date.now() + g * 864e5).toISOString();
const [a, b] = [await utente("Lia"), await utente("Ugo")]; for (const u of [a, b]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const avviso = async (titolo, x = {}) => (await post("bacheca", { titolo, testo: "Prova", per: [a.id], a_chi: "Prova", ...x })).data[0];
const server = spawn("python3", ["-m", "http.server", "8771", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = []; const fatti = [];
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); }, largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  // --- Avvisi
  const scade = tra(14), libero = await avviso("Libero"), fisso = await avviso("Fisso", { scade_il: scade, bloccato_fino: scade }), tempo = await avviso("Tre giorni", { bloccato_fino: tra(3) }), passato = await avviso("Sbloccato", { bloccato_fino: tra(-1) }), altro = await avviso("Altro", { per: [b.id] }); fatti.push(libero, fisso, tempo, passato, altro);
  let r = await rpc("avvisi_cancella", { p_ids: [passato.id, fisso.id, tempo.id, altro.id] }, a.tok); ok("si cancella solo quello libero", r.data?.length === 1 && r.data[0] === passato.id, r);
  ok("il blocco non si aggira dal browser", (await post("bacheca_letti", { avviso_id: fisso.id, profile_id: a.id, nascosto_il: tra(0) }, a.tok)).status >= 400);
  ok("segnare come letto funziona ancora", (await post("bacheca_letti", { avviso_id: fisso.id, profile_id: a.id }, a.tok)).status < 300);
  // --- Attività
  const id = randomUUID(), segna = (sez, i = id, u = a, s = "iPhone") => rpc("attivita_segna", { p_id: i, p_sezioni: sez, p_sistema: s, p_icona: true }, u.tok), riga = async () => (await rest("attivita?id=eq." + id)).data[0];
  await segna({ home: 10, combo: 20, inventata: 50 }); let x = await riga(); ok("secondi per sezione, quelle inventate no", x?.secondi === 30 && x.sezioni.combo === 20 && !x.sezioni.inventata && x.sistema === "iPhone", x);
  await segna({ home: 3000 }); x = await riga(); ok("non si dichiara più tempo di quello passato", x.secondi <= 70, x.secondi);
  await segna({ home: 5 }, id, b); ok("non si scrive nell'attività di un altro", (await riga()).secondi === x.secondi);
  ok("un giocatore non legge l'attività", (await rest("attivita", {}, a.tok)).status >= 400); ok("né il riassunto della Regia", (await rpc("regia_attivita", {}, a.tok)).status >= 400);
  await segna({ home: "ciao", combo: -5 }); ok("valori strani ignorati", (await riga()).secondi === x.secondi);
  await post("attivita", { id: randomUUID(), profile_id: a.id, inizio: tra(-2), fine: tra(-2), secondi: 600, sezioni: { online: 600 }, sistema: "Android" });
  r = (await rpc("regia_attivita", {})).data.find((z) => z.id === a.id); ok("riassunto: somma, accessi, giorni, dispositivi", +r.sec7 === 600 + x.secondi && +r.accessi7 === 2 && +r.giorni7 === 2 && r.ultimi.length === 2 && r.sistemi.join() === "iPhone,Android" && +r.sezioni7.online === 600, r);
  // --- Classifica dei pezzi: un pezzo inventato per la prova non serve, si guarda la differenza
  const conta = (l, f) => (l || []).find(f)?.vinte ?? 0, prima = (await rpc("classifica_pezzi", {}, a.tok)).data;
  const c = DECK.combos[0], z = DECK.combos[1], bat = (w, quando) => ({ bey_a: { ...c, lama: "x-supernova-natale" }, bey_b: z, winner: w, quando });
  const duello = (battles, extra = {}) => post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "finito", winner: a.id, score_a: 4, score_b: 0, target: 4, battles, ...extra });
  await duello([...Array(400)].map(() => bat(a.id, tra(0))).concat([bat(null, tra(0)), bat(b.id, tra(-9))])); await duello([...Array(50)].map(() => bat(a.id, tra(0))), { status: "in_corso", winner: null });
  r = (await rpc("classifica_pezzi", {}, b.tok)).data; const f = (q) => q.lama === c.lama && q.ratchet === c.ratchet && q.punta === c.punta;
  ok("combo: la skin conta come la sua Lama, fuori pareggi, vecchie e partite in corso", conta(r.combo, f) - conta(prima.combo, f) === 400 || (!prima.combo?.some(f) && conta(r.combo, f) >= 400 && conta(r.combo, f) < 450), r.combo);
  ok("podio: al massimo 3, in ordine", ["lame", "ratchet", "punte", "combo"].every((k) => r[k].length <= 3 && r[k].every((q, i) => !i || r[k][i - 1].vinte >= q.vinte))); ok("battle contate: senza pareggi", r.battle - prima.battle === 400, r.battle - prima.battle);
  // --- Schermate
  const p = await apriSito(browser, BASE + "index.html", a, errori); await p.click("#avvisi-btn"); await sleep(600); await foto(p, "a-avvisi"); let t = await p.textContent("#avvisi-list");
  ok("avviso cancellato sparito, gli altri restano", !/Sbloccato/.test(t) && /Libero/.test(t) && /Fisso.*resta qui fino a/s.test(t) && /Tre giorni.*si può cancellare da/s.test(t), t);
  await p.locator(`[data-via="${libero.id}"]`).click(); await sleep(800); t = await p.textContent("#avvisi-list"); ok("«Cancella» lo toglie", !/Libero/.test(t) && /Fisso/.test(t)); ok("avvisi dentro lo schermo", await largo(p)); await p.click("#avvisi-x"); await p.reload(); await sleep(2500); await p.click("#avvisi-btn"); await sleep(400); ok("e non torna riaprendo", !/Libero/.test(await p.textContent("#avvisi-list"))); await p.click("#avvisi-x");
  await p.evaluate(() => document.getElementById("rank-fold-head").click()); await p.click('[data-rank="pezzi"]'); await p.waitForSelector(".rp-riga"); await sleep(600); await p.evaluate(() => document.getElementById("rank-fold").scrollIntoView()); await foto(p, "a-pezzi"); ok("classifica dei pezzi nel gioco", await p.locator(".rank-sub:visible").count() === 4 && await largo(p)); await p.click('[data-rank="giocatori"]'); await sleep(500); ok("si torna ai giocatori", await p.isVisible("#rankings-box") && !await p.isVisible("#rank-pezzi"));
  // Tempo vero: un po' in Home, un po' in Combo, poi si esce
  await p.locator('[data-tab="combo"]').click(); await sleep(7000); await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await sleep(1500);
  const mie = (await rest(`attivita?profile_id=eq.${a.id}&order=fine.desc`)).data, att = mie[0]; ok("il gioco registra tempo e sezioni da solo", att.id !== id && att.sezioni.combo >= 5 && att.sezioni.home >= 3 && att.sistema !== "iPhone", att);
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 600)); } finally { await browser.close(); server.kill(); for (const q of fatti) await rest("bacheca?id=eq." + q.id, { method: "DELETE" }); await rest(`duels?challenger_id=eq.${a.id}`, { method: "DELETE" }); await rest(`attivita?profile_id=in.(${a.id},${b.id})`, { method: "DELETE" }); }
fine();
