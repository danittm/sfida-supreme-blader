// Obiettivo di club e sfida tra club nel sito, SOLO copia locale. Foto a 375 px se si passa una cartella.
// Le sfide si lanciano e si accettano da lunedì a mercoledì: negli altri giorni la prova mette la sfida già accettata.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/club-settimana-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, utente, sleep, apriSito, DECK, comePrima } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8783/index.html";
const foto = (p, n) => FOTO ? p.screenshot({ path: FOTO + "/" + n + ".png" }) : null;
const [ana, bru, cri, est] = [await utente("Ana"), await utente("Bru"), await utente("Cri"), await utente("Est")];
await comePrima(ana, bru, cri, est);
const n1 = "Orbite " + ana.id.slice(0, 4), n2 = "Stelle " + cri.id.slice(0, 4);
const c1 = (await post("clubs", { name: n1, owner_id: ana.id })).data[0], c2 = (await post("clubs", { name: n2, owner_id: cri.id })).data[0];
await post("club_members", [{ club_id: c1.id, profile_id: ana.id, role: "owner" }, { club_id: c1.id, profile_id: bru.id, role: "member" }, { club_id: c2.id, profile_id: cri.id, role: "owner" }]);
const vinci = (w) => post("duels", { challenger_id: w.id, opponent_id: est.id, challenger_name: w.nome, opponent_name: est.nome, challenger_username: "w", opponent_username: "e", deck_a: DECK, deck_b: DECK, status: "finito", winner: w.id, score_a: 4, score_b: 1, target: 4 });
for (let i = 0; i < 4; i++) await vinci(bru);
for (let i = 0; i < 2; i++) await vinci(ana);
const lunedi = (await rest("rpc/settimana_inizio", { method: "POST", body: "{}" })).data, presto = Date.now() < Date.parse(lunedi) + 3 * 864e5;
const apriClub = async (pg, nome) => { await pg.click("#tab-club"); await sleep(1200); await pg.click('#screen-clubs [data-seg="ccard-mine"]'); await sleep(400); await pg.locator("#club-list .prow", { hasText: nome }).click(); await sleep(2200); };
const server = spawn("python3", ["-m", "http.server", "8783", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch(), errori = [];
await sleep(800);
try {
  const p = await apriSito(browser, SITO, ana, errori);
  await apriClub(p, n1);
  const ob = await p.textContent("#cs-obiettivo").catch(() => "");
  ok("obiettivo: 6 vittorie su 10", /6 vittorie su 10/.test(ob), ob);
  ok("vittorie a testa", /Bru-\w+ 4/.test(ob) && /Tu 2/.test(ob), ob);
  ok("dentro lo schermo", await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  if (presto) {
    await p.click("#cs-apri-lista"); await sleep(1200);
    await p.fill("#cs-cerca", n2.slice(0, 9)); await sleep(300);
    await foto(p, "c2-sfida-un-club");
    await p.locator("#cs-righe .prow", { hasText: n2 }).locator("button").click(); await sleep(1500);
    ok("sfida lanciata: si aspetta l'altro proprietario", /aspettiamo/.test(await p.textContent("#cs-sfida")));
    const q = await apriSito(browser, SITO, cri, errori); await apriClub(q, n2);
    await q.click("[data-cs-rispondi=si]"); await sleep(1500);
    ok("il proprietario sfidato accetta", /contro/.test(await q.textContent("#cs-sfida")));
  } else {
    ok("da giovedì niente pulsante «Sfida un club»", !(await p.isVisible("#cs-apri-lista")));
    await post("club_sfide", { club_a: c1.id, club_b: c2.id, settimana: lunedi, stato: "accettata" });
  }
  for (let i = 0; i < 3; i++) await vinci(bru);
  await vinci(ana);
  await apriClub(p, n1);
  const sf = await p.textContent("#cs-sfida");
  ok("sfida: noi 8 (Bru conta al massimo 5) contro 0", /Noi\s*8/.test(sf) && /contro/.test(sf), sf);
  const ob2 = await p.textContent("#cs-obiettivo");
  ok("obiettivo raggiunto: nastro anche a me", /10 vittorie su 10/.test(ob2) && /Club in orbita/.test(ob2) && /anche tu/.test(ob2), ob2);
  await p.evaluate(() => scrollTo(0, 0)); await sleep(300); await foto(p, "c1-club");
  // estraneo: non vede nulla
  const e = await apriSito(browser, SITO, est, errori);
  await e.evaluate((id) => openClub(id), c1.id).catch(() => {}); await sleep(2000);
  ok("estraneo NON vede obiettivo e sfida", (await e.locator("#cs-obiettivo").count()) === 0);
  await p.emulateMedia({ colorScheme: "dark" }); await sleep(600); await foto(p, "c3-club-scuro");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { server.kill(); await browser.close(); }
fine();
