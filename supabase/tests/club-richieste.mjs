// Club: invito già in sospeso (il pulsante non resta bloccato), «Scopri» con
// richiesta di accesso e risposta del proprietario, lista dei Custodi da
// sfidare. SOLO copia locale.
// Uso: PW_DIR=… node supabase/tests/club-richieste.mjs   (foto in $FOTO, se indicata)
import { spawn } from "child_process";
import { createRequire } from "module";
import { ok, fine, sleep, post, patch, rest, utente, apriSito, DECK, run, comePrima } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR + "/")("playwright");
const URL_ = "http://127.0.0.1:8776/index.html", errori = [];
const srv = spawn("python3", ["-m", "http.server", "8776", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(900);
const foto = async (p, n) => { if (process.env.FOTO) { await sleep(900); await p.screenshot({ path: `${process.env.FOTO}/${n}.png` }); } };
const apriClub = async (pg, nome) => { await pg.click("#tab-club"); await sleep(1200); await pg.click('#screen-clubs [data-seg="ccard-mine"]'); await sleep(400); await pg.locator("#club-list .prow", { hasText: nome }).click(); await sleep(2000); };
const browser = await chromium.launch();
const club = [];
try {
  const capo = await utente("Capo"), ospite = await utente("Ospite"), terzo = await utente("Terzo");
  await comePrima(capo, ospite, terzo); // Club aperti: dal 23/12 i nuovi li sbloccano giocando
  await patch("profiles?id=eq." + ospite.id, { deck: DECK });
  const c = (await post("clubs", { name: "Club Prova " + capo.nome, owner_id: capo.id }, capo.tok)).data[0]; club.push(c);
  await post("club_members", { club_id: c.id, profile_id: capo.id, role: "owner" }, capo.tok);

  // Regole nel database
  const r1 = await post("club_richieste", { club_id: c.id, profile_id: capo.id }, ospite.tok);
  ok("non si chiede a nome di un altro", r1.status >= 400);
  const r2 = await post("club_richieste", { club_id: c.id, profile_id: capo.id }, capo.tok);
  ok("chi è già nel club non chiede di entrare", r2.status >= 400);
  const rq = await post("club_richieste", { club_id: c.id, profile_id: terzo.id }, terzo.tok);
  ok("un Custode chiede di entrare", rq.status === 201);
  ok("un altro Custode non vede la richiesta", !(await rest("club_richieste?club_id=eq." + c.id, {}, ospite.tok)).data.length);
  ok("il proprietario la vede", (await rest("club_richieste?club_id=eq." + c.id, {}, capo.tok)).data.length === 1);
  const furbo = await rest("rpc/club_accetta_richiesta", { method: "POST", body: JSON.stringify({ p_id: rq.data[0].id }) }, terzo.tok);
  ok("solo il proprietario accetta", furbo.data && /proprietario/.test(furbo.data));
  const si = await rest("rpc/club_accetta_richiesta", { method: "POST", body: JSON.stringify({ p_id: rq.data[0].id }) }, capo.tok);
  ok("il proprietario accetta: entra nel club", si.status === 200 && si.data === null && (await rest(`club_members?club_id=eq.${c.id}&profile_id=eq.${terzo.id}`)).data.length === 1);

  // 1. Invito già in sospeso: il pulsante torna normale
  await post("club_invites", { club_id: c.id, from_profile: capo.id, to_profile: ospite.id, status: "pending" }, capo.tok);
  const p = await apriSito(browser, URL_, capo, errori);
  await apriClub(p, c.name);
  await p.evaluate(() => { const m = document.querySelector("#club-grid .mode-card"); if (!m.classList.contains("open")) m.querySelector(".mode-head").click(); });
  await p.fill("#club-invite-username", ospite.nome.slice(0, 6)); await sleep(1200);
  await p.locator(".psearch-item", { hasText: ospite.nome }).first().click();
  await p.click("#btn-club-invite-send"); await sleep(1500);
  const bt = await p.evaluate(() => { const b = document.getElementById("btn-club-invite-send"); return { t: b.textContent, d: b.disabled, m: document.getElementById("club-invite-msg").textContent }; });
  ok("invito già in sospeso: pulsante di nuovo «Invita nel club»", bt.t === "Invita nel club" && !bt.d, bt);
  ok("e lo spiega", /già un invito in sospeso/.test(bt.m), bt.m);
  await p.context().close();

  // 2. Scopri: l'ospite chiede di entrare, il proprietario accetta dalla pagina del club
  const o = await apriSito(browser, URL_, ospite, errori);
  await o.click("#tab-club"); await sleep(800);
  await o.click('#screen-clubs [data-seg="ccard-scopri"]'); await sleep(1500);
  const riga = o.locator("#club-scopri .prow", { hasText: c.name });
  ok("Scopri: il club compare", await riga.count() === 1);
  await foto(o, "c-scopri");
  await riga.locator("button").click(); await sleep(1500);
  ok("richiesta mandata", (await rest(`club_richieste?club_id=eq.${c.id}&profile_id=eq.${ospite.id}`)).data.length === 1);
  ok("il pulsante diventa «Ritira»", (await o.locator("#club-scopri .prow", { hasText: c.name }).locator("button").textContent()) === "Ritira");

  const k = await apriSito(browser, URL_, capo, errori);
  ok("il proprietario vede il numero sulla barra", (await k.textContent("#bar-count-club")) !== "0", await k.textContent("#bar-count-club"));
  await apriClub(k, c.name);
  await k.evaluate(() => { const m = document.querySelector("#club-grid .mode-card"); if (!m.classList.contains("open")) m.querySelector(".mode-head").click(); });
  await foto(k, "c-richiesta");
  ok("richiesta nella pagina del club", await k.locator("#club-richieste .setup-card", { hasText: ospite.nome }).count() === 1);
  await k.locator("#club-richieste button", { hasText: "Accetta" }).click(); await sleep(2500);
  ok("accettata: l'ospite è nel club", (await rest(`club_members?club_id=eq.${c.id}&profile_id=eq.${ospite.id}`)).data.length === 1);
  ok("e la richiesta sparisce", !(await rest(`club_richieste?club_id=eq.${c.id}`)).data.length);
  ok("anche l'invito in sospeso si chiude", !(await rest(`club_invites?club_id=eq.${c.id}&to_profile=eq.${ospite.id}&status=eq.pending`)).data.length);

  // 3. Lista dei Custodi da sfidare
  await o.click("#tab-sfide"); await sleep(1200);
  // Dalla pila di Sfide: la lista dei Custodi sta in Nuova sfida › Sfida un giocatore
  await o.evaluate(() => { const c = [...document.querySelectorAll("#duel-folds .mode-card")].find((x) => !x.hidden && x.querySelector("#ns-giocatore")); if (c && !c.classList.contains("open")) c.querySelector(".mode-head").click(); }); await sleep(500);
  await o.click("#duel-players-fold .fold-head"); await sleep(1800);
  const n = await o.locator("#duel-players .prow").count();
  ok("lista dei Custodi da sfidare", n > 1, n);
  ok("dentro ci sono anche i bot", await o.locator("#duel-players .prow", { hasText: "@leo_spin" }).count() === 1);
  ok("non c'è chi guarda", !(await o.locator("#duel-players .prow", { hasText: "@ospite" + run }).count()));
  await foto(o, "c-lista");
  await o.locator("#duel-players .prow", { hasText: "@capo" + run }).locator("button").click(); await sleep(2000);
  ok("«Sfida» dalla lista manda la sfida", (await rest(`duels?challenger_id=eq.${ospite.id}&opponent_id=eq.${capo.id}`)).data.length === 1, await o.textContent("#duel-msg"));
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 3));
} finally {
  for (const c of club) await rest("clubs?id=eq." + c.id, { method: "DELETE" });
  await browser.close(); srv.kill();
}
fine();
