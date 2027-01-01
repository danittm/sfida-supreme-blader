// Veto nel sito, SOLO copia locale: finale a 7, scelta del veto, attesa, veti scoperti, ordine con 2 combo.
// Foto a 375 px se si passa una cartella.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/veto-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { patch, ok, fine, rest, post, funzione, utente, sleep, apriSito, run } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8785/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const D1 = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
const D2 = { combos: [{ lama: "dran", ratchet: "9-80", punta: "flat" }, { lama: "unicorno", ratchet: "3-60", punta: "point" }, { lama: "hells", ratchet: "4-60", punta: "orb" }], lega: null };
const [a, b] = [await utente("Leo"), await utente("Ugo")];
const t = (await post("tournaments", { code: "W" + run.slice(-5), name: "Coppa " + run.slice(-4), organizer: a.id, status: "finale", current_round: 3 })).data[0];
await post("tournament_players", [{ tournament_id: t.id, profile_id: a.id, display_name: a.nome, deck: D1 }, { tournament_id: t.id, profile_id: b.id, display_name: b.nome, deck: D2 }]);
const m = (await post("matches", { tournament_id: t.id, player_a: a.id, player_b: b.id, deck_a: D1, deck_b: D2, status: "da_giocare", target: 7, phase: "finale", round: 3 })).data[0];
const server = spawn("python3", ["-m", "http.server", "8785", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  const p = await apriSito(browser, SITO, a, errori);
  await p.goto(SITO + "?apri=partita&t=" + t.id + "&id=" + m.id); await sleep(3500);
  ok("finale a 7: si sceglie il veto", (await p.locator("#veto-scelte .veto-combo").count()) === 3);
  ok("conferma spenta finché non scegli", await p.isDisabled("#btn-veto"));
  await p.click('#veto-scelte [data-veto="1"]'); await sleep(200);
  ok("scelta: «Vietata»", /Vietata/.test(await p.textContent('#veto-scelte [data-veto="1"]')));
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.locator("#btn-veto").scrollIntoViewIfNeeded(); await foto(p, "v1-veto");
  await p.click("#btn-veto"); await sleep(1500);
  ok("veto salvato: si aspetta l'altro", /Aspettiamo/.test(await p.textContent("#onl-match-main")));
  ok("salvato nel segreto del server", (await rest("segreti_partita?partita_id=eq." + m.id + "&lato=eq.a")).data[0]?.veto === 1);
  await funzione("gioca", { azione: "veto", tipo: "partita", id: m.id, combo: 0 }, b.tok);
  await p.goto(SITO + "?apri=partita&t=" + t.id + "&id=" + m.id); await sleep(3500);
  const main = await p.textContent("#onl-match-main");
  ok("veti scoperti con i nomi", /Veti scoperti/.test(main) && /Hai vietato/.test(main), main.slice(0, 200));
  ok("ordine con 2 combo", (await p.locator("#onl-match-main .order-pick, #onl-match-main [data-idx]").count()) === 2 || /Tocca le tue 2 combo/.test(main), main.slice(0, 300));
  await p.emulateMedia({ colorScheme: "dark" }); await sleep(500);
  await p.evaluate(() => scrollTo(0, 0)); await foto(p, "v2-scoperti-scuro");
  // Fine partita vista da chi è il secondo giocatore: il proprio punteggio sta davanti
  await patch("matches?id=eq." + m.id, { status: "finito", winner: b.id, score_a: 2, score_b: 7 });
  const q = await apriSito(browser, SITO, b, errori);
  await q.goto(SITO + "?apri=partita&t=" + t.id + "&id=" + m.id); await sleep(3500);
  const esito = await q.textContent("#onl-match-main .fine-eroe .ko");
  ok("chi vince da secondo giocatore legge 7 – 2, non 2 – 7", /7 – 2/.test(esito), esito);
  await p.goto(SITO + "?apri=partita&t=" + t.id + "&id=" + m.id); await sleep(3500);
  ok("chi perde da primo giocatore legge 2 – 7", /2 – 7/.test(await p.textContent("#onl-match-main .fine-eroe .ko")));
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
