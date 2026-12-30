// Chi gioca senza account: il telefono manda solo somme, una volta per dispositivo. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/ospiti.mjs
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, utente, sleep, API, ANON, PW } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const BASE = "http://127.0.0.1:8772/index.html";
const somme = async () => { const o = {}; for (const r of (await rest("uso_ospiti?select=*")).data) o[r.voce] = (o[r.voce] || 0) + r.n; return o; };
// Differenza rispetto a prima, solo le voci cambiate
let u0 = await somme();
const nuove = async () => { await sleep(1200); const u = await somme(), d = {}; for (const k of Object.keys(u).sort()) if (u[k] !== (u0[k] || 0)) d[k] = u[k] - (u0[k] || 0); u0 = u; return JSON.stringify(d); };
const server = spawn("python3", ["-m", "http.server", "8772", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
const pagina = async () => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, timezoneId: "Europe/Rome", locale: "it-IT" }), p = await ctx.newPage();
  p.on("pageerror", (e) => errori.push(e.message)); await p.addInitScript(() => localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })));
  await p.goto(BASE); await sleep(4000); return p; };
const tocca = (p) => p.mouse.click(5, 300);
const stato = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("ssb_ospite") || "null"));
const entra = async (p, u) => { await p.evaluate(async ({ email, pw, api, anon }) => { await window.supabase.createClient(api, anon).auth.signInWithPassword({ email, password: pw }); }, { email: u.email, pw: PW, api: API, anon: ANON }); await p.reload(); await sleep(4000); };
async function finoAllaFine(p) {
  for (const t0 = Date.now(); Date.now() - t0 < 400000;) {
    const st = await p.evaluate(() => ({ s: (document.querySelector(".screen.active") || {}).id, tatt: document.getElementById("ring-tatt").classList.contains("show") && !document.querySelector("#ring-tatt button[disabled]"),
      ring: document.getElementById("ring-overlay").classList.contains("show"), tap: !document.getElementById("ring-tap").disabled, next: !!document.getElementById("btn-next").getClientRects().length && document.getElementById("round-result").classList.contains("show"),
      guida: document.getElementById("tut-layer").classList.contains("show") && document.getElementById("tut-title").textContent === "Lo scontro" }));
    if (st.s === "screen-match-end") return true;
    if (st.guida) await p.locator("#tut-actions button").first().click();
    else if (st.tatt) await p.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]');
    else if (st.tap) { await sleep(1050); await p.mouse.click(200, 760); }
    else if (st.ring) { /* il lancio sta partendo o finendo */ }
    else if (st.s === "screen-order") { const l = p.locator("#screen-order .order-btn:not(.picked)"); if (await l.count()) await l.first().click(); else await p.click("#btn-order-confirm"); }
    else if (st.next) await p.evaluate(() => document.getElementById("btn-next").click());
    await sleep(200);
  }
  return false;
}
try {
  // --- Un ospite che entra, gioca e poi si registra
  const p = await pagina(); let d = await nuove(); ok("aprire la pagina senza toccarla non conta", d === "{}", d);
  await tocca(p); await tocca(p); d = await nuove(); ok("al primo tocco: 1 entrato", d === '{"entrati":1}', d);
  await p.reload(); await sleep(4000); await tocca(p); d = await nuove(); ok("riaprendo non si conta di nuovo", d === "{}", d);
  await p.click("#btn-guest-subito"); d = await nuove(); ok("«Gioca subito»: ha giocato, 1 partita iniziata", d === '{"giocato":1,"iniziate":1}', d);
  ok("la partita guidata arriva in fondo", await finoAllaFine(p)); d = await nuove(); ok("1 partita finita", d === '{"finite":1}', d);
  await p.evaluate(() => document.getElementById("btn-rematch").click()); d = await nuove(); ok("«Rigioca»: un'altra partita, stesso ospite", d === '{"iniziate":1}', d);
  // Tornato in un altro giorno, «Tieni il premio», codice chiesto: una volta sola
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("ssb_ospite")); const g = new Date(s.dal + "T12:00:00Z"); g.setUTCDate(g.getUTCDate() - 2); s.dal = g.toISOString().slice(0, 10); localStorage.setItem("ssb_ospite", JSON.stringify(s)); });
  await p.reload(); await sleep(4000); await tocca(p); await tocca(p); d = await nuove(); ok("riapre in un altro giorno: tornato, una volta", d === '{"tornato":1}', d);
  await p.click("#btn-guest-premio"); await sleep(600); await p.click("#auth-tab-login"); await p.click("#btn-guest-premio"); d = await nuove(); ok("«Tieni il premio»: contato una volta", d === '{"premio":1}', d);
  await p.fill("#onl-name", "Prova"); await p.fill("#onl-email", `codice-${Date.now()}@test.local`); await p.click("#btn-onl-register"); await p.waitForSelector("#onl-code-step", { state: "visible" }); d = await nuove(); ok("chiede il codice: contato", d === '{"codice":1}', d);
  const s = await stato(p); ok("sul telefono: solo giorno, ora e segni, nessun codice", Object.keys(s).sort().join() === "da,dal,fatte,giocato,quando" && !Object.keys(s.da).length, s);
  await entra(p, await utente("Ospite")); d = await nuove(); ok("poi si registra: iscritto dopo aver giocato", d === '{"iscritti_dopo":1}', d);
  await p.reload(); await sleep(3000); await tocca(p); d = await nuove(); ok("da iscritto non conta più", d === "{}", d); await p.context().close();
  // --- Un giocatore che era solo uscito
  const vecchio = await utente("Vecchio"), q = await pagina(); await tocca(q); await nuove();
  await q.evaluate(() => { const s = JSON.parse(localStorage.getItem("ssb_ospite")); s.quando += 36e5; localStorage.setItem("ssb_ospite", JSON.stringify(s)); });
  await entra(q, vecchio); d = await nuove(); ok("account che c'era già: rientrato, non iscritto", d === '{"rientrati_prima":1}', d);
  await q.evaluate(() => document.getElementById("btn-account-logout").click()); await sleep(1500); await tocca(q); d = await nuove(); ok("dopo «Esci» non torna ospite", d === "{}", d); await q.context().close();
  // --- Senza rete non si perde nulla
  const r = await pagina(); await r.route("**/rpc/ospite_segna", (x) => x.abort()); await tocca(r); d = await nuove(); ok("senza rete non arriva nulla", d === "{}", d);
  await r.unroute("**/rpc/ospite_segna"); await r.reload(); await sleep(5000); d = await nuove(); ok("alla riapertura arriva quello rimasto", d === '{"entrati":1}', d); await r.context().close();
  // --- Permessi
  ok("chi non è entrato non legge le somme", (await rest("uso_ospiti", {}, ANON)).status >= 400); ok("e nemmeno un giocatore", (await rest("uso_ospiti", {}, vecchio.tok)).status >= 400);
  ok("nessuno le scrive direttamente", (await post("uso_ospiti", { giorno: "2026-12-25", voce: "entrati", n: 9 }, vecchio.tok)).status >= 400);
  ok("nella tabella solo giorno, voce e numero", Object.keys((await rest("uso_ospiti?limit=1")).data[0]).sort().join() === "giorno,n,voce");
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 600)); } finally { await browser.close(); server.kill(); }
fine();
