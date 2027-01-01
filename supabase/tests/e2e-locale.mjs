// Prova nel browser SOLO sulla copia locale: sito su http://127.0.0.1:8765,
// Supabase locale su 127.0.0.1:54321, email lette da Mailpit (127.0.0.1:54324).
// Uso: node supabase/tests/e2e-locale.mjs  (con playwright installato a parte)
import { createRequire } from "module";
import { spawn } from "child_process";
const require = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url);
const { chromium } = require("playwright");

const SITE = "http://127.0.0.1:8765/index.html";
const MAIL = "http://127.0.0.1:54324/api/v1";
const run = Date.now().toString(36);
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + extra : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function codiceDa(email) {
  for (let i = 0; i < 30; i++) {
    const r = await (await fetch(MAIL + "/search?query=" + encodeURIComponent("to:" + email))).json();
    if (r.messages && r.messages.length) {
      const m = await (await fetch(MAIL + "/message/" + r.messages[0].ID)).json();
      const c = (m.Text || m.HTML || "").match(/\b(\d{6})\b/);
      if (c) return c[1];
    }
    await sleep(500);
  }
  return null;
}

async function registra(browser, nome, user, email, errori) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errori.push(nome + ": " + m.text()); });
  page.on("pageerror", (e) => errori.push(nome + ": " + e.message));
  page.on("response", async (r) => { if (r.status() >= 400 && r.url().includes(":54321")) errori.push(nome + ": HTTP " + r.status() + " " + r.request().method() + " " + r.url().replace(/^.*:54321/, "").slice(0, 140) + " " + (await r.text().catch(() => "")).slice(0, 160)); });
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} }); // guida passo passo spenta: la prova tutorial-locale.mjs la controlla
  await page.addInitScript(() => window.addEventListener("unhandledrejection", (e) => console.error("promessa fallita: " + (e.reason && (e.reason.stack || e.reason.message) || e.reason))));
  await page.goto(SITE);
  await page.waitForFunction(() => window.supabase && document.getElementById("btn-onl-register"));
  await page.evaluate(({ nome, user, email }) => {
    document.getElementById("auth-tab-register").click();
    document.getElementById("onl-name").value = nome;
    // il @nome nasce dal nome da giocatore: qui è lo stesso di `user`
    document.getElementById("onl-email").value = email;
    document.getElementById("btn-onl-register").click();
  }, { nome, user, email });
  const code = await codiceDa(email);
  ok(nome + ": codice email ricevuto (locale)", !!code);
  await page.evaluate((code) => {
    document.getElementById("onl-code").value = code;
    document.getElementById("btn-onl-verify").click();
  }, code);
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.includes("auth-token")), null, { timeout: 15000 });
  await sleep(2500);
  // appena iscritto: «Sei dentro!», qui si passa in Home
  await page.locator("#tut-actions button", { hasText: "Vai in Home" }).click({ timeout: 8000 }).catch(() => {});
  return { ctx, page };
}

