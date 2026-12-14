// Avvisi cancellabili o bloccati, statistiche di uso senza nomi, classifica dei pezzi. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/attivita.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { randomUUID } from "crypto";
import { ok, fine, rest, post, patch, utente, sleep, apriSito, DECK, ANON } from "./aiuto.mjs";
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
  // --- Uso del gioco: solo somme per giorno, mai chi
  const A1 = randomUUID(), C1 = randomUUID(), segna = (sez, u = a, acc = A1, cod = C1) => rpc("uso_segna", { p_accesso: acc, p_codice: cod, p_sezioni: sez, p_sistema: "iPhone", p_icona: true }, u.tok), riga = async () => (await rest("uso_accessi?id=eq." + A1)).data[0];
  const somme = async () => { const o = { acc: 0 }; for (const z of (await rest("uso_gioco?select=*")).data) { o[z.voce] = (o[z.voce] || 0) + z.secondi; o.acc += z.accessi; } return o; }, piu = (x, y, k) => (y[k] || 0) - (x[k] || 0);
  let u0 = await somme(); await segna({ home: 10, combo: 20, inventata: 50 }); await segna({ home: 5 }, b); let u1 = await somme();
  ok("i secondi di giocatori diversi si sommano", piu(u0, u1, "home") === 15 && piu(u0, u1, "combo") === 20 && piu(u0, u1, "iPhone") === 35 && piu(u0, u1, "acc") === 1 && !("inventata" in u1), [u0, u1]);
  await segna({ home: 99999, sfide: 99999 }); let u2 = await somme(); ok("al massimo 10 minuti per invio", piu(u1, u2, "iPhone") === 600, u2);
  await segna({ home: "ciao", combo: -5 }); await segna([1]); ok("valori strani ignorati", JSON.stringify(await somme()) === JSON.stringify(u2));
  const x = await riga(); ok("un accesso solo, con i secondi per sezione", x.codice === C1 && x.secondi === 635 && x.sezioni.home === 615 && x.sezioni.combo === 20 && x.icona, x);
  await segna({ home: 5 }, a, A1, randomUUID()); ok("con un altro codice non si tocca quell'accesso", (await riga()).secondi === 635);
  ok("dell'accesso non si salva né chi né l'ora", Object.keys(x).sort().join() === "codice,fascia,giorno,icona,id,secondi,sezioni,sistema" && !JSON.stringify(x).includes(a.id)); ok("un giocatore non legge gli accessi", (await rest("uso_accessi", {}, a.tok)).status >= 400);
  ok("nella tabella non c'è nulla sul giocatore", Object.keys((await rest("uso_gioco?limit=1")).data[0]).sort().join() === "accessi,giorno,secondi,tipo,voce");
  ok("un giocatore non legge le statistiche", (await rest("uso_gioco", {}, a.tok)).status >= 400); ok("senza accesso non si scrive", (await rpc("uso_segna", { p_accesso: randomUUID(), p_codice: C1, p_sezioni: { home: 5 }, p_sistema: "Mac", p_icona: true }, ANON)).status >= 400);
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
  const t0 = await somme();
  // Tempo vero: un po' in Home, un po' in Combo, poi si esce
  await p.locator('[data-tab="combo"]').click(); await sleep(7000); await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await sleep(1500);
  const t1 = await somme(); ok("il gioco manda da solo tempo e sezioni", piu(t0, t1, "combo") >= 5, [t0, t1]);
  const l1 = await p.evaluate(() => localStorage.getItem("ssb_uso")), m1 = JSON.parse(l1); ok("il codice sul telefono non è l'account", m1.c.length === 36 && m1.c !== a.id && (await rest("uso_accessi?id=eq." + m1.a)).data[0].codice === m1.c, l1);
  await p.evaluate(() => { const u = JSON.parse(localStorage.getItem("ssb_uso")); u.s = "settimana scorsa"; localStorage.setItem("ssb_uso", JSON.stringify(u)); delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); }); await sleep(8000); await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await sleep(1200);
  const m2 = JSON.parse(await p.evaluate(() => localStorage.getItem("ssb_uso"))); ok("dalla settimana dopo codice e accesso sono nuovi", m2.c !== m1.c && m2.a !== m1.a, [m1, m2]); await rest(`uso_accessi?codice=in.(${C1},${m1.c},${m2.c})`, { method: "DELETE" });
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 600)); } finally { await browser.close(); server.kill(); for (const q of fatti) await rest("bacheca?id=eq." + q.id, { method: "DELETE" }); await rest(`duels?challenger_id=eq.${a.id}`, { method: "DELETE" }); }
fine();
