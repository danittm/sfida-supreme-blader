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
  await page.goto(SITE);
  await page.waitForFunction(() => window.supabase && document.getElementById("btn-onl-register"));
  await page.evaluate(({ nome, user, email }) => {
    document.getElementById("auth-tab-register").click();
    document.getElementById("onl-name").value = nome;
    document.getElementById("onl-username").value = user;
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
  return { ctx, page };
}

// client Supabase nella pagina, con la sessione dell'utente loggato
const conSb = (page, fn, arg) => page.evaluate(async ({ src, arg }) => {
  const sb = window.supabase.createClient("http://127.0.0.1:54321", (document.documentElement.innerHTML.match(/SB_ANON = "(eyJ[^"]+)";\s*\n\s*}/) || [])[1]);
  const me = (await sb.auth.getUser()).data.user.id;
  return await (new Function("sb", "me", "arg", "return (async () => {" + src + "})()"))(sb, me, arg);
}, { src: fn, arg });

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

  // Età e comune dal pannello del profilo (codice vero del gioco)
  await u1.page.evaluate(() => { document.getElementById("profile-eta-input").value = "12"; document.getElementById("btn-profile-eta-save").click(); });
  await sleep(1500);
  ok("età salvata dal profilo", /Età salvata: 12/.test(await u1.page.textContent("#profile-place-msg")), await u1.page.textContent("#profile-place-msg"));
  await u1.page.evaluate(() => { const i = document.getElementById("profile-city-input"); i.value = "Ravenna"; i.dispatchEvent(new Event("focus")); i.dispatchEvent(new Event("input")); });
  await u1.page.waitForSelector(".comuni-item:not([disabled])", { state: "attached", timeout: 10000 }).catch(() => {});
  await u1.page.evaluate(() => { const b = [...document.querySelectorAll("button.comuni-item")].find((x) => /Ravenna/.test(x.textContent)); if (b) b.click(); });
  await sleep(1500);
  ok("comune salvato dal profilo", /Ravenna/.test(await u1.page.textContent("#profile-place-msg")), await u1.page.textContent("#profile-place-msg"));
  const priv = await conSb(u1.page, "const r = await sb.from('profiles_private').select('eta, citta').eq('id', me).maybeSingle(); return r.data;");
  ok("età e comune nella tabella privata", priv && priv.eta === 12 && priv.citta === "Ravenna", JSON.stringify(priv));
  await u1.page.reload(); await sleep(3000);
  await u1.page.evaluate(() => document.getElementById("acct-displayname").click()); await sleep(1500);
  const sum = await u1.page.textContent("#prof-sum-dati");
  ok("dopo ricarica il Profilo mostra età e comune", /12 anni/.test(sum) && /Ravenna/.test(sum), sum);
  ok("dopo ricarica il campo età è compilato", (await u1.page.inputValue("#profile-eta-input")) === "12");
  ok("l'altro utente NON vede età e comune", await conSb(u2.page, "const r = await sb.from('profiles_private').select('*').eq('id', arg); return !r.data || r.data.length === 0;", id1));

  // Duello: crea, accetta, mossa; un terzo non può toccarlo
  const duel = await conSb(u2.page, "const r = await sb.from('duels').insert({ challenger_id: me, opponent_id: arg, challenger_name: 'Due', opponent_name: 'Uno', challenger_username: 'due', opponent_username: 'uno' }).select(); return r.data && r.data[0] && r.data[0].id;", id1);
  ok("sfida a duello creata", !!duel);
  ok("lo sfidato accetta il duello", await conSb(u1.page, "const r = await sb.from('duels').update({ status: 'in_corso' }).eq('id', arg).select(); return !!(r.data && r.data.length);", duel));
  ok("lo sfidato registra la mossa", await conSb(u1.page, "const r = await sb.from('duels').update({ move_b: { launch: 0.8 } }).eq('id', arg).select(); return !!(r.data && r.data.length);", duel));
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
  await conSb(u2.page, "await sb.from('duels').update({ move_a: { launch: 0.6 } }).eq('id', arg);", duel);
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

  // Club: crea, invita, entra, esce
  const club = await conSb(u1.page, "const r = await sb.from('clubs').insert({ name: 'Club prova', owner_id: me }).select(); const c = r.data && r.data[0]; if (c) await sb.from('club_members').insert({ club_id: c.id, profile_id: me, role: 'owner' }); return c && c.id;");
  ok("club creato", !!club);
  ok("intruso non entra senza invito", await conSb(u2.page, "const r = await sb.from('club_members').insert({ club_id: arg, profile_id: me }).select(); return !!r.error;", club));
  ok("invito al club inviato", await conSb(u1.page, "const r = await sb.from('club_invites').insert({ club_id: arg.c, from_profile: me, to_profile: arg.u }).select(); return !!(r.data && r.data.length);", { c: club, u: id2 }));
  ok("invitato entra nel club", await conSb(u2.page, "const r = await sb.from('club_members').insert({ club_id: arg, profile_id: me }).select(); return !!(r.data && r.data.length);", club));
  ok("membro non può cancellare il club", await conSb(u2.page, "const r = await sb.from('clubs').delete().eq('id', arg).select(); return !r.data || r.data.length === 0;", club));
  ok("membro esce dal club", await conSb(u2.page, "const r = await sb.from('club_members').delete().eq('club_id', arg).eq('profile_id', me).select(); return !!(r.data && r.data.length);", club));

  // Torneo: crea, iscrizione, avvio
  const torneo = await conSb(u1.page, "const r = await sb.from('tournaments').insert({ code: 'P' + Date.now().toString(36).slice(-5).toUpperCase(), name: 'Torneo prova', organizer: me }).select(); const t = r.data && r.data[0]; if (t) await sb.from('tournament_players').insert({ tournament_id: t.id, profile_id: me, display_name: 'Uno' }); return t && t.id;");
  ok("torneo creato", !!torneo);
  ok("secondo giocatore si iscrive", await conSb(u2.page, "const r = await sb.from('tournament_players').insert({ tournament_id: arg, profile_id: me, display_name: 'Due' }).select(); return !!(r.data && r.data.length);", torneo));
  ok("torneo avviato", await conSb(u1.page, "const r = await sb.from('tournaments').update({ status: 'svizzera', current_round: 1 }).eq('id', arg).select(); return !!(r.data && r.data.length);", torneo));
  ok("partita del turno creata", await conSb(u2.page, "const r = await sb.from('matches').insert({ tournament_id: arg.t, player_a: arg.a, player_b: me }).select(); return !!(r.data && r.data.length);", { t: torneo, a: id1 }));

  // Esclusi: messaggi generici del browser (dettagliati dalle righe HTTP), il 409 preesistente
  // della doppia creazione del profilo all'accesso, e il 403 atteso dal test "fingersi un altro".
  const gravi = errori.filter((e) => !/favicon|Failed to load resource/i.test(e)
    && !/HTTP 409 POST \/rest\/v1\/profiles.*profiles_pkey/.test(e)
    && !/HTTP 403 POST \/rest\/v1\/(duels|club_members)/.test(e));
  ok("nessun errore JavaScript nella pagina", gravi.length === 0, gravi.slice(0, 5).join(" | "));
} catch (e) {
  fail++; console.log("FAIL eccezione: " + e.message);
} finally {
  await browser.close();
  server.kill();
}
console.log(pass + " passati, " + fail + " falliti");
process.exit(fail ? 1 : 0);
