// Missioni, grado, maestria, rivali, festa e «Condividi» con partite vere contro @amico (strumenti/amico.mjs):
// le stelle che il server scrive in `cielo` devono essere quelle che mostra il sito. Foto a 375 px se si passa una cartella.
// Solo copia locale. Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/missioni-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, funzione, utente, sleep, apriSito, DECK } from "./aiuto.mjs";
import * as M from "../functions/_shared/motore.js";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8779/index.html", ORA = Date.now(), fa = (min) => new Date(ORA - min * 6e4).toISOString();
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;

const v = await utente("Vera"), rino = await utente("Rino"), sara = await utente("Sara");
await patch("profiles?id=eq." + v.id, { deck: DECK });
const finita = (x, y, quando, a, b) => post("duels", { challenger_id: x.id, opponent_id: y.id, challenger_name: x.nome, opponent_name: y.nome, challenger_username: "x", opponent_username: "y", deck_a: DECK, deck_b: DECK, status: "finito", winner: a > b ? x.id : y.id, score_a: a, score_b: b, target: 4, created_at: quando });
// ieri: persa 2-4 con Rino (grado 0), vinta 4-2 con Sara (3); oggi vinta 4-2 con Rino (6): Argento (8) con la prossima vittoria
await finita(v, rino, fa(60 * 24), 2, 4); await finita(v, sara, fa(60 * 24 - 5), 4, 2);
await finita(v, rino, fa(30), 4, 2);
// nel cantiere la stagione è già iniziata (data nel passato), così il server scrive il cielo
const daPrima = (await rest("stagione?id=eq.1")).data[0].da; await patch("stagione?id=eq.1", { da: fa(60 * 24 * 30) });

