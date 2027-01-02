// Premi che si sbloccano, XP dalla data di inizio, premi nelle partite online,
// sfida con un link, pagina Combo e barra del Livello. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/premi-veri.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, funzione, utente, sleep, apriSito, DECK, API, ANON } from "./aiuto.mjs";
import * as M from "../functions/_shared/motore.js";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8769/", ORA = Date.now(), giorni = (n) => new Date(ORA - n * 864e5).toISOString();
const inizioPrima = (await rest("stagione?id=eq.1")).data[0].da, inizio = (d) => patch("stagione?id=eq.1", { da: d });
const rpc = (n, b, tok) => rest("rpc/" + n, { method: "POST", body: JSON.stringify(b) }, tok), premi = (u) => funzione("gioca", { azione: "premi" }, u.tok);
// Stelle attese: le missioni del giorno cambiano con la data, quindi il totale si rifà con il motore sulle stesse partite
// Stelle delle partite più quelle delle tappe del Percorso (dal 23/12)
const tappeDi = async (u) => ((await rest("percorso?profile_id=eq." + u.id)).data?.[0] || {}).tappe || {};
const stelleDi = async (u, da) => M.cieloStelle(M.gamesOfPlayer((await rest("duels?status=eq.finito&or=(challenger_id.eq." + u.id + ",opponent_id.eq." + u.id + ")")).data, [], u.id, da), M.percorsoStelle(await tappeDi(u)));
const [a, b, c, capo, g] = [await utente("Ada"), await utente("Bruno"), await utente("Ciro"), await utente("Capo"), await utente("Gina")];
for (const u of [a, b, c, capo]) await patch("profiles?id=eq." + u.id, { deck: DECK });
await post("amministratori", { id: capo.id });
const con = (lama) => ({ combos: [{ ...DECK.combos[0], lama }, DECK.combos[1], DECK.combos[2]], lega: null });
const finita = (x, y, quando, extra = {}) => post("duels", { challenger_id: x.id, opponent_id: y.id, challenger_name: x.nome, opponent_name: y.nome, challenger_username: "x", opponent_username: "y", deck_a: DECK, deck_b: DECK, status: "finito", winner: x.id, score_a: 4, score_b: 0, target: 4, created_at: quando, ...extra });
async function duello(x, y, da = DECK, db = DECK) {
  const d = (await post("duels", { challenger_id: x.id, opponent_id: y.id, challenger_name: x.nome, opponent_name: y.nome, challenger_username: "x", opponent_username: "y", deck_a: da, target: 4 }, x.tok)).data[0];
  return (await patch("duels?id=eq." + d.id, { status: "in_corso", deck_b: db }, y.tok)).data[0];
}
const ordine = (u, d) => funzione("gioca", { azione: "ordine", tipo: "duello", id: d.id, gruppo: 0, perm: [0, 1, 2] }, u.tok);
const server = spawn("python3", ["-m", "http.server", "8769", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); }, largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  // --- Prima dell'inizio: niente sblocchi
  await inizio("2099-01-01T00:00:00Z"); await finita(a, b, giorni(60));
  for (let i = 0; i < 4; i++) await finita(a, b, new Date(ORA - 1000 * (i + 1)).toISOString());
  let r = await premi(a); ok("prima dell'inizio nessun premio", r.status === 200 && r.data.presi.length === 0, r);
  // --- Dopo: regalo a chi ha giocato prima, premi con le stelle del cielo
  await inizio(giorni(30)); r = await premi(a);
  ok("4 vittorie oggi con la stessa persona: 6 stelle, nessun premio a 15", r.data.nuovi?.sort().join() === "x-cometa-pioniere", r);
  let S = await stelleDi(a, giorni(30)); ok("dalle partite 6 stelle, più al massimo 3 di missioni", S >= 6 && S <= 9, S);
  ok("riepilogo del cielo scritto dal server", (await rest("cielo?profile_id=eq." + a.id)).data[0]?.stelle === S);
  // tre giorni di fila prima di oggi contro altri: 2 + (2+1) + (2+1) e oggi la Fiamma del 4° giorno (+2) = 16 stelle
  await finita(a, g, giorni(3)); await finita(a, capo, giorni(2)); await finita(a, g, giorni(1));
  r = await premi(a); ok("giorni di fila: arriva «Supernova Natale» (16 stelle su 15)", r.data.nuovi?.join() === "x-supernova-natale", r);
  const ci = (await rest("cielo?profile_id=eq." + a.id)).data[0]; S = await stelleDi(a, giorni(30)); ok("16 stelle da partite e Fiamma, più le missioni", S >= 16 && S <= 28, S);
  ok("stelle e Fiamma nel riepilogo", ci?.stelle === S && ci?.fiamma === 4 && ci?.capitolo === 0, ci);
  ok("il riepilogo degli altri non si legge", (await rest("cielo?profile_id=eq." + a.id, {}, c.tok)).data.length === 0);
  ok("il cielo non si scrive dal gioco", (await post("cielo", { profile_id: c.id, stelle: 999 }, c.tok)).status >= 400 && ((x) => x.status >= 400 || !x.data?.length)(await patch("cielo?profile_id=eq." + a.id, { stelle: 999 }, a.tok)));
  const com = (await rpc("cielo_comune", {}, c.tok)).data; ok("obiettivo comune: solo il totale", com && typeof com.stelle === "number" && com.soglia === 10000 && Object.keys(com).length === 2, com);
  r = await premi(a); ok("sblocco una volta sola", r.data.nuovi.length === 0 && r.data.presi.length === 2, r);
  r = await premi(c); ok("chi non ha giocato non riceve nulla", r.data.presi.length === 0, r);
  await finita(c, b, giorni(0), { a_tavolino: true }); r = await premi(c); ok("a tavolino non conta", r.data.presi.length === 0);
  ok("un giocatore non si regala premi", (await post("premi_presi", { profile_id: c.id, premio_id: "x-eclissi" }, c.tok)).status >= 400);
  ok("i premi degli altri non si leggono", (await rest("premi_presi", {}, c.tok)).data.length === 0);
  ok("la data di inizio non si cambia dal gioco", ((x) => x.status >= 400 || !x.data?.length)(await patch("stagione?id=eq.1", { da: giorni(1) }, c.tok)));
  // --- Premi in partita
  let d = await duello(c, b, con("x-supernova-natale")); r = await ordine(c, d); ok("premio non sbloccato: partita rifiutata con spiegazione", r.status === 409 && /Supernova Natale.*non è ancora tuo/.test(r.data.error), r);
  d = await duello(a, b, con("x-supernova-natale")); r = await ordine(a, d); ok("premio sbloccato: si gioca", r.status === 200, r);
  const mossa = (u, n) => funzione("gioca", { azione: "mossa", tipo: "duello", id: d.id, n, pos: 60, incl: "piatto", dir: "dritto", strat: null }, u.tok);
  await ordine(b, d); await mossa(a, 1); r = await mossa(b, 1); const bat = (await rest("duels?id=eq." + d.id)).data[0].battles; ok("la battle con la skin si calcola", bat.length === 1, r);
  d = await duello(capo, b, con("x-eclissi")); ok("chi gestisce prova anche i premi chiusi", (await ordine(capo, d)).status === 200); await ordine(b, d);
  const mo = (u) => funzione("gioca", { azione: "mossa", tipo: "duello", id: d.id, n: 1, pos: 60, incl: "piatto", dir: "dritto", strat: null }, u.tok); await mo(capo); r = await mo(b);
  const b1 = (await rest("duels?id=eq." + d.id)).data[0].battles[0]; ok("superpotere contato anche online", b1 && "pot_mod_a" in b1 && "pot_mod_b" in b1, b1 || r);
  d = await duello(a, b, { combos: [{ ...DECK.combos[0] }, { ...DECK.combos[1], lama: "x-supernova-natale" }, DECK.combos[2]], lega: null }); await ordine(a, d); r = await mossa(a, 1); ok("skin e la sua Lama insieme: doppione rifiutato", r.status >= 400, r);
  // --- Sfida con un link
  ok("senza account il link non si legge", (await fetch(API + "/rest/v1/rpc/sfida_link_vedi", { method: "POST", headers: { apikey: ANON, "Content-Type": "application/json" }, body: '{"p_codice":"X"}' })).status >= 400);
  ok("senza combo niente link", (await rpc("sfida_link_crea", {}, g.tok)).status >= 400);
  const link = async (u) => (await rpc("sfida_link_crea", {}, u.tok)).data; let k = await link(a); ok("link creato", /^[A-F0-9]{12}$/.test(k), k);
  r = await rpc("sfida_link_accetta", { p_codice: k }, a.tok); ok("la propria sfida non si accetta", /tua sfida/.test(r.data?.message), r);
  r = await rpc("sfida_link_accetta", { p_codice: k }, capo.tok); const du = (await rest("duels?id=eq." + r.data)).data?.[0]; ok("accettata: il duello parte subito con le combo di tutti e due", du?.status === "in_corso" && !!du.deck_a && !!du.deck_b && du.challenger_id === a.id, r);
  r = await rpc("sfida_link_accetta", { p_codice: k }, c.tok); ok("vale una volta sola", /già accettato/.test(r.data?.message), r);
  ok("chi arriva tardi non vede il duello", (await rpc("sfida_link_vedi", { p_codice: k }, c.tok)).data.duello === null);
  k = await link(a); await patch("sfide_link?codice=eq." + k, { scade_il: giorni(1) }); r = await rpc("sfida_link_accetta", { p_codice: k }, c.tok); ok("dopo 7 giorni è scaduta", /scaduta/.test(r.data?.message), r);
  ok("i link degli altri non si leggono", (await rest("sfide_link", {}, c.tok)).data.length === 0);
  // Due insieme: ne passa uno
  k = await link(b); const due = await Promise.all([rpc("sfida_link_accetta", { p_codice: k }, g.tok), rpc("sfida_link_accetta", { p_codice: k }, c.tok)]); ok("accettano in due: al massimo uno gioca", due.filter((x) => x.status === 200).length <= 1, due);
  for (let i = 0; i < 10; i++) r = await rpc("sfida_link_crea", {}, a.tok); ok("al massimo 10 link al giorno", /10 sfide/.test(r.data?.message), r);

  // --- Schermate
  const p = await apriSito(browser, BASE + "index.html", a, errori), testo = (s) => p.textContent(s);
  await sleep(1500); ok("Home: barra del Livello in un colore", await p.evaluate(() => document.querySelectorAll("#acct-xp .xp-bar .xp-fill").length === 1 && !document.querySelector("#acct-xp .xp-bar.due")));
  S = await stelleDi(a, giorni(30));
  const home = await testo("#acct-xp"); ok("XP contati solo dall'inizio", /161 XP/.test(home) && home.includes("⭐ " + S + " stelle · I primi bagliori · 🔥 4"), home); ok("Home: prossimo premio", home.includes("Ne mancano " + (45 - S) + " per «Vortice»"), home); await foto(p, "v-home");
  await p.click("#acct-xp [data-premi]"); await sleep(1800); ok("Premi: quelli miei segnati", /È tuo|è tuo!/.test(await testo("#premi-lista")) && /STAGIONE 1/.test(await testo("#premi-tag")) && /Fiamma: 4 giorni di fila/.test(await testo("#cielo-fiamma")) && /Prima Luce/.test(await testo("#cielo-comune")));
  const come = await p.evaluate(() => [...document.querySelectorAll("#premi-come .pg-riga>b")].map((x) => parseInt(x.textContent))); ok("«Come le hai riaccese» torna con il totale", come.reduce((x, y) => x + y, 0) === S && come.length === 7 + (M.percorsoStelle(await tappeDi(a)) > 0 ? 1 : 0), come); ok("con il nome dell'avversario", (await testo("#premi-come")).includes(b.nome)); await foto(p, "v-premi");
  await p.evaluate(() => document.getElementById("premi-come").scrollIntoView()); await foto(p, "v-come"); ok("Premi dentro lo schermo", await largo(p));
  // Combo
  await p.evaluate(() => document.getElementById("btn-premi-back").click()); await p.locator('[data-tab="combo"]').click(); await sleep(700); await foto(p, "v-combo0"); ok("Combo: tre schede chiuse", await p.locator(".cc-testa").count() === 3 && await p.locator(".cc-corpo").count() === 0);
  await p.locator(".cc-testa").first().click(); ok("barra della tendenza", await p.locator(".td-a i").count() === 3); await p.click(".cc-pz[data-k=lame]");
  ok("premi: miei usabili, gli altri chiusi in fondo", await p.evaluate(() => { const m = [...document.querySelectorAll(".cc-min")], i = m.findIndex((x) => x.classList.contains("chiuso")), q = m.findIndex((x) => x.dataset.pezzo === "lame:x-supernova-natale"); return i > 0 && q >= 0 && q < i && m.slice(i).every((x) => x.classList.contains("chiuso")); }));
  await p.locator('.cc-min.chiuso[data-pezzo="lame:x-prima-scintilla"]').click(); ok("premio della prima partita: dice come si riceve", /prima partita guidata/.test(await testo(".cc-nota")) && !await p.locator(".cc-prova").count());
  await p.locator('.cc-min.chiuso[data-pezzo="lame:x-titano-ametista"]').click(); ok("skin del negozio: dice quante stelle costa", /negozio del cielo con 35 stelle/.test(await testo(".cc-nota")) && !await p.locator(".cc-prova").count());
  await p.locator('.cc-min.chiuso:not([data-pezzo="lame:x-prima-scintilla"]):not([data-pezzo="lame:x-titano-ametista"]):not([data-pezzo="lame:x-supernova-ghiaccio"]):not([data-pezzo="lame:x-cometa-rubino"]):not([data-pezzo="lame:x-nebulosa-aurora"])').first().click(); ok("premio chiuso: dice come si sblocca e non si può usare", /si sblocca a \d+ stelle/.test(await testo(".cc-nota")) && !await p.locator(".cc-prova").count()); await foto(p, "v-combo1");
  await p.locator('[data-pezzo="lame:x-supernova-natale"]').click(); ok("skin scelta", /sel/.test(await p.getAttribute('[data-pezzo="lame:x-supernova-natale"]', "class"))); await p.locator(".cc-min:has(.cc-uso)").first().click(); ok("pezzo di un'altra combo: scambio", /Scambio fatto/.test(await testo(".cc-nota")) && !await p.locator(".ov-combo.fix").count()); await foto(p, "v-combo2"); ok("Combo dentro lo schermo", await largo(p));
  await p.click(".of-fatto"); await sleep(300); await p.click("#btn-deck-save"); await sleep(1200); ok("combo con il premio salvata", JSON.stringify((await rest("profiles?id=eq." + a.id)).data[0].deck).includes("x-supernova-natale"));
  // Fine partita: punti guadagnati
  await p.locator('[data-tab="sfide"]').click(); await sleep(1200); await p.click("#duel-fold-sent .mode-head"); await p.evaluate(() => document.getElementById("duel-fold-sent").scrollIntoView()); await foto(p, "v-link"); ok("link ancora validi tra le richieste aperte", await p.locator("#duel-link .setup-card").count() >= 5 && Number(await p.textContent("#duel-count-sent")) >= 5);
  // Amico senza account: apre il link, entra, sceglie le combo e gioca
  await rest("sfide_link?da=eq." + a.id, { method: "DELETE" }); k = await link(a);
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true }), o = await ctx.newPage(); o.on("pageerror", (e) => errori.push(e.message)); await o.addInitScript(() => localStorage.setItem("ssb_tutorial", '{"never":true}'));
  await o.goto(BASE + "index.html?sfida=" + k); await sleep(1500); ok("ospite: avviso della sfida", await o.isVisible("#guest-sfida") && !/sfida=/.test(o.url())); await foto(o, "v-ospite");
  await o.evaluate(async ({ email, api, anon }) => { await window.supabase.createClient(api, anon).auth.signInWithPassword({ email, password: "Prova-locale-123" }); }, { email: g.email, api: API, anon: ANON }); await o.reload(); await o.waitForSelector("#btn-sfida-accetta", { timeout: 15000 }); await sleep(500); await foto(o, "v-sfida"); ok("dopo l'accesso si apre la sfida", (await o.textContent("#onl-link-box")).includes(a.nome));
  await o.click("#btn-sfida-accetta"); await sleep(700); ok("senza combo: prima le combo", await o.isVisible("#screen-deck.active")); await patch("profiles?id=eq." + g.id, { deck: DECK }); await o.reload(); await o.waitForSelector("#btn-sfida-accetta", { timeout: 15000 }); await sleep(800); await o.click("#btn-sfida-accetta"); await o.waitForSelector("#screen-online-duel.active", { timeout: 15000 }); await sleep(1200); await foto(o, "v-duello"); ok("sfida accettata: duello aperto", true);
  // Duello finito
  const ult = (await finita(a, g, new Date().toISOString())).data[0]; await p.reload(); await sleep(2500); await p.locator('[data-tab="sfide"]').click(); await sleep(1500);
  await p.click("#duel-fold-done .mode-head"); const bott = p.locator("#duel-done .duel-open", { hasText: g.nome }).filter({ hasText: "Duello finito" }).first(); await bott.click(); await sleep(2500); const dp = await p.textContent("#duel-punti").catch(() => ""); // tetto già pieno: 0 stelle dalla partita, ma una missione può ancora darne (si rifà con il motore)
  const ultS = M.cieloDettaglio(M.gamesOfPlayer((await rest("duels?status=eq.finito&or=(challenger_id.eq." + a.id + ",opponent_id.eq." + a.id + ")")).data, [], a.id, giorni(30))).find((r) => r.g.id === ult.id);
  const attese = ultS ? ultS.tot : -1;
  ok("fine duello: stelle e XP guadagnati (tetto di oggi già pieno)", ultS && ultS.tetto && attese === (ultS.missioni || []).length && dp.includes("+" + attese + (attese === 1 ? " stella" : " stelle") + " · +23 XP") && /6 stelle oggi/.test(dp), dp || ult.id); await foto(p, "v-fine");
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 600)); } finally { await inizio(inizioPrima); await browser.close(); server.kill(); await rest("amministratori?id=eq." + capo.id, { method: "DELETE" }); }
fine();
