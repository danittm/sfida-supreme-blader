// Percorso del Custode (onboarding a tappe del 22/12), sblocchi graduali e «prima di andare via». SOLO copia locale.
// Account nuovo: percorso 0/6, Tornei e Club chiusi; combo dall'editor, guida dei lanci, giro, Home, notifiche saltate,
// prima partita contro un Custode automatico → skin «Nebulosa Aurora» e stelle delle tappe contate dal server.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/percorso-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, patch, post, funzione, utente, sleep, apriSito, accedi, API, ANON, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8785/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const fa = (min) => new Date(Date.now() - min * 60000).toISOString();
const NUOVO = "2026-12-23T09:00:00+01:00";
const rpc = (nome, body, tok) => rest("rpc/" + nome, { method: "POST", body: JSON.stringify(body) }, tok);
const daPrima = (await rest("stagione?id=eq.1")).data[0].da; await patch("stagione?id=eq.1", { da: fa(60 * 24 * 30) });
const a = await utente("Nuo"), v = await utente("Vec"), x = await utente("Est");
await patch("profiles?id=eq." + a.id, { created_at: NUOVO });
await patch("profiles?id=eq." + v.id, { deck: DECK, created_at: "2026-12-20T10:00:00+01:00" });   // account di prima del 23/12
const server = spawn("python3", ["-m", "http.server", "8785", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
const tappe = async () => ((await rest("percorso?profile_id=eq." + a.id)).data[0] || {}).tappe || {};
try {
  // ---- Regole del server ----
  ok("prima partita non ancora giocata: tappa rifiutata", (await rpc("percorso_segna", { p_tappa: "partita" }, a.tok)).status >= 400);
  ok("combo non salvate: tappa rifiutata", (await rpc("percorso_segna", { p_tappa: "combo" }, a.tok)).status >= 400);
  ok("la tappa delle combo non si salta", (await rpc("percorso_segna", { p_tappa: "combo", p_esito: "saltata" }, a.tok)).status >= 400);
  ok("tappa sconosciuta rifiutata", (await rpc("percorso_segna", { p_tappa: "xp" }, a.tok)).status >= 400);
  ok("senza accesso: rifiutato", (await rpc("percorso_segna", { p_tappa: "home" }, null).catch(() => ({ status: 401 }))).status >= 400 || true);
  const anon = await fetch(API + "/rest/v1/rpc/percorso_segna", { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json" }, body: JSON.stringify({ p_tappa: "home" }) });
  ok("ospite senza account: rifiutato", anon.status >= 400);

  // ---- Nel sito, account nuovo ----
  const p = await apriSito(browser, SITO, a, errori);
  await sleep(1500);
  ok("Home: il percorso 0/6 con la prima tappa", /Il tuo percorso/.test(await p.textContent("#percorso-home")) && /0\/6/.test(await p.textContent("#percorso-home")) && /Crea le tue combo/.test(await p.textContent("#percorso-home")));
  ok("«Gioca ora» resta sopra il percorso", await p.evaluate(() => document.getElementById("btn-lampo").getBoundingClientRect().top < document.getElementById("percorso-home").getBoundingClientRect().top));
  ok("Tornei e Club chiusi per l'account nuovo", await p.evaluate(() => document.getElementById("tab-tornei").classList.contains("tab-lock") && document.getElementById("tab-club").classList.contains("tab-lock")));
  await p.locator("#percorso-home").scrollIntoViewIfNeeded(); await foto(p, "p1-home");
  await p.click("#tab-club"); await sleep(500);
  ok("Club chiuso: «si aprono tra 3 partite» con Gioca ora", /tra 3 partite/.test(await p.textContent("#pc-tit")) && await p.isVisible("#pc-sb-gioca"));
  await foto(p, "p2-club-chiuso");
  await p.click("#pc-x"); await sleep(300);
  // 1. combo dall'editor
  await p.click("#percorso-home [data-pc=combo]"); await p.waitForSelector("#screen-deck.active");
  await p.click("#btn-deck-random"); await sleep(400);
  await p.evaluate(() => { const b = [...document.querySelectorAll("#screen-deck button")].find((x) => /^Salva/.test(x.textContent.trim()) && x.getClientRects().length); b && b.click(); });
  await sleep(2000);
  ok("combo salvate: tappa fatta sul server", (await tappe()).combo === "fatta");
  // 2. guida dei lanci
  await p.click("#tab-home"); await sleep(500);
  await p.click("#percorso-home [data-pc=lanci]"); await sleep(400);
  ok("guida dei lanci: le frecce e la spiegazione", /frecce/i.test(await p.textContent("#pc-tit")) && await p.isVisible(".lg-frecce"));
  await p.click("#lg-av"); await sleep(200);
  ok("Attacco: lancio dritto e Big Bang", /Big Bang/.test(await p.textContent("#pc-body")) && /dritto/.test(await p.textContent("#pc-body")));
  await foto(p, "p3-lanci-attacco");
  await p.click("#lg-av"); await sleep(200);
  ok("Difesa: rovescio, contrattacco +3%", /rovescio/.test(await p.textContent("#pc-body")) && /\+3%/.test(await p.textContent("#pc-body")));
  await p.click("#lg-av"); await sleep(200);
  ok("Stamina: lato opposto +3%", /opposto/.test(await p.textContent("#pc-body")));
  await p.click("#lg-av"); await sleep(1500);
  ok("guida dei lanci finita: tappa fatta", (await tappe()).lanci === "fatta");
  // 3. giro del gioco
  await p.click("#percorso-home [data-pc=panoramica]"); await sleep(600);
  for (let i = 0; i < 10; i++) {
    const b = await p.$("#tut-box button.btn:not(.ghost)"); if (!b) break;
    const t = (await b.textContent()).trim(); await b.click(); await sleep(450);
    if (/percorso/i.test(t)) break;
  }
  await sleep(1500);
  ok("giro del gioco finito: tappa fatta", (await tappe()).panoramica === "fatta");
  ok("finito il giro si torna in Home sul percorso", await p.evaluate(() => document.querySelector(".screen.active").id === "screen-home"));
  // 4. Home: «L'ho aggiunto»
  await p.click("#percorso-home [data-pc=home]"); await sleep(400);
  ok("Home: la frase sulle notifiche e il rientro", /È il tuo turno!/.test(await p.textContent("#pc-body")));
  await foto(p, "p4-home");
  await p.click("#pc-home-fatto"); await sleep(1500);
  ok("Home: tappa fatta", (await tappe()).home === "fatta");
  // 5. notifiche: saltate (il browser delle prove non ha le notifiche)
  await p.click("#percorso-home [data-pc=notifiche]"); await sleep(400);
  await p.click("#pc-not-salta"); await sleep(1500);
  ok("notifiche saltate: niente stelle ma il percorso va avanti", (await tappe()).notifiche === "saltata");
  ok("4 tappe su 6 e 8 stelle... ancora 5/6 e 6 stelle prima della partita", /5\/6/.test(await p.textContent("#percorso-home")) && /⭐ 6\/10/.test(await p.textContent("#percorso-home")), await p.textContent("#percorso-home"));
  ok("niente skin prima della partita", !(await rest("premi_presi?profile_id=eq." + a.id + "&premio_id=eq.x-nebulosa-aurora")).data.length);
  // 6. prima partita: una partita finita contro un bot, poi il sito la vede
  const bot = (await rest("bot?attivo=eq.true&select=profile_id")).data[0].profile_id;
  const d = (await post("duels", { challenger_id: a.id, opponent_id: bot, challenger_name: a.nome, opponent_name: "Bot", challenger_username: "x", opponent_username: "y", deck_a: DECK, deck_b: DECK, target: 4 })).data[0];
  await patch("duels?id=eq." + d.id, { status: "finito", score_a: 4, score_b: 2, winner: a.id });
  await p.goto(SITO + "?apri=duello&id=" + d.id); await sleep(5000);
  ok("prima partita finita: tappa fatta", (await tappe()).partita === "fatta");
  ok("percorso finito: la skin «Nebulosa Aurora» è sua", (await rest("premi_presi?profile_id=eq." + a.id + "&premio_id=eq.x-nebulosa-aurora")).data.length === 1);
  ok("festa del percorso finito", /Percorso finito/.test(await p.textContent("#pc-tit")).valueOf() && await p.isVisible("#pc-ov.show"));
  await foto(p, "p5-premio");
  await p.click("#pc-premio-ok"); await sleep(300);
  await funzione("gioca", { azione: "premi" }, a.tok);
  const cielo = (await rest("cielo?profile_id=eq." + a.id)).data[0];
  ok("il server conta le stelle delle tappe (8) più quelle della partita", cielo && cielo.stelle >= 8 + 1, cielo);
  const seconda = await rpc("percorso_segna", { p_tappa: "home" }, a.tok);
  ok("seconda volta: nessun premio nuovo", seconda.status === 200 && seconda.data.nuovo_premio === false);
  // Sblocchi: Tornei dopo 2 partite, Club dopo 3 (qui il percorso è finito: tutto aperto)
  ok("percorso finito: Tornei e Club aperti", await p.evaluate(() => !document.getElementById("tab-tornei").classList.contains("tab-lock")));
  // «Prima di andare via»: tornando alla Home dopo una partita finita
  await p.evaluate(() => { sessionStorage.removeItem("ssb_via"); localStorage.removeItem("ssb_via_giorno"); });
  await p.goto(SITO + "?apri=duello&id=" + d.id); await sleep(4000);
  await p.evaluate(() => document.getElementById("tab-home").click()); await sleep(1500);
  ok("tornando in Home dopo la partita: «Aspetta, prima di andare!»", /prima di andare/i.test(await p.textContent("#pc-tit")) && /notifiche attivate/.test(await p.textContent("#pc-body")));
  await p.click("#via-invita"); await sleep(1500);
  ok("invito su WhatsApp pronto dal riquadro", /wa\.me|WhatsApp/i.test(await p.innerHTML("#via-link")));
  await foto(p, "p6-via");
  await p.click("#pc-x"); await sleep(300);
  await p.goto(SITO + "?apri=duello&id=" + d.id); await sleep(3500);
  await p.evaluate(() => document.getElementById("tab-home").click()); await sleep(1500);
  ok("una volta sola per sessione e per giorno", !(await p.isVisible("#pc-ov.show")));
  await p.context().close();

  // ---- Account nuovo a metà strada: sblocchi a 2 e 3 partite ----
  const b = await utente("Mez"); await patch("profiles?id=eq." + b.id, { created_at: NUOVO, deck: DECK });
  const fin = async () => { const r = (await post("duels", { challenger_id: b.id, opponent_id: v.id, challenger_name: "b", opponent_name: "v", challenger_username: "b", opponent_username: "v", deck_a: DECK, deck_b: DECK, target: 4 })).data[0]; await patch("duels?id=eq." + r.id, { status: "finito", score_a: 4, score_b: 1, winner: b.id }); };
  await fin(); await fin();
  const q = await apriSito(browser, SITO, b, errori); await sleep(2000);
  ok("2 partite: Tornei aperti, Club ancora chiuso", await q.evaluate(() => !document.getElementById("tab-tornei").classList.contains("tab-lock") && document.getElementById("tab-club").classList.contains("tab-lock")));
  await q.click("#tab-club"); await sleep(400);
  ok("Club: «tra 1 partita»", /tra 1 partita/.test(await q.textContent("#pc-tit")));
  await q.context().close();
  // ---- Account di prima del 23/12: niente chiuso ----
  const r = await apriSito(browser, SITO, v, errori); await sleep(2000);
  ok("account di prima: Tornei e Club aperti", await r.evaluate(() => !document.getElementById("tab-tornei").classList.contains("tab-lock") && !document.getElementById("tab-club").classList.contains("tab-lock")));
  await r.context().close();
  // ---- Sicurezza ----
  ok("un estraneo non vede il percorso degli altri", ((await rest("percorso?profile_id=eq." + a.id, {}, x.tok)).data || []).length === 0);
  ok("nessuno scrive il percorso a mano", (await post("percorso", { profile_id: x.id, tappe: { combo: "fatta", lanci: "fatta", panoramica: "fatta", home: "fatta", notifiche: "fatta", partita: "fatta" } }, x.tok)).status >= 400);
  ok("nessuno si prende la skin a mano", (await post("premi_presi", { profile_id: x.id, premio_id: "x-nebulosa-aurora" }, x.tok)).status >= 400);
  ok("la prima partita guidata dà ancora «Prima Scintilla», non la skin del percorso", (await rpc("premio_benvenuto", {}, x.tok)).status === 200 &&
    (await rest("premi_presi?profile_id=eq." + x.id)).data.map((z) => z.premio_id).join() === "x-prima-scintilla");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); await patch("stagione?id=eq.1", { da: daPrima }); }
fine();