const amico = spawn("node", ["strumenti/amico.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((r) => amico.stdout.on("data", (x) => { if (/pronto/.test(x)) r(); }));
const am = (await rest("profiles?username=eq.amico")).data[0];
const server = spawn("python3", ["-m", "http.server", "8779", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  // Home prima della partita
  const p = await apriSito(browser, SITO, v, errori); await sleep(2000);
  const homePrima = await p.textContent("#acct-xp"); await foto(p, "01-home");
  ok("Home: riga «🎯 Missioni di oggi»", /🎯 Missioni di oggi: \d su 3/.test(homePrima), homePrima);

  // Partite vere con @amico finché ne vinco una (al massimo 4): la Home resta aperta, così la fine è «nuova»
  let d, vinta = false;
  for (let k = 0; k < 4 && !vinta; k++) {
    d = await gioca();
    vinta = d.winner === v.id;
    console.log("partita", k + 1, d.score_a + "-" + d.score_b, vinta ? "vinta" : "persa");
  }
  async function gioca() {
    let d = (await post("duels", { challenger_id: v.id, opponent_id: am.id, challenger_name: v.nome, opponent_name: am.display_name, challenger_username: "vera", opponent_username: "amico", deck_a: DECK, target: 4 }, v.tok)).data[0];
    for (let t = 0; t < 400; t++) {
      d = (await rest("duels?id=eq." + d.id)).data[0];
      if (d.status === "finito") break;
      if (d.status === "in_corso") {
        const n = d.battles.length;
        if ((d.orders_a || []).length <= Math.floor(n / 3)) await funzione("gioca", { azione: "ordine", tipo: "duello", id: d.id, gruppo: Math.floor(n / 3), perm: [0, 1, 2] }, v.tok);
        if (!d.move_a) await funzione("gioca", { azione: "mossa", tipo: "duello", id: d.id, pos: 50, incl: "piatto", dir: "dritto" }, v.tok);
      }
      await sleep(1500);
    }
    return d;
  }
  ok("partita vera finita dal server", d.status === "finito" && d.battles.length > 0, d.status);

  // Stelle: server (cielo) = motore sulle stesse partite (+ tappe del percorso)
  await sleep(1500);
  const cielo = (await rest("cielo?profile_id=eq." + v.id)).data[0] || { stelle: -1 };
  const tutte = (await rest("duels?status=eq.finito&or=(challenger_id.eq." + v.id + ",opponent_id.eq." + v.id + ")")).data;
  const stagione = (await rest("stagione?id=eq.1")).data[0].da;
  // più le stelle delle tappe del Percorso del Custode (dal 23/12), che il server somma al cielo
  const tappe = ((await rest("percorso?profile_id=eq." + v.id)).data?.[0] || {}).tappe || {};
  const S = M.cieloStelle(M.gamesOfPlayer(tutte, [], v.id, stagione), M.percorsoStelle(tappe));
  console.log("cielo dal server:", JSON.stringify(cielo), "motore:", S);
  ok("il server ha scritto il cielo con le missioni", cielo && cielo.stelle === S, { cielo, S });

  // Fine duello: festa, avvisi, Condividi
  await p.evaluate(() => document.getElementById("tab-sfide").click()); await sleep(1500);
  await p.click("#duel-fold-done .mode-head"); await sleep(400);
  await p.locator("#duel-done .duel-open").first().click();
  await p.waitForSelector("#duel-punti .punti-fine", { timeout: 15000 }).catch(() => {});
  await sleep(300); await foto(p, "04-fine-duello-festa");
  ok("festa: stelle che cadono", await p.evaluate(() => !!document.querySelector(".festa")) === vinta);
  const fine1 = await p.textContent("#duel-punti"); console.log("fine duello:", fine1);
  ok("pulsante «Condividi»", /Condividi/.test(fine1));
  // Le stelle a tutto schermo: un tocco salta alla fine, il successivo chiude
  await p.waitForSelector(".cu-stelle", { timeout: 5000 }).catch(() => {}); await foto(p, "04b-stelle");
  for (let i = 0; i < 2 && await p.isVisible("#cu-stelle-si"); i++) { await p.click("#cu-stelle-si"); await sleep(200); }
  // Condividi: l'immagine è pronta prima del tocco e la condivisione parte subito (su iPhone un'attesa la blocca)
  await sleep(1200);
  await p.evaluate(() => { window.__sh = null; navigator.share = (d) => { window.__sh = d; return Promise.resolve(); }; navigator.canShare = () => true; });
  await p.locator("#duel-punti [data-condividi]").click();
  ok("condividi: parte subito con l'immagine e il testo", await p.evaluate(() => !!(window.__sh && window.__sh.files && window.__sh.files.length === 1 && /Astrospin/.test(window.__sh.text))));
  await p.evaluate(() => { window.__ap = null; delete Navigator.prototype.share; navigator.share = undefined; window.open = (u) => { window.__ap = u; return {}; }; });
  await p.locator("#duel-punti [data-condividi]").click();
  ok("condividi senza condivisione del telefono: apre WhatsApp", await p.evaluate(() => /^https:\/\/wa\.me\//.test(window.__ap || "")));
  console.log("avvisi:", /Sei salito al Livello/.test(fine1), /Nuovo grado di stagione/.test(fine1));
  if (vinta) ok("avviso di Livello o di grado", /Sei salito al Livello|Nuovo grado di stagione/.test(fine1), fine1);
  await sleep(3000); await p.locator("#duel-punti").scrollIntoViewIfNeeded(); await foto(p, "05-fine-duello-punti");

  // Stelle del sito dopo un nuovo caricamento
  await p.reload(); await sleep(3500);
  const home = await p.textContent("#acct-xp"); console.log("Home:", home);
  ok("Home: stesse stelle del server", home.includes("⭐ " + cielo.stelle + " stell"), home);
  ok("Home: grado accanto al Livello", /Bronzo|Argento|Oro/.test(home), home);
  await foto(p, "02-home-dopo");

  // Il cielo: Missioni di oggi
  await p.locator("#acct-xp [data-premi]").first().click(); await sleep(1800);
  const pt = await p.textContent("#premi-punti"); ok("Il cielo: stesse stelle del server", pt.includes("⭐ " + cielo.stelle), pt);
  await p.evaluate(() => document.getElementById("cielo-missioni-tit").scrollIntoView()); await sleep(300); await foto(p, "03-cielo-missioni");
  console.log("Missioni:", await p.textContent("#cielo-missioni"));
  await p.evaluate(() => document.getElementById("btn-premi-back").click()); await sleep(600);

  // Profilo › Le mie statistiche
  await p.evaluate(() => document.getElementById("acct-displayname").click()); await sleep(900);
  await p.locator("#profile-sections .mode-card", { hasText: "Le mie statistiche" }).locator(".mode-head").click(); await sleep(600);
  for (const t of ["Grado di stagione", "Maestria delle Lame", "Rivali"]) await p.locator("#profile-stats .fold-head", { hasText: t }).click();
  await sleep(500);
  const st = await p.textContent("#profile-stats"); console.log("Statistiche:", st.slice(st.indexOf("Maestria"), st.indexOf("Maestria") + 400));
  ok("Statistiche: Rivali con Rino e Sara", st.includes(rino.nome) && st.includes(sara.nome));
  await p.locator("#profile-stats .fold-head", { hasText: "Grado di stagione" }).scrollIntoViewIfNeeded(); await foto(p, "06-statistiche-grado");
  await p.locator("#profile-stats .fold-head", { hasText: "Rivali" }).scrollIntoViewIfNeeded(); await foto(p, "07-statistiche-maestria-rivali");
  ok("Statistiche dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.click('[data-nav-back="btn-profile-back"]'); await sleep(600);

  // Classifiche
  await p.click("#rank-fold-head"); await sleep(1500); await p.locator("#rank-fold").scrollIntoViewIfNeeded(); await foto(p, "08-classifiche");

  // Tema scuro e «riduci movimento»
  for (const [nome, opz] of [["scuro", { colorScheme: "dark" }], ["riduci", { reducedMotion: "reduce" }]]) {
    const q = await apriSito(browser, SITO, v, errori); await q.emulateMedia(opz); await sleep(800);
    await foto(q, "09-home-" + nome);
    await q.locator("#acct-xp [data-premi]").first().click(); await sleep(1500);
    await q.evaluate(() => document.getElementById("cielo-missioni-tit").scrollIntoView()); await foto(q, "10-cielo-" + nome);
    await q.evaluate(() => document.getElementById("btn-premi-back").click()); await sleep(500);
    await q.evaluate(() => document.getElementById("acct-displayname").click()); await sleep(800);
    await q.locator("#profile-sections .mode-card", { hasText: "Le mie statistiche" }).locator(".mode-head").click(); await sleep(500);
    for (const t of ["Grado di stagione", "Rivali"]) await q.locator("#profile-stats .fold-head", { hasText: t }).click();
    await q.locator("#profile-stats .fold-head", { hasText: "Grado di stagione" }).scrollIntoViewIfNeeded(); await foto(q, "11-statistiche-" + nome);
    // una partita vera in più con la pagina aperta, poi la fine del duello
    await q.click('[data-nav-back="btn-profile-back"]'); await sleep(500);
    const d2 = await gioca(); await sleep(1500);
    await q.evaluate(() => document.getElementById("tab-sfide").click()); await sleep(1500);
    await q.click("#duel-fold-done .mode-head"); await sleep(400);
    await q.locator("#duel-done .duel-open").first().click();
    await q.waitForSelector("#duel-punti .punti-fine", { timeout: 15000 }).catch(() => {});
    await sleep(300); await foto(q, "12-fine-duello-" + nome);
    const festa = await q.evaluate(() => !!document.querySelector(".festa"));
    if (nome === "riduci") ok("riduci movimento: niente festa", !festa);
    else ok("tema scuro: festa se vinta", festa === (d2.winner === v.id));
    await q.context().close();
  }
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { amico.kill(); server.kill(); await browser.close(); await patch("stagione?id=eq.1", { da: daPrima }); }
fine();
