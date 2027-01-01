// Turni da 15 minuti (torneo in una sera): server e schermate. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/turni-brevi.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, funzione, utente, iscrivi, torneoDi, codice, sleep, apriSito, comePrima, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], URL_ = "http://127.0.0.1:8767/index.html";
const min = (m) => new Date(Date.now() + m * 60e3).toISOString();
const U = []; for (const n of ["Ada", "Bea", "Ciro", "Dino"]) U.push(await utente(n));
await comePrima(...U);
const [org, b, c, d] = U;
for (const u of U) await patch("profiles?id=eq." + u.id, { deck: DECK });
const crea = (x) => post("tournaments", { code: codice(), name: "Una sera", organizer: org.id, max_players: 8, ...x }, org.tok);
const segreto = (await rest("sveglia?id=eq.1")).data[0].segreto;
const sveglia = () => funzione("torneo", { azione: "sveglia" }, null, { "x-sveglia": segreto });
const partite = async (t) => (await rest(`matches?tournament_id=eq.${t.id}&order=created_at`)).data;

ok("solo 15 minuti: 5 no", (await crea({ minuti_turno: 5 })).status >= 400);
ok("minuti e giorni insieme: no", (await crea({ minuti_turno: 15, ore_turno: 24 })).status >= 400);
const w = (await crea({ minuti_turno: 15, iscrizioni_fino: min(10), inizio_il: min(40) })).data[0];
ok("creato con 15 minuti", w?.minuti_turno === 15 && w.ore_turno === null, w);
await patch("tournaments?id=eq." + w.id, { minuti_turno: null }, org.tok);
ok("dal browser il tempo non si cambia dopo", (await torneoDi(w.id)).minuti_turno === 15);
for (const u of U) await iscrivi(w, u);
await sveglia(); ok("40 minuti prima: nessun avviso «si comincia»", !(await torneoDi(w.id)).avvisi.adesso);
await patch("tournaments?id=eq." + w.id, { iscrizioni_fino: min(-1), inizio_il: min(12) });
await sveglia(); ok("12 minuti prima: avviso segnato", !!(await torneoDi(w.id)).avvisi.adesso);
await patch("tournaments?id=eq." + w.id, { inizio_il: min(-0.1) });
await sveglia(); let t = await torneoDi(w.id);
ok("parte, e il turno si chiude dopo 15 minuti", t.status === "svizzera" && Math.abs(new Date(t.turno_scade) - Date.now() - 15 * 60e3) < 30e3, t);
await sveglia(); t = await torneoDi(w.id); ok("appena partito: nessun promemoria", !t.avvisi.promemoria_svizzera_1);
await patch("tournaments?id=eq." + w.id, { turno_scade: min(4) });
await sveglia(); t = await torneoDi(w.id); ok("a 4 minuti dalla fine: promemoria, turno ancora aperto", !!t.avvisi.promemoria_svizzera_1 && t.current_round === 1);
// Finite tutte le partite prima del tempo: si va avanti subito
for (const m of await partite(w)) await patch("matches?id=eq." + m.id, { status: "finito", winner: m.player_a, score_a: 4, score_b: 1 });
await funzione("torneo", { azione: "avanza", id: w.id }, b.tok); t = await torneoDi(w.id);
ok("partite finite: turno 2 senza aspettare, con altri 15 minuti", t.current_round === 2 && new Date(t.turno_scade) - Date.now() > 14 * 60e3, t);
// Chi manca non blocca: il tempo scade e avanza chi è collegato (senza aspettare la sveglia)
let giri = 0;
while ((t = await torneoDi(w.id)).status !== "finito" && giri++ < 8) {
  await patch("tournaments?id=eq." + w.id, { turno_scade: min(-0.1) });
  await funzione("torneo", { azione: "avanza", id: w.id }, b.tok);
}
ok("arriva alla fine in 5 turni in tutto (75 minuti al massimo)", t.status === "finito" && giri === 4, [t.status, giri]);

// Schermate
const server = spawn("python3", ["-m", "http.server", "8767", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(800);
const browser = await chromium.launch(), errori = [];
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); };
const largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  const a = await apriSito(browser, URL_, org, errori);
  await a.evaluate(() => document.getElementById("btn-onl-create-go").click());
  await a.waitForSelector("#onl-turn", { state: "visible" });
  await a.fill("#onl-tourney-name", "Torneo in una sera");
  await a.selectOption("#onl-who", "tutti");
  await a.selectOption("#onl-turn", "m15"); await a.selectOption("#onl-when", "data");
  ok("la data non cambia i 15 minuti scelti", (await a.inputValue("#onl-turn")) === "m15");
  ok("modulo dentro lo schermo", await largo(a)); await a.locator("#onl-turn").scrollIntoViewIfNeeded(); await foto(a, "1-modulo");
  await a.click("#btn-onl-create"); await sleep(1500);
  if (await a.isVisible("#screen-deck.active")) await a.locator("#screen-deck button.btn:visible").first().click();
  await a.waitForSelector("#screen-online-room.active", { timeout: 15000 }); await sleep(1500);
  const n = (await rest(`tournaments?organizer=eq.${org.id}&name=eq.Torneo in una sera`)).data[0];
  ok("dal gioco: salvato con 15 minuti", n?.minuti_turno === 15 && n.ore_turno === null, n);
  ok("la sala dice 15 minuti", /15 minuti/.test(await a.textContent("#screen-online-room"))); await foto(a, "2-sala");
  const wa = decodeURIComponent(await a.evaluate(() => (document.querySelector("#screen-online-room a[href*='wa.me']") || {}).href || ""));
  ok("l'invito WhatsApp dice che si gioca di seguito", /tutto di seguito: 15 minuti a turno/.test(wa), wa);
  for (const u of [b, c, d]) await iscrivi(n, u);
  await patch("tournaments?id=eq." + n.id, { iscrizioni_fino: min(-1), inizio_il: min(-0.1) }); await sveglia();
  await a.reload(); await sleep(2500); await a.goto(URL_ + "?apri=tornei"); await sleep(3000);
  ok("torneo partito, nessuna schermata larga", (await torneoDi(n.id)).status === "svizzera" && await largo(a)); await foto(a, "3-partito");
  ok("nessun errore nella pagina", errori.length === 0, errori);
} finally { await browser.close(); server.kill(); }
fine();
