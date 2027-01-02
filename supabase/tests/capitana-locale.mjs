// Capitana, storie e missione del popolo nel sito, con Supabase FINTO (nessun dato vero, non serve la copia locale).
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/capitana-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import * as M from "../functions/_shared/motore.js";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const PORTA = process.env.PORTA || "8796", SITO = "http://127.0.0.1:" + PORTA + "/index.html", SB = "http://127.0.0.1:54321", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) pass++; else fail++; console.log((cond ? "PASS " : "FAIL ") + nome + (cond || !extra ? "" : " — " + (typeof extra === "string" ? extra : JSON.stringify(extra)))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ME = "11111111-1111-4111-8111-111111111111", OPP = "22222222-2222-4222-8222-222222222222";
const SENZA = [{ lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }, { lama: "unicorno", ratchet: "5-70", punta: "orb" }];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), ora = Math.floor(Date.now() / 1000);
const USER = { id: ME, aud: "authenticated", role: "authenticated", email: "prova@esempio.it", app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" };
const SESSIONE = { access_token: b64({ alg: "HS256" }) + "." + b64({ sub: ME, role: "authenticated", exp: ora + 3600 }) + ".x", token_type: "bearer", expires_in: 3600, expires_at: ora + 3600, refresh_token: "r", user: USER };
const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const server = spawn("python3", ["-m", "http.server", PORTA, "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch();
await sleep(800);
// Una pagina con l'account; giorno = data finta del telefono, per vedere la missione del popolo dopo la partenza
async function apri(lega, combos, { giorno, alto = 797, lingua, cambio } = {}) {
  const quando = giorno ? Date.parse(giorno + "T12:00:00Z") : Date.now(), mandati = [], errori = [];
  const PROFILO = { id: ME, display_name: "Prova", username: "prova", username_default: false, deck: combos && { combos, lega }, created_at: "2026-12-01T00:00:00Z" };
  const bt = { winner: ME, lega_a: lega, lega_mod_a: 0.04, lega_b: null, lega_mod_b: 0, finish: { type: "xtreme", name: "Big Bang", pts: 3 } };
  const DUELLO = { id: "33333333-3333-4333-8333-333333333333", challenger_id: ME, opponent_id: OPP, challenger_name: "Prova", opponent_name: "Igor", deck_a: PROFILO.deck, deck_b: PROFILO.deck, orders_a: [], orders_b: [],
    battles: [bt, bt], score_a: 4, score_b: 0, target: 4, status: "finito", winner: ME, created_at: new Date(quando - 36e5).toISOString() };
  const p = await (await browser.newContext({ viewport: { width: 390, height: alto }, deviceScaleFactor: FOTO ? 2 : 1 })).newPage();
  p.on("pageerror", (e) => errori.push(e.message));
  if (giorno) await p.clock.setFixedTime(new Date(quando));
  await p.addInitScript(([s, l]) => { localStorage.setItem("sb-127-auth-token", JSON.stringify(s)); localStorage.setItem("ssb_tutorial", '{"never":true}'); if (l) localStorage.setItem("ssb_lingua", l); }, [giorno ? { ...SESSIONE, expires_at: quando / 1000 + 3600 } : SESSIONE, lingua]);
  await p.route(SB + "/**", async (route) => {
    const q = route.request(), u = new URL(q.url()).pathname, uno = /pgrst\.object/.test(q.headers()["accept"] || ""), json = (b) => route.fulfill({ status: 200, contentType: "application/json", headers: H, body: JSON.stringify(b) });
    if (q.method() === "OPTIONS") return route.fulfill({ status: 200, headers: H });
    if (u === "/auth/v1/user") return json(USER);
    if (u === "/auth/v1/token") return json(SESSIONE);
    if (u === "/rest/v1/profiles") { if (q.method() === "PATCH") { if (cambio && cambio.rifiuta) return route.fulfill({ status: 400, contentType: "application/json", headers: H, body: JSON.stringify({ code: "P0001", message: "lega_mese" }) }); const d = JSON.parse(q.postData()); mandati.push(d); Object.assign(PROFILO, d); } return json(uno ? PROFILO : [PROFILO]); }
    if (u === "/rest/v1/duels") return json(uno ? DUELLO : [DUELLO]);
    if (u === "/rest/v1/lega_cambi") return json(cambio ? { profile_id: ME, ...cambio } : null);
    if (u === "/rest/v1/premi") return json([{ id: "x-supernova-natale", tipo: "skin", kind: "lame", base: "squalo", nome: "Supernova Natale", immagine: "assets/premio-supernova-natale.jpg", punti: 50, stelle: 15, stato: "attivo", benvenuto: false, prezzo: null, creato_il: "2026-12-16T00:00:00Z" }]);
    if (u.startsWith("/functions/")) { const c = JSON.parse(q.postData() || "{}"); if (c.azione !== "premi") mandati.push(c); return json({ stato: "attesa", mancano: 10 }); }
    return json(uno ? null : []);
  });
  await p.goto(SITO); await p.waitForFunction(() => /stell|star/.test(document.getElementById("acct-xp").textContent), null, { timeout: 15000 }); await sleep(900);
  return { p, mandati, errori };
}
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const click = (p, s) => p.evaluate((x) => document.querySelector(x).click(), s);
async function combo() {
  const { p, mandati, errori } = await apri("attacco", SENZA);
  await click(p, "#btn-lampo"); await sleep(700);
  ok("Gioca ora senza capitana: si aprono le combo", await p.evaluate(() => document.getElementById("screen-deck").classList.contains("active")));
  ok("e dice perché", /Ti manca la capitana.*Attacco.*Ardax/.test(await p.textContent("#deck-summary")), await p.textContent("#deck-summary"));
  await foto(p, "1-manca");
  await p.click("#btn-deck-save"); await sleep(300);
  ok("salvare così non fa partire la partita", !mandati.length && await p.evaluate(() => document.getElementById("screen-deck").classList.contains("active")), mandati);
  await p.click("#btn-capitana"); await sleep(300);
  ok("«Mettila per me»: compare la capitana", /Capitana Ardax/.test(await p.textContent("#deck-beys")) && !(await p.locator("#btn-capitana").count()));
  await foto(p, "2-capitana");
  await p.click("#btn-deck-save"); await sleep(1200);
  await click(p, "#btn-lampo"); await sleep(900);
  const d = (mandati.find((x) => x.deck && !x.azione) || {}).deck, e = mandati.find((x) => x.azione === "lampo_entra");
  ok("salvate combo valide con la capitana", !!d && M.validateDeck(M.unwrapDeck(d)) === null && M.capitanaManca(M.unwrapDeck(d)) === null, d);
  ok("poi «Gioca ora» parte", !!e, mandati);
  ok("combo: nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
async function senzaLega() {
  const { p, mandati, errori } = await apri(null, SENZA);
  await click(p, "#btn-lampo"); await sleep(1200);
  ok("senza Lega nessun obbligo: la partita parte", mandati.some((x) => x.azione === "lampo_entra"), mandati);
  ok("senza Lega: nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
async function mappa(lega, nome, tappa, missione) {
  const { p, errori } = await apri(lega, [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], { giorno: "2027-01-12" });
  ok(nome + ": la tappa in Home ha il nome del popolo", (await p.textContent("#acct-xp")).includes(tappa), await p.textContent("#acct-xp"));
  await click(p, "#acct-xp [data-premi]"); await sleep(1200);
  const m = await p.textContent("#cielo-missioni");
  ok(nome + ": tra le missioni c'è la sua", m.includes(missione) && m.includes(nome), m);
  ok(nome + ": missione " + (lega === "attacco" ? "fatta" : "da fare"), await p.evaluate(() => document.querySelectorAll("#cielo-missioni .missione")[2].classList.contains("fatta")) === (lega === "attacco"), m);
  await foto(p, "3-oggi-" + nome); await click(p, '[data-cielo="mappa"]'); await sleep(500); await foto(p, "4-mappa-" + nome);
  const mp = await p.evaluate(() => { const e = document.querySelector(".cielo-popolo"); return e ? { t: e.parentElement.textContent, img: /meta-/.test(e.style.backgroundImage), alto: e.getBoundingClientRect().height } : null; });
  ok(nome + ": in cima alla mappa il suo obiettivo, disegnato, e le tappe del popolo", mp && mp.img && mp.alto > 150 && mp.t.includes(tappa), mp);
  ok(nome + ": nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
async function scelta(alto, lingua) {
  const { p, errori } = await apri(null, SENZA, { alto, lingua }), eti = alto + (lingua || "");
  await click(p, "#acct-head"); await sleep(600);
  for (const [k, storia, motto] of [["attacco", lingua ? "When our sun went out" : "Quando il nostro sole", lingua ? "We relight" : "riaccendiamo"], ["difesa", lingua ? "The Silence always" : "Il Silenzio torna", lingua ? "We protect" : "proteggiamo"], ["resistenza", lingua ? "A star that stops" : "Una stella che smette", lingua ? "We keep" : "facciamo girare"]]) {
    await click(p, `[data-plega="${k}"]`); await sleep(900);
    const t = await p.textContent(".cu-lega");
    ok(`${eti} ${k}: motto e storiella`, t.includes(storia) && t.includes(motto), t);
    // Il volto (il terzo in alto della figura) resta sopra il testo, e il pulsante è dentro lo schermo
    const g = await p.evaluate(() => { const f = document.querySelector(".cl-fig").getBoundingClientRect(), h = document.querySelector(".cl-carta h2").getBoundingClientRect(), b = document.querySelector("#cu-lega-si").getBoundingClientRect(); return { testa: f.top + f.height * .03, mento: f.top + f.height * .28, nome: h.top, basso: b.bottom, alto: innerHeight, largo: document.documentElement.scrollWidth <= innerWidth }; });
    ok(`${eti} ${k}: il volto si vede e tutto sta in una schermata`, g.testa > -10 && g.mento <= g.nome && g.basso <= g.alto && g.largo, g);
    await foto(p, `5-scelta-${eti}-${k}`); await click(p, ".cl-x");
  }
  // Si entra: l'obiettivo del popolo a tutto schermo, poi un tocco e si torna al Profilo
  for (const k of ["attacco", "difesa", "resistenza"]) {
    await click(p, `[data-plega="${k}"]`); await sleep(500); await click(p, "#cu-lega-si"); await sleep(900);
    const m = await p.evaluate(() => { const b = document.querySelector("#cu-meta-si"), i = document.querySelector(".cu-meta .cu-stemma"); return { t: (document.querySelector(".cu-meta") || {}).textContent, basso: b && b.getBoundingClientRect().bottom <= innerHeight, stemma: i && i.naturalWidth > 0 }; });
    ok(`${eti} ${k}: entrati, si vede l'obiettivo`, m.basso && m.stemma && (lingua ? /You are now/ : /Ora sei/).test(m.t), m);
    await foto(p, `7-obiettivo-${eti}-${k}`); await click(p, "#cu-meta-si"); await sleep(200);
    ok(`${eti} ${k}: un tocco e si chiude`, !(await p.locator(".cu-lega").count()));
  }
  ok(eti + ": nessun errore JavaScript", !errori.length, errori); await p.context().close();
}
async function unaAlMese() {
  const ora = new Date().toISOString(), { p, mandati, errori } = await apri("difesa", SENZA, { cambio: { lega: "difesa", cambiata_il: ora } });
  await click(p, "#acct-head"); await sleep(600); await click(p, '[data-plega="attacco"]'); await sleep(600);
  const b = await p.evaluate(() => { const x = document.querySelector("#cu-lega-si"); return { t: x.textContent, no: x.disabled }; });
  ok("già cambiata questo mese: il pulsante dice da quando si può", b.no && /Puoi entrare dal 1° \w+/.test(b.t), b);
  await foto(p, "8-una-al-mese"); await click(p, ".cl-x");
  ok("e non si manda niente", !mandati.length, mandati); ok("una al mese: nessun errore JavaScript", !errori.length, errori); await p.context().close();
  const q = await apri("difesa", SENZA, { cambio: { lega: "difesa", cambiata_il: null, rifiuta: true } });
  await click(q.p, "#acct-head"); await sleep(600); await click(q.p, '[data-plega="attacco"]'); await sleep(500); await click(q.p, "#cu-lega-si"); await sleep(900);
  const r = await q.p.evaluate(() => ({ t: document.getElementById("lega-msg").textContent, su: document.querySelector('[data-plega="difesa"]').classList.contains("sel"), scena: !!document.querySelector(".cu-meta") }));
  ok("se rifiuta il server: resta il popolo di prima, con il perché", /già cambiato popolo/.test(r.t) && r.su && !r.scena, r); await q.p.context().close();
}
async function ingresso(alto) {
  const p = await (await browser.newContext({ viewport: { width: 390, height: alto }, deviceScaleFactor: FOTO ? 2 : 1 })).newPage();
  await p.route(SB + "/**", (r) => r.fulfill({ status: 200, headers: H, contentType: "application/json", body: "[]" }));
  await p.goto(SITO); await p.waitForFunction(() => /Salviamo/.test(document.getElementById("tut-title").textContent), null, { timeout: 15000 }); await sleep(1500); await foto(p, "6-ingresso-" + alto);
  const g = await p.evaluate(() => { const b = document.querySelector("#tut-actions .btn").getBoundingClientRect(); return { scena: document.querySelector(".tut-eroe").getBoundingClientRect().bottom, titolo: document.getElementById("tut-title").getBoundingClientRect().top, basso: b.bottom, alto: innerHeight, t: document.getElementById("tut-text").textContent }; });
  ok("ingresso " + alto + ": la storia comune e «Gioca» in una schermata", /Grande Silenzio.*accende.*protegge.*fa girare/.test(g.t) && g.basso <= g.alto && g.scena <= g.titolo + 2, g);
  await p.context().close();
}
try {
  await Promise.all([combo(), senzaLega(), mappa("attacco", "Ardax", "La Scintilla", "Vinci la prima battle"), mappa("difesa", "Petrax", "La Prima Pietra", "vinci subito la successiva")]);
  await Promise.all([mappa("resistenza", "Eonax", "Il Primo Giro", "dalla terza in poi"), scelta(797), scelta(667), scelta(797, "en"), ingresso(797), ingresso(667), unaAlMese()]);
} catch (e) { ok("la prova arriva in fondo", false, e.message); } finally { server.kill(); await browser.close(); }
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