// client Supabase nella pagina, con la sessione dell'utente loggato. Il codice di
// prova entra come <script> (permesso dalla CSP), non con eval (vietato).
const conSb = async (page, fn, arg) => {
  const nome = "__prova" + Math.random().toString(36).slice(2);
  await page.addScriptTag({ content: "window." + nome + " = async function(sb, me, arg){ " + fn + " };" });
  return page.evaluate(async ({ nome, arg }) => {
    const sb = window.supabase.createClient("http://127.0.0.1:54321", (document.documentElement.innerHTML.match(/SB_ANON = "(eyJ[^"]+)";\s*\n\s*}/) || [])[1]);
    const me = (await sb.auth.getUser()).data.user.id;
    try { return await window[nome](sb, me, arg); } finally { delete window[nome]; }
  }, { nome, arg });
};

const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: process.cwd(), stdio: "ignore" });
await sleep(1000);
const browser = await chromium.launch();
const errori = [];
try {
  const u1 = await registra(browser, "Uno" + run, "uno" + run, "uno" + run + "@test.local", errori);
  const u2 = await registra(browser, "Due" + run, "due" + run, "due" + run + "@test.local", errori);
  const id1 = await conSb(u1.page, "return me;");
  const id2 = await conSb(u2.page, "return me;");
  ok("accesso con codice per due utenti", !!id1 && !!id2 && id1 !== id2);
  ok("profilo creato con nome", await conSb(u1.page, "const r = await sb.from('profiles').select('display_name').eq('id', me).maybeSingle(); return !!(r.data && r.data.display_name);"));

  // Fascia d'età e provincia dal pannello del profilo
  await u1.page.evaluate(() => document.getElementById("acct-displayname").click()); await u1.page.waitForFunction(() => document.getElementById("profile-prov").options.length > 100);
  ok("il Profilo si apre con tutte le schede chiuse", await u1.page.evaluate(() => document.querySelectorAll("#profile-sections > .mode-card.open").length === 0));
  await u1.page.click("#profile-sections > .mode-card:first-child > .mode-head");
  await u1.page.selectOption("#profile-fascia", "10-13"); await sleep(1200); ok("fascia d'età salvata", /Fascia d'età salvata/.test(await u1.page.textContent("#profile-place-msg")));
  await u1.page.selectOption("#profile-prov", "Ravenna"); await sleep(1200); ok("provincia salvata", /Ravenna/.test(await u1.page.textContent("#profile-place-msg")));
  const priv = await conSb(u1.page, "const r = await sb.from('profiles_private').select('*').eq('id', me).maybeSingle(); return r.data;");
  ok("nella tabella privata: fascia, provincia, regione, niente età esatta né comune", priv && priv.fascia_eta === "10-13" && priv.provincia === "Ravenna" && priv.regione === "Emilia-Romagna" && !("eta" in priv) && !("citta" in priv), JSON.stringify(priv));
  await u1.page.reload(); await sleep(3000);
  await u1.page.evaluate(() => document.getElementById("acct-displayname").click()); await sleep(1500);
  const sum = await u1.page.textContent("#prof-sum-dati");
  ok("dopo ricarica il Profilo mostra fascia e provincia", /10–13 anni/.test(sum) && /Ravenna/.test(sum), sum);
  ok("dopo ricarica le scelte sono compilate", (await u1.page.inputValue("#profile-fascia")) === "10-13" && (await u1.page.inputValue("#profile-prov")) === "Ravenna");
  ok("l'altro utente NON vede età e provincia", await conSb(u2.page, "const r = await sb.from('profiles_private').select('*').eq('id', arg); return !r.data || r.data.length === 0;", id1));

  // Duello: crea, accetta; un terzo non può toccarlo
  const DECK = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
  const duel = await conSb(u2.page, "const r = await sb.from('duels').insert({ challenger_id: me, opponent_id: arg.u, challenger_name: 'Due', opponent_name: 'Uno', challenger_username: 'due', opponent_username: 'uno', deck_a: arg.d }).select(); return r.data && r.data[0] && r.data[0].id;", { u: id1, d: DECK });
  ok("sfida a duello creata", !!duel);
  ok("lo sfidato accetta il duello", await conSb(u1.page, "const r = await sb.from('duels').update({ status: 'in_corso', deck_b: arg.d }).eq('id', arg.id).select(); return !!(r.data && r.data.length && r.data[0].status === 'in_corso');", { id: duel, d: DECK }));
  ok("il browser non scrive la mossa direttamente", await conSb(u1.page, "await sb.from('duels').update({ move_b: { launch: 1 }, winner: me }).eq('id', arg); const r = await sb.from('duels').select('move_b, winner').eq('id', arg).single(); return r.data.move_b === null && r.data.winner === null;", duel));
  ok("lo sfidante non può fingersi un altro", await conSb(u2.page, "const r = await sb.from('duels').insert({ challenger_id: arg, opponent_id: me, challenger_name: 'x', opponent_name: 'y', challenger_username: 'x', opponent_username: 'y' }).select(); return !!r.error;", id1));

  // Canali in tempo reale privati (come li apre il gioco)
  const rtAscolto = u1.page.evaluate(async ({ duel, key }) => {
    const sb = window.supabase.createClient("http://127.0.0.1:54321", key);
    const esito = { stato: [], evento: false };
    await sb.auth.getSession(); await sb.realtime.setAuth();
    await new Promise((res) => {
      const ch = sb.channel("duels-prova", { config: { private: true } })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "duels", filter: "id=eq." + duel }, () => { esito.evento = true; })
        .subscribe((st) => { esito.stato.push(st); });
      setTimeout(res, 6000);
    });
    await sb.removeAllChannels();
    return esito;
  }, { duel, key: await u1.page.evaluate(() => (document.documentElement.innerHTML.match(/SB_ANON = "(eyJ[^"]+)";\s*\n\s*}/) || [])[1]) });
  await sleep(2500);
  await conSb(u2.page, "await sb.from('duels').update({ challenger_bey: 'attacco' }).eq('id', arg);", duel);
  const rt = await rtAscolto;
  ok("canale privato: chi ha fatto login entra", rt.stato.includes("SUBSCRIBED"), JSON.stringify(rt.stato));
  ok("canale privato: arriva l'aggiornamento del duello", rt.evento);
  const pres = await conSb(u1.page, `
    const ch = sb.channel("viewing-duel-" + arg, { config: { private: true, presence: { key: me } } });
    const r = await new Promise((res) => { ch.subscribe(async (st) => { if (st === "SUBSCRIBED") res(await ch.track({ user_id: me })); else if (st !== "CLOSED") res(st); }); setTimeout(() => res("timeout"), 6000); });
    await sb.removeChannel(ch); return r;`, duel);
  ok("presenza 'sta guardando' con login", pres === "ok", pres);
  const anon = await u1.page.evaluate(async () => {
    const key = (document.documentElement.innerHTML.match(/SB_ANON = "(eyJ[^"]+)";\s*\n\s*}/) || [])[1];
    const sb = window.supabase.createClient("http://127.0.0.1:54321", key, { auth: { persistSession: false, storageKey: "anonimo-prova" } });
    const st = await new Promise((res) => { sb.channel("viewing-duel-x", { config: { private: true, presence: { key: "finto" } } }).subscribe((s) => { if (s !== "CLOSED") res(s); }); setTimeout(() => res("timeout"), 6000); });
    await sb.removeAllChannels(); return st;
  });
  ok("senza login non si entra nei canali privati", anon !== "SUBSCRIBED", anon);

  // Una battle del duello giocata dall'interfaccia vera: ordine, Pronti, Lancia
  // Anello del lancio: durante il 3-2-1 il tocco è disattivato; al via si tocca lo schermo
  async function tappaAnello(page, incl = "sx", dir = "rovescio") {
    await page.waitForSelector("#ring-overlay.show", { timeout: 10000 });
    await page.waitForSelector("#ring-tatt.show", { timeout: 5000 });
    ok("anello: prima si sceglie la tattica, il tocco non vale", await page.evaluate(() => document.getElementById("ring-tap").disabled && document.getElementById("ring-num").textContent === ""));
    await page.click(`#ring-tatt button[data-incl="${incl}"][data-dir="${dir}"]`);
    await page.waitForFunction(() => /^[123]$/.test(document.getElementById("ring-num").textContent), null, { timeout: 3000 });
    ok("anello: durante il conto il tocco non vale", await page.evaluate(() => document.getElementById("ring-tap").disabled && /^[123]$/.test(document.getElementById("ring-num").textContent)));
    await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 10000 });
    await sleep(700);
    await page.click("#ring-tap", { position: { x: 30, y: 60 } });
    await page.waitForFunction(() => document.getElementById("ring-res").textContent !== "", null, { timeout: 5000 });
    await page.waitForSelector("#ring-overlay:not(.show)", { state: "attached", timeout: 5000 });
  }
  async function giocaDalSito(page) {
    await page.evaluate(() => document.getElementById("tab-sfide").click());
    await page.waitForSelector("#duel-mine .duel-open", { state: "attached", timeout: 15000 });
    await page.click("#duel-fold-live .mode-head");
    await page.click("#duel-mine .duel-open");
    await page.waitForSelector("#screen-online-duel .order-btn", { timeout: 15000 });
    for (let i = 0; i < 3; i++) await page.locator("#screen-online-duel .order-btn:not(.picked)").first().click();
    await page.locator("#screen-online-duel button.btn", { hasText: "Conferma" }).click();
  }
  async function lanciaDalSito(page) {
    await page.waitForSelector("#btn-duel-pronti", { state: "visible", timeout: 20000 });
    await page.click("#btn-duel-pronti");
    await tappaAnello(page);
  }
  await giocaDalSito(u1.page);
  await giocaDalSito(u2.page);
  await lanciaDalSito(u1.page);
  await sleep(1500);
  const prima = await conSb(u2.page, "const r = await sb.from('duels').select('move_b, orders_b').eq('id', arg).single(); return r.data;", duel);
  ok("dopo il lancio l'avversario vede solo 'lanciato', non il valore", JSON.stringify(prima.move_b) === '{"pronto":true}' && prima.orders_b.every((o) => o === true), JSON.stringify(prima));
  await lanciaDalSito(u2.page);
  let dopo = null;
  for (let i = 0; i < 20 && !(dopo && dopo.battles.length); i++) { await sleep(500); dopo = await conSb(u1.page, "const r = await sb.from('duels').select('battles, score_a, score_b').eq('id', arg).single(); return r.data;", duel); }
  const lA = dopo && dopo.battles[0] && dopo.battles[0].launch_a, lB = dopo && dopo.battles[0] && dopo.battles[0].launch_b;
  ok("la tattica scelta nel sito arriva al server", lA && lB && lA.incl === "sx" && lA.dir === "rovescio" && lB.incl === "sx" && lB.dir === "rovescio" && dopo.battles[0].urti === 1,
    JSON.stringify({ lA, lB }));
  ok("battle risolta dal server dopo i due lanci", dopo && dopo.battles.length === 1 && (dopo.score_a + dopo.score_b) === (dopo.battles[0].finish ? dopo.battles[0].finish.pts : 0) * (dopo.battles[0].winner ? 1 : 0), JSON.stringify(dopo && { n: dopo.battles.length, a: dopo.score_a, b: dopo.score_b }));
  await sleep(2500);
  const scherm = async (page) => page.evaluate(() => (document.querySelector(".screen.active") || {}).id);
  ok("chi lancia per secondo vede lo scontro", (await scherm(u2.page)) === "screen-battle", await scherm(u2.page));
  ok("l'altro giocatore vede lo scontro senza ricaricare", (await scherm(u1.page)) === "screen-battle", await scherm(u1.page));

  // Club: crea, invita, entra, esce
  const club = await conSb(u1.page, "const r = await sb.from('clubs').insert({ name: 'Club prova', owner_id: me }).select(); const c = r.data && r.data[0]; if (c) await sb.from('club_members').insert({ club_id: c.id, profile_id: me, role: 'owner' }); return c && c.id;");
  ok("club creato", !!club);
  ok("intruso non entra senza invito", await conSb(u2.page, "const r = await sb.from('club_members').insert({ club_id: arg, profile_id: me }).select(); return !!r.error;", club));
  ok("invito al club inviato", await conSb(u1.page, "const r = await sb.from('club_invites').insert({ club_id: arg.c, from_profile: me, to_profile: arg.u }).select(); return !!(r.data && r.data.length);", { c: club, u: id2 }));
  ok("invitato entra nel club", await conSb(u2.page, "const r = await sb.from('club_members').insert({ club_id: arg, profile_id: me }).select(); return !!(r.data && r.data.length);", club));
  ok("membro non può cancellare il club", await conSb(u2.page, "const r = await sb.from('clubs').delete().eq('id', arg).select(); return !r.data || r.data.length === 0;", club));
  ok("membro esce dal club", await conSb(u2.page, "const r = await sb.from('club_members').delete().eq('club_id', arg).eq('profile_id', me).select(); return !!(r.data && r.data.length);", club));

  // Torneo: crea, iscrizione, avvio
  const torneo = await conSb(u1.page, "const r = await sb.from('tournaments').insert({ code: 'P' + Date.now().toString(36).slice(-5).toUpperCase(), name: 'Torneo prova', organizer: me }).select(); const t = r.data && r.data[0]; if (t) await sb.from('tournament_players').insert({ tournament_id: t.id, profile_id: me, display_name: 'Uno', bey_type: 'attacco' }); return t && t.id;");
  ok("torneo creato", !!torneo);
  ok("secondo giocatore si iscrive", await conSb(u2.page, "const r = await sb.from('tournament_players').insert({ tournament_id: arg, profile_id: me, display_name: 'Due', bey_type: 'attacco' }).select(); return !!(r.data && r.data.length);", torneo));
  ok("torneo avviato", await conSb(u1.page, "const r = await sb.from('tournaments').update({ status: 'svizzera', current_round: 1 }).eq('id', arg).select(); return !!(r.data && r.data.length);", torneo));
  const partita = await conSb(u1.page, "const r = await sb.from('matches').insert({ tournament_id: arg.t, phase: 'svizzera', round: 1, player_a: me, player_b: arg.b }).select(); return r.data && r.data[0] && r.data[0].id;", { t: torneo, b: id2 });
  ok("partita del turno creata", !!partita);
  await conSb(u1.page, "await sb.from('matches').update({ deck_a: arg.d }).eq('id', arg.id);", { id: partita, d: DECK });
  await conSb(u2.page, "await sb.from('matches').update({ deck_b: arg.d }).eq('id', arg.id);", { id: partita, d: DECK });
  // Una battle della partita giocata dall'interfaccia vera
  async function apriPartita(page) {
    await page.reload(); await sleep(3000);
    await page.evaluate(() => document.getElementById("card-waiting-head").click());
    await page.waitForSelector("#waiting-matches .duel-open", { timeout: 15000 });
    await page.click("#waiting-matches .duel-open");
    await page.waitForSelector("#screen-online-match .order-btn", { timeout: 15000 }).catch(async (e) => {
      console.log("DEBUG partite visibili:", JSON.stringify(await conSb(page, "const r = await sb.from('matches').select('id,tournament_id,status,player_a,player_b').or('player_a.eq.' + me + ',player_b.eq.' + me); return [r.error, r.data, me];")));
      throw new Error("schermata partita: " + (await page.evaluate(() => (document.querySelector(".screen.active") || {}).id + " | " + (document.querySelector(".screen.active") || {}).innerText.slice(0, 3000) + " || MATCH: " + document.getElementById("screen-online-match").innerText.slice(0, 600))));
    });
    for (let i = 0; i < 3; i++) await page.locator("#screen-online-match .order-btn:not(.picked)").first().click();
    await page.locator("#screen-online-match button.btn", { hasText: "Conferma" }).click();
  }
  async function lanciaPartita(page) {
    await page.waitForSelector("#btn-onl-pronti", { state: "visible", timeout: 20000 });
    await page.click("#btn-onl-pronti");
    await tappaAnello(page);
  }
  await apriPartita(u1.page);
  await apriPartita(u2.page);
  await lanciaPartita(u1.page);
  await sleep(1500);
  await lanciaPartita(u2.page);
  let mDopo = null;
  for (let i = 0; i < 20 && !(mDopo && mDopo.battles.length); i++) { await sleep(500); mDopo = await conSb(u2.page, "const r = await sb.from('matches').select('battles, status').eq('id', arg).single(); return r.data;", partita); }
  ok("partita di torneo: battle risolta dal server", mDopo && mDopo.battles.length === 1 && mDopo.status === "in_corso", JSON.stringify(mDopo && { n: mDopo.battles.length, s: mDopo.status }));
  await sleep(2500);
  ok("partita di torneo: entrambi vedono lo scontro", (await scherm(u1.page)) === "screen-battle" && (await scherm(u2.page)) === "screen-battle",
    (await scherm(u1.page)) + " / " + (await scherm(u2.page)));

  // CSP: il gioco non può mandare dati a siti estranei; le pagine statiche si aprono senza errori
  ok("CSP: la pagina non contatta altri domini", await u1.page.evaluate(async () => { try { await fetch("https://example.com/x"); return false; } catch (e) { return true; } }));
  for (const pag of ["inizia.html", "wiki.html"]) {
    const p2 = await u1.ctx.newPage(); const err2 = [];
    p2.on("console", (m) => { if (m.type() === "error") err2.push(m.text()); });
    await p2.goto(SITE.replace("index.html", pag)); await sleep(800);
    ok("CSP: " + pag + " si apre senza errori", err2.length === 0, err2.join(" | "));
    await p2.close();
  }

  // Esclusi: messaggi generici del browser (dettagliati dalle righe HTTP), il 409 preesistente
  // della doppia creazione del profilo all'accesso, e il 403 atteso dal test "fingersi un altro".
  const gravi = errori.filter((e) => !/favicon|Failed to load resource/i.test(e)
    && !/HTTP 409 POST \/rest\/v1\/profiles.*profiles_pkey/.test(e)
    && !/HTTP 403 POST \/rest\/v1\/(duels|club_members)/.test(e)
    && !/example\.com/.test(e));
  ok("nessun errore JavaScript nella pagina", gravi.length === 0, gravi.slice(0, 5).join(" | "));
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message);
  if (errori.length) console.log("Errori nella pagina:\n" + errori.filter((x) => !/409/.test(x)).slice(0, 8).join("\n"));
} finally {
  await browser.close();
  server.kill();
}
console.log(pass + " passati, " + fail + " falliti");
process.exit(fail ? 1 : 0);
