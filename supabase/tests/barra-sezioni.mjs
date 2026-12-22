// Barra in basso: ogni sezione con un tocco, numeri, pagine dove sparisce. SOLO copia locale.
// Uso: PW_DIR=… node supabase/tests/barra-sezioni.mjs   (foto in $FOTO, se indicata)
import { spawn } from "child_process";
import { createRequire } from "module";
import { ok, fine, sleep, post, patch, rest, utente, codice, iscrivi, apriSito, DECK, comePrima } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR + "/")("playwright");
const URL_ = "http://127.0.0.1:8772/index.html", errori = [];
const srv = spawn("python3", ["-m", "http.server", "8772", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(900);
const schermo = (p) => p.evaluate(() => document.querySelector(".screen.active").id);
const barra = (p) => p.evaluate(() => getComputedStyle(document.getElementById("tabbar")).display !== "none");
const scelta = (p) => p.evaluate(() => document.querySelector(".tab.sel")?.dataset.tab);
const largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const aperta = (p, id) => p.evaluate((i) => document.getElementById(i).getBoundingClientRect().height > 0, id);
const tab = async (p, t) => { await p.click("#tab-" + t); await sleep(500); };
const seg = async (p, s, id) => { await p.click(`#${s} [data-seg="${id}"]`); await sleep(300); };
const foto = async (p, n) => { if (process.env.FOTO) { await sleep(900); await p.screenshot({ path: `${process.env.FOTO}/${n}.png` }); } };
const browser = await chromium.launch();
const t = [];
try {
  const a = await utente("Barra"), b = await utente("Altro"); await patch("profiles?id=eq." + a.id, { deck: DECK }); await comePrima(a, b);
  const torneo = async (nome, aperto) => { const r = (await post("tournaments", { name: nome, code: codice(), organizer: b.id, max_players: 8, aperto }, b.tok)).data[0]; t.push(r); return r; };
  await torneo("Torneo di Natale", true);
  const inv = await torneo("Coppa dei cugini", false);
  await post("tournament_invites", { tournament_id: inv.id, inviter_id: b.id, invitee_id: a.id, invitee_username: "x", status: "pending" }, b.tok);
  // Invito a un torneo già chiuso: non deve più comparire né contare
  const chiuso = await torneo("Coppa finita", false);
  await post("tournament_invites", { tournament_id: chiuso.id, inviter_id: b.id, invitee_id: a.id, invitee_username: "x", status: "pending" }, b.tok);
  await patch("tournaments?id=eq." + chiuso.id, { status: "finito" });
  const mio = await torneo("Coppa del sabato", false); await iscrivi(mio, a);
  const sfida = (st) => post("duels", { challenger_id: b.id, opponent_id: a.id, challenger_name: b.nome, opponent_name: a.nome, challenger_username: "x", opponent_username: "y", deck_a: DECK, ...(st ? { deck_b: DECK, status: st } : {}), target: 4 });
  await sfida(); await sfida("in_corso");

  const p = await apriSito(browser, URL_, a, errori);
  await p.waitForFunction(() => document.getElementById("count-turno").textContent === "1", null, { timeout: 15000 });
  ok("Home: barra visibile, voce Home scelta", await barra(p) && (await scelta(p)) === "home");
  ok("numeri: 1 sfida, tornei a cui iscriversi", (await p.textContent("#bar-count-sfide")) === "1" && +(await p.textContent("#bar-count-inviti")) >= 2);
  ok("nessun numero dove non c'è nulla", !(await p.locator("#tab-club .tab-n").isVisible()));
  ok("Home: «Tocca a te» con 1 partita", await p.locator("#card-waiting-head").isVisible() && /Da giocare: 1 duello/.test(await p.textContent("#card-waiting-head")));
  ok("Home dentro lo schermo in larghezza", await largo(p)); await foto(p, "b-home");
  await p.click("#card-waiting-head"); await sleep(500); ok("«Tocca a te» apre le partite da riprendere", (await schermo(p)) === "screen-waiting");

  for (const [x, s] of [["sfide", "screen-online-duels"], ["tornei", "screen-online-menu"], ["club", "screen-clubs"], ["combo", "screen-deck"], ["home", "screen-home"]]) {
    await tab(p, x); ok(`un tocco su ${x}: ${s}`, (await schermo(p)) === s && (await scelta(p)) === x && await barra(p) && await largo(p), await schermo(p)); await foto(p, "b-" + x);
  }
  await tab(p, "tornei");
  ok("Tornei: subito gli aperti con «Iscriviti» in vista", await aperta(p, "tcard-open") && !(await aperta(p, "tcard-mine")) && await p.evaluate(() => { const r = [...document.querySelectorAll("#onl-open-list button")].find((x) => x.textContent === "Iscriviti").getBoundingClientRect(); return r.bottom < document.getElementById("tabbar").getBoundingClientRect().top; }));
  await seg(p, "screen-online-menu", "tcard-mine"); ok("I miei: in corso ed elenco", await aperta(p, "tcard-mine") && !(await aperta(p, "tcard-open")) && await p.locator("#onl-active-box").isVisible()); await foto(p, "b-miei");
  await seg(p, "screen-online-menu", "tcard-invites"); ok("Inviti: l'invito ricevuto", await aperta(p, "tcard-invites") && /Coppa dei cugini/.test(await p.textContent("#onl-invites-list")) && (await p.textContent("#seg-n-tornei")) === "1", (await p.textContent("#onl-invites-list")).slice(0, 120) + " | " + (await p.textContent("#seg-n-tornei"))); await foto(p, "b-inviti");
  await tab(p, "tornei"); ok("tornando su Tornei si riparte dagli aperti", await aperta(p, "tcard-open"));
  await p.click("#card-tm-local-head"); await sleep(400); ok("torneo sullo stesso telefono con un tocco", (await schermo(p)) === "screen-setup-tourney");
  await p.evaluate(() => document.getElementById("btn-tourney-back").click()); await sleep(400); ok("Indietro torna a Tornei", (await schermo(p)) === "screen-online-menu");
  await tab(p, "club"); await seg(p, "screen-clubs", "ccard-invites"); ok("Club: inviti", await aperta(p, "ccard-invites") && !(await aperta(p, "ccard-mine")));

  await tab(p, "sfide"); await seg(p, "screen-online-duels", "qm-card-cpu"); ok("Sfide → Computer", (await schermo(p)) === "screen-quick-menu" && await p.locator("#btn-qm-cpu").isVisible() && await largo(p)); await foto(p, "b-computer");
  await seg(p, "screen-quick-menu", "qm-card-local"); ok("Sfide → Stesso telefono", await p.locator("#btn-qm-local").isVisible() && !(await p.locator("#btn-qm-cpu").isVisible()));
  await seg(p, "screen-quick-menu", "qm-card-online"); ok("Sfide → Online torna alle sfide con gli amici", (await schermo(p)) === "screen-online-duels");
  await seg(p, "screen-online-duels", "qm-card-cpu"); await p.click("#quick-grid .mode-card.open [data-edit-deck]"); await sleep(400);
  ok("«Modifica il deck» dalla sfida: senza barra", (await schermo(p)) === "screen-deck" && !(await barra(p)));
  await p.evaluate(() => document.getElementById("btn-deck-cancel").click()); await sleep(300); ok("…e si torna a Computer", (await schermo(p)) === "screen-quick-menu" && await p.locator("#btn-qm-cpu").isVisible());

  await tab(p, "combo"); await p.click("#btn-deck-random"); await sleep(400); ok("combo cambiate e non salvate: la barra sparisce", !(await barra(p)));
  await p.evaluate(() => document.getElementById("btn-deck-cancel").click()); await sleep(300); ok("Annulla: Home con la barra", (await schermo(p)) === "screen-home" && await barra(p));

  await tab(p, "sfide"); await seg(p, "screen-online-duels", "qm-card-cpu"); await p.click("#btn-qm-cpu"); await p.click("#btn-cpu-start"); await sleep(500);
  ok("partita: combo senza barra", (await schermo(p)) === "screen-deck" && !(await barra(p)));
  await p.locator("#screen-deck button", { hasText: "Scegli l'ordine" }).first().click(); await sleep(400); ok("partita: ordine senza barra", (await schermo(p)) === "screen-order" && !(await barra(p)));
  await p.goto(URL_); await sleep(2500); await tab(p, "sfide"); await foto(p, "b-sfide-chiuse");
  // C'è una sfida ricevuta: si apre da sola solo quella, il resto è chiuso
  ok("duelli: aperta solo «Sfide ricevute»", (await p.locator("#duel-folds .mode-card.open").count()) === 1 && await p.locator("#duel-fold-received.open").count() === 1 && !(await p.locator("#duel-opp-username").isVisible()) && !(await p.locator("#duel-mine .duel-open").first().isVisible().catch(() => false)));
  const ordine = await p.evaluate(() => [...document.querySelectorAll("#duel-folds > .mode-card")].map((c) => c.id).join(" "));
  ok("duelli: ordine della pila", ordine === "duel-fold-received duel-fold-new duel-fold-sent duel-fold-live duel-fold-done", ordine);
  await p.click("#duel-fold-new .mode-head"); await sleep(200);
  ok("nuova sfida: chiude le ricevute", !(await p.locator("#duel-fold-received.open").count()));
  ok("nuova sfida: parte da «Sfida un giocatore»", (await p.locator("#duel-folds .mode-card.open").count()) === 1 && await p.locator("#duel-opp-username").isVisible() && !(await p.locator("#btn-sfida-aperta").isVisible()));
  await p.click('[data-ns="ns-aperta"]'); await sleep(200);
  ok("nuova sfida: link aperto al posto della ricerca", await p.locator("#btn-sfida-aperta").isVisible() && !(await p.locator("#duel-opp-username").isVisible()));
  await p.click('[data-ns="ns-giocatore"]');
  if (await p.locator("#duel-fold-live").isVisible()){ await p.click("#duel-fold-live .mode-head"); await sleep(200); ok("duelli: se ne apre una alla volta", (await p.locator("#duel-folds .mode-card.open").count()) === 1); }
  await p.click("#duel-fold-new .mode-head");
  ok("duelli in corso: numero accanto", (await p.textContent("#duel-count-live")) === String(await p.locator("#duel-mine .duel-open").count()));
  await p.locator("#duel-folds .mode-card:has(.duel-open) .mode-head").first().click(); await p.locator("#duel-folds .duel-open:visible").first().click(); await sleep(900);
  ok("duello online: senza barra", (await schermo(p)) === "screen-online-duel" && !(await barra(p)));
  await p.goto(URL_); await sleep(2500); await p.emulateMedia({ colorScheme: "dark" }); await foto(p, "b-scuro"); await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 320, height: 568 }); await tab(p, "sfide"); ok("telefono piccolo: Sfide dentro lo schermo", await largo(p)); await foto(p, "b-piccolo"); await tab(p, "tornei"); ok("telefono piccolo: Tornei dentro lo schermo", await largo(p));
  await p.evaluate(() => document.getElementById("btn-onl-logout").click()); await sleep(1200);
  ok("uscendo dall'account i numeri spariscono", (await p.locator(".tab-n:visible").count()) === 0);

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } }), o = await ctx.newPage(); o.on("pageerror", (e) => errori.push(e.message));
  await o.addInitScript(() => localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true }))); await o.goto(URL_); await sleep(1200);
  ok("ospite: barra visibile", await barra(o)); await foto(o, "b-ospite");
  await tab(o, "sfide"); ok("ospite: Sfide sul computer", (await schermo(o)) === "screen-quick-menu" && await o.locator("#btn-qm-cpu").isVisible());
  await seg(o, "screen-quick-menu", "qm-card-online"); await o.click("#btn-qm-online"); await sleep(500); ok("ospite: online chiede l'accesso", (await schermo(o)) === "screen-home" && await o.locator("#account-guest").isVisible());
  await tab(o, "tornei"); ok("ospite: Tornei con scelta online o stesso telefono", (await schermo(o)) === "screen-tourney-menu");
  await tab(o, "club"); ok("ospite: Club spiega che serve l'account", (await schermo(o)) === "screen-home" && /serve l'account/.test(await o.textContent("#onl-auth-msg"))); await foto(o, "b-ospite-club");
  await tab(o, "combo"); ok("ospite: Combo si apre", (await schermo(o)) === "screen-deck");
  ok("nessun errore JavaScript", !errori.length, errori.join(" | "));
} catch (e) { ok("eccezione", false, e.message.slice(0, 400)); }
for (const x of t) await rest("tournaments?id=eq." + x.id, { method: "DELETE" });
await browser.close(); srv.kill(); fine();
