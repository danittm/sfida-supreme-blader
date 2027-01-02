// Rivincita contro un avversario automatico, SOLO copia locale (segnalazione di Daniele del 22/12: «non parte»).
// Partita finita con un bot (sfida diretta e partita lampo) → tocco su «Rivincita» → si entra subito in una
// partita nuova, già accettata, contro lo stesso bot (lampo resta lampo). Contro una persona resta la sfida da accettare.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/rivincita-bot-locale.mjs
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, patch, post, utente, sleep, apriSito, funzione, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const SITO = "http://127.0.0.1:8783/index.html";
const a = await utente("Riv"), u = await utente("Umi");
// Come l'account di Daniele del 22/12: una combo con la skin «Prima Scintilla» vinta nella prima partita
const DECK_P = { lega: "difesa", combos: [{ lama: "x-prima-scintilla", punta: "flat", ratchet: "3-60" }, { lama: "unicorno", punta: "needle", ratchet: "4-60" }, { lama: "mago", punta: "ball", ratchet: "5-70" }] };
await post("premi_presi", { profile_id: a.id, premio_id: "x-prima-scintilla" });
await patch("profiles?id=eq." + a.id, { deck: DECK_P });
await patch("profiles?id=eq." + u.id, { deck: DECK });
const bot = (await rest("bot?attivo=eq.true&select=profile_id")).data.map((x) => x.profile_id);
const server = spawn("python3", ["-m", "http.server", "8783", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
async function finita(B, lampo) {
  const bp = (await rest("profiles?id=eq." + B + "&select=display_name,username")).data[0];
  const r = await post("duels", { challenger_id: a.id, opponent_id: B, challenger_name: a.nome, opponent_name: bp.display_name,
    challenger_username: "x", opponent_username: bp.username, deck_a: DECK_P, deck_b: DECK, target: 4, status: "pending" });
  const id = r.data[0].id;
  await patch("duels?id=eq." + id, { status: "finito", score_a: 4, score_b: 1, winner: a.id, lampo });
  return id;
}
async function rivincitaDa(id) {
  const p = await apriSito(browser, SITO, a, errori);
  await p.goto(SITO + "?apri=duello&id=" + id); await sleep(3000);
  await p.waitForSelector("#btn-duel-rematch", { timeout: 15000 }).catch(() => {});
  // Le stelle a tutto schermo: un tocco salta alla fine, il successivo chiude
  await p.waitForSelector(".cu-stelle", { timeout: 4000 }).catch(() => {});
  for (let i = 0; i < 2 && await p.isVisible("#cu-stelle-si"); i++) { await p.click("#cu-stelle-si"); await sleep(200); }
  return p;
}
try {
  for (const [B, lampo] of [[bot[0], false], [bot[1], true]]) {
    const nome = lampo ? "lampo" : "sfida diretta";
    const id = await finita(B, lampo);
    const p = await rivincitaDa(id);
    ok(nome + ": pulsante Rivincita", await p.isVisible("#btn-duel-rematch"));
    ok(nome + ": niente «dovrà accettarla»", !/dovrà accettarla/.test(await p.textContent("#duel-main")));
    await p.click("#btn-duel-rematch");
    await p.waitForFunction((vecchio) => document.getElementById("screen-online-duel").classList.contains("active") && !document.getElementById("btn-duel-rematch"), id, { timeout: 15000 }).catch(() => {});
    await sleep(1500);
    const nuove = (await rest("duels?challenger_id=eq." + a.id + "&opponent_id=eq." + B + "&status=eq.in_corso")).data;
    ok(nome + ": partita nuova già accettata dal bot", nuove.length === 1 && !!nuove[0].deck_b, JSON.stringify(nuove).slice(0, 200));
    ok(nome + ": " + (lampo ? "è ancora una partita lampo" : "è una sfida diretta"), nuove[0] && !!nuove[0].lampo === lampo);
    const s = await p.evaluate(() => ({ s: document.querySelector(".screen.active")?.id, t: document.getElementById("duel-title").textContent }));
    ok(nome + ": si entra subito nella partita nuova", s.s === "screen-online-duel" && /Tu contro/.test(s.t), s);
    ok(nome + ": il bot ha già scelto l'ordine", (nuove[0]?.orders_b || [])[0] === true);
    // doppio tocco / seconda rivincita: si rientra nella stessa, non se ne crea un'altra
    const di = await funzione("gioca", { azione: "rivincita", id, deck: DECK_P }, a.tok);
    ok(nome + ": seconda richiesta → stessa partita", di.data?.duello === nuove[0]?.id, di);
    for (const n of nuove) await patch("duels?id=eq." + n.id, { status: "finito" });
    await p.context().close();
  }
  // Partita non finita: niente rivincita
  const aperta = (await post("duels", { challenger_id: a.id, opponent_id: bot[2], challenger_name: "x", opponent_name: "y", challenger_username: "x", opponent_username: "y", deck_a: DECK_P, target: 4 })).data[0];
  ok("partita non finita: rifiutata", (await funzione("gioca", { azione: "rivincita", id: aperta.id, deck: DECK_P }, a.tok)).status === 409);
  // Chi non gioca quella partita non può chiederla
  ok("estraneo: rifiutato", (await funzione("gioca", { azione: "rivincita", id: aperta.id, deck: DECK }, u.tok)).status === 403);
  // Contro una persona: la sfida resta da accettare
  const r = await post("duels", { challenger_id: a.id, opponent_id: u.id, challenger_name: a.nome, opponent_name: u.nome, challenger_username: "x", opponent_username: "y", deck_a: DECK_P, deck_b: DECK, target: 4 });
  await patch("duels?id=eq." + r.data[0].id, { status: "finito", score_a: 4, score_b: 2, winner: a.id });
  ok("contro una persona il server risponde «umano»", (await funzione("gioca", { azione: "rivincita", id: r.data[0].id, deck: DECK_P }, a.tok)).data?.stato === "umano");
  const p = await rivincitaDa(r.data[0].id);
  await p.click("#btn-duel-rematch"); await sleep(4000);
  const sfida = (await rest("duels?challenger_id=eq." + a.id + "&opponent_id=eq." + u.id + "&status=eq.pending")).data;
  ok("contro una persona: sfida in attesa che l'altro accetta", sfida.length === 1);
  ok("contro una persona: messaggio «Rivincita inviata»", /Rivincita inviata/.test(await p.textContent("#duel-msg")));
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
