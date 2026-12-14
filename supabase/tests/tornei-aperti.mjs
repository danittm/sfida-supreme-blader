// Tornei aperti, scelta «Aperto a tutti», messaggio per WhatsApp e link ?torneo=CODICE. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tornei-aperti.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { API, ANON, ok, fine, rest, post, patch, utente, codice, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], URL_ = "http://127.0.0.1:8769/index.html", tra = (g) => new Date(Date.now() + g * 864e5).toISOString();
const [org, mem, est, capo] = [await utente("Olga"), await utente("Mino"), await utente("Ester"), await utente("Capo")];
for (const u of [org, mem, est]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const lista = async (u) => (await fetch(API + "/rest/v1/rpc/tornei_aperti", { method: "POST", headers: { apikey: ANON, "Content-Type": "application/json", ...(u ? { Authorization: "Bearer " + u.tok } : {}) }, body: "{}" })).json();
const vede = async (u, id) => (await lista(u)).some((x) => x.torneo.id === id);
const crea = async (x, u = org) => (await post("tournaments", { code: codice(), name: "T", organizer: u.id, max_players: 4, ...x }, u.tok)).data[0];
const entra = (t, u) => post("tournament_players", { tournament_id: t.id, profile_id: u.id, display_name: u.nome }, u.tok);
const imposta = async (t, x, u) => { await patch("tournaments?id=eq." + t.id, x, u?.tok); return (await rest("tournaments?id=eq." + t.id)).data[0]; };
// Regole
const club = (await post("clubs", { name: "Club A" + codice(), owner_id: org.id })).data[0];
await post("club_members", [{ club_id: club.id, profile_id: org.id, role: "owner" }, { club_id: club.id, profile_id: mem.id, role: "member" }]);
const priv = await crea({}), ap = await crea({ aperto: true }), cl = await crea({ club_id: club.id, aperto: true });
ok("senza scelta il torneo è privato e non compare", priv.aperto === false && !(await vede(est, priv.id)));
ok("aperto: compare a tutti", await vede(est, ap.id)); ok("senza account nessun elenco", !Array.isArray(await lista(null)));
ok("torneo di club: mai aperto, lo vedono solo i membri", cl.aperto === false && (await vede(mem, cl.id)) && !(await vede(est, cl.id)));
await entra(ap, mem); ok("chi è già iscritto non lo vede più", !(await vede(mem, ap.id)) && (await vede(est, ap.id)));
ok("un iscritto non può chiuderlo né aprirne altri", (await imposta(ap, { aperto: false }, mem)).aperto === true && (await imposta(priv, { aperto: true }, est)).aperto === false);
ok("l'organizzatore lo chiude e lo riapre", (await imposta(ap, { aperto: false }, org)).aperto === false && !(await vede(est, ap.id)) && (await imposta(ap, { aperto: true }, org)).aperto === true);
await imposta(ap, { iscrizioni_fino: tra(-1), inizio_il: tra(1) }); ok("iscrizioni chiuse: sparisce", !(await vede(est, ap.id))); await imposta(ap, { iscrizioni_fino: null, inizio_il: null });
const altri = [await utente("U1"), await utente("U2"), await utente("U3")]; for (const u of altri) await entra(ap, u); ok("pieno: sparisce", !(await vede(est, ap.id)));
await rest(`tournament_players?tournament_id=eq.${ap.id}&profile_id=eq.${altri[0].id}`, { method: "DELETE" }); await patch("tournaments?id=eq." + ap.id, { status: "svizzera" }); ok("già partito: sparisce", !(await vede(est, ap.id)));
await patch("impostazioni?chiave=eq.tornei", { acceso: false }); const ap2 = await crea({ aperto: true }, org).catch(() => null); ok("tornei in pausa: elenco vuoto", !(await lista(est)).length && !ap2); await patch("impostazioni?chiave=eq.tornei", { acceso: true });
const uff = (await post("tournaments", { code: codice(), name: "Ufficiale " + codice(), organizer: capo.id, ufficiale: true, aperto: true, max_players: 32, status: "iscrizione", iscrizioni_fino: tra(5), inizio_il: tra(6) })).data[0];
// Schermate
const server = spawn("python3", ["-m", "http.server", "8769", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(1000);
const browser = await chromium.launch(), errori = [];
const foto = async (p, n) => { await sleep(700); if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); }, largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const attiva = (p, id) => p.waitForFunction((x) => document.querySelector(".screen.active").id === x, id, { timeout: 15000 });
const dentro = async (t, u) => (await rest(`tournament_players?tournament_id=eq.${t.id}&profile_id=eq.${u.id}`)).data.length === 1;
try {
  const a = await apriSito(browser, URL_, org, errori); await a.evaluate(() => document.getElementById("btn-onl-create-go").click()); await attiva(a, "screen-online-create");
  ok("la scelta c'è, spenta di base", (await a.inputValue("#onl-who")) === "" && /Non compare/.test(await a.textContent("#onl-who-hint")));
  const nome = "Coppa " + codice(); await a.fill("#onl-tourney-name", nome); await a.selectOption("#onl-who", "tutti"); ok("aperto: spiegato, e niente invito al club", /Tutti i giocatori/.test(await a.textContent("#onl-who-hint")) && !(await a.isVisible("#onl-inviteall-wrap")));
  await a.locator("#onl-who").scrollIntoViewIfNeeded(); ok("modulo dentro lo schermo", await largo(a)); await foto(a, "a-modulo"); await a.click("#btn-onl-create"); await attiva(a, "screen-online-room"); await a.waitForSelector("#onl-room-share a");
  const t = (await rest("tournaments?name=eq." + encodeURIComponent(nome))).data[0]; ok("creato aperto a tutti", t?.aperto === true && /Aperto a tutti/.test(await a.textContent("#onl-room-count")));
  const wa = new URL(await a.getAttribute("#onl-room-share a", "href")), txt = wa.searchParams.get("text"); ok("messaggio WhatsApp con nome, link e codice", wa.host === "wa.me" && txt.includes(nome) && txt.includes("?torneo=" + t.code) && txt.includes("codice: " + t.code), txt); ok("sala dentro lo schermo", await largo(a)); await foto(a, "a-sala");
  ok("iscrizioni aperte: la sala non dice «finito»", !/finito/.test(await a.textContent("#onl-room-hint")));
  await a.click("#btn-onl-aperto"); await a.waitForFunction(() => /invito o codice/.test(document.getElementById("onl-room-msg").textContent)); ok("dalla sala si chiude…", (await rest("tournaments?id=eq." + t.id)).data[0].aperto === false); await a.click("#btn-onl-aperto"); await a.waitForFunction(() => /Tornei aperti/.test(document.getElementById("onl-room-msg").textContent)); ok("…e si riapre", (await rest("tournaments?id=eq." + t.id)).data[0].aperto === true);

  const e = await apriSito(browser, URL_, est, errori); await e.waitForFunction(() => document.getElementById("bar-count-inviti").textContent !== "0", null, { timeout: 15000 }); ok("Home: il numero conta i tornei aperti", +(await e.textContent("#bar-count-inviti")) === (await lista(est)).length);
  await e.click("#tab-tornei"); await attiva(e, "screen-online-menu"); const card = e.locator("#onl-open-list .setup-card", { hasText: nome }); await card.waitFor(); await sleep(900); ok("senza inviti si apre «Tornei aperti»", await e.evaluate(() => document.getElementById("tcard-open").classList.contains("open"))); ok("posti liberi giusti", /7 posti liberi su 8/.test(await card.textContent()), await card.textContent()); ok("ufficiale in cima", /Ufficiale/.test(await e.locator("#onl-open-list .setup-card").first().textContent())); ok("elenco dentro lo schermo", await largo(e)); await foto(e, "a-elenco");
  await card.locator("button", { hasText: "Iscriviti" }).click(); await attiva(e, "screen-online-room"); ok("«Iscriviti» iscrive davvero", await dentro(t, est));

  const m = await apriSito(browser, URL_, mem, errori); await m.goto(URL_ + "?torneo=" + t.code.toLowerCase()); await attiva(m, "screen-online-link"); await m.locator("#onl-link-box button", { hasText: "Iscriviti" }).waitFor(); ok("link: si apre proprio quel torneo", (await m.textContent("#onl-link-box")).includes(nome) && !/torneo=/.test(m.url())); ok("pagina del link dentro lo schermo", await largo(m)); await foto(m, "a-link");
  await m.locator("#onl-link-box button", { hasText: "Iscriviti" }).click(); await attiva(m, "screen-online-room"); ok("dal link si iscrive", await dentro(t, mem)); await m.goto(URL_ + "?torneo=" + t.code); await attiva(m, "screen-online-room"); ok("link riaperto da iscritto: va in sala", true); await m.goto(URL_); await sleep(2500); ok("il link vale una volta sola", await m.evaluate(() => document.querySelector(".screen.active").id === "screen-home"));
  await m.goto(URL_ + "?torneo=ZZZZZZ"); await m.waitForFunction(() => /non c'è più/.test(document.getElementById("onl-link-msg").textContent), null, { timeout: 15000 }); ok("torneo inesistente: messaggio chiaro", true);
  await m.goto(URL_ + "?torneo=" + ap.code); await sleep(2500); const alt = await apriSito(browser, URL_, altri[0], errori); await alt.goto(URL_ + "?torneo=" + ap.code); await alt.waitForFunction(() => /già partito/.test(document.getElementById("onl-link-msg").textContent), null, { timeout: 15000 }); ok("torneo già partito: niente «Iscriviti»", (await alt.locator("#onl-link-box button", { hasText: "Iscriviti" }).count()) === 0);

  // Senza account: avviso in Home, il link resta anche se la pagina si ricarica, poi accesso e torneo
  const o = await (await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage(); o.on("pageerror", (x) => errori.push(x.stack.slice(0, 700))); await o.addInitScript(() => localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })));
  await o.goto(URL_ + "?torneo=" + t.code); await sleep(1000); await o.reload(); await sleep(1200); ok("ospite: avviso dell'invito, anche dopo un ricarico", await o.isVisible("#guest-torneo")); await foto(o, "a-ospite");
  const nuovo = await utente("Nino"); await o.goto(URL_); await o.waitForFunction(() => window.supabase); await o.fill("#onl-email-login", nuovo.email); await o.click("#btn-onl-send"); await o.locator("#onl-code").waitFor({ state: "visible", timeout: 10000 });
  let cod = null; for (let i = 0; i < 20 && !cod; i++) { await sleep(500); const ms = await (await fetch("http://127.0.0.1:54324/api/v1/search?query=" + encodeURIComponent("to:" + nuovo.email))).json().catch(() => ({})); if (ms.messages?.length) cod = /\b(\d{6})\b/.exec((await (await fetch("http://127.0.0.1:54324/api/v1/message/" + ms.messages[0].ID)).json()).Text || "")?.[1]; }
  await o.fill("#onl-code", cod || ""); await o.click("#btn-onl-verify"); await attiva(o, "screen-online-link"); await o.locator("#onl-link-box button", { hasText: "Iscriviti" }).waitFor({ timeout: 10000 }); ok("dopo l'accesso si apre il torneo", (await o.textContent("#onl-link-box")).includes(nome)); await o.locator("#onl-link-box button", { hasText: "Iscriviti" }).click(); await sleep(1500);
  ok("senza combo pronte: prima le combo, oppure entra", (await o.evaluate(() => document.querySelector(".screen.active").id)) === "screen-deck" || await dentro(t, nuovo));
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (x) { ok("eccezione", false, x.message.slice(0, 500)); } finally { await browser.close(); server.kill(); }
for (const id of [priv.id, ap.id, cl.id, uff.id]) await rest("tournaments?id=eq." + id, { method: "DELETE" });
await rest("tournaments?organizer=eq." + org.id, { method: "DELETE" });
fine();
