// Una schermata per pagina (richiesta di Daniele del 30/12), SOLO copia locale: a misura di iPhone 12 aperto
// dall'icona (390×797 sotto la barra di stato, 34 px liberi in basso) le pagine principali non scorrono.
// Gli elenchi che crescono (tornei, club, mappa del cielo) possono scorrere: qui si provano con poche righe.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/una-schermata.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, patch, post, utente, sleep, apriSito, DECK, comePrima } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], SITO = "http://127.0.0.1:8797/index.html", errori = [];
const server = spawn("python3", ["-m", "http.server", "8797", "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch();
await sleep(800);
const misura = async (p) => { await p.setViewportSize({ width: 390, height: 797 });
  await (await p.context().newCDPSession(p)).send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: 34 } }); await sleep(300); };
let n = 0;
const intera = async (p, nome) => { await p.evaluate(() => scrollTo(0, 0)); await sleep(400);
  const m = await p.evaluate(() => ({ scorre: document.documentElement.scrollHeight - innerHeight, largo: document.documentElement.scrollWidth - innerWidth }));
  ok(nome + ": tutto in una schermata", m.scorre <= 0 && m.largo <= 0, m);
  if (FOTO) await p.screenshot({ path: `${FOTO}/${String(++n).padStart(2, "0")}.png` }); };
async function ospite() {
  const u = await utente("Cod"), ctx = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 797 },
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" }), p = await ctx.newPage();
  p.on("pageerror", (e) => errori.push(e.message)); await p.addInitScript(() => localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })));
  await p.goto(SITO); await p.waitForFunction(() => window.supabase); await misura(p); await sleep(500);
  await intera(p, "Accedi"); await p.click("#auth-tab-register"); await intera(p, "Crea un account"); await p.click("#auth-tab-login");
  await p.fill("#onl-email-login", u.email); await p.click("#btn-onl-send"); await p.waitForSelector("#onl-code-step", { state: "visible" });
  await intera(p, "Codice dall'email");
  ok("codice: si vedono solo i passi del codice, con l'email", !(await p.isVisible("#btn-onl-send")) && !(await p.isVisible("#btn-guest-subito")) && (await p.textContent("#onl-code-a")) === u.email);
  ok("codice: su telefono la casella non si seleziona da sola", await p.evaluate(() => document.activeElement.id !== "onl-code"));
  ok("codice: la casella resta sopra la tastiera", (await p.locator("#onl-code").boundingBox()).y < 330);
  ok("codice: «Incolla» solo su Android", !(await p.isVisible("#btn-onl-incolla")));
  await p.fill("#onl-code", "123456"); await sleep(300); if (await p.isEnabled("#btn-onl-verify")) await p.click("#btn-onl-verify");
  await p.waitForSelector("#onl-code-msg.err", { timeout: 15000 }); await intera(p, "Codice sbagliato");
  await p.click("#btn-onl-auth-back");
  ok("«Cambia email» torna all'email già scritta", await p.isVisible("#btn-onl-send") && (await p.inputValue("#onl-email-login")) === u.email && !(await p.isVisible("#onl-code-step")));
  await p.click("#tab-sfide"); await intera(p, "Sfide da ospite"); await p.click("#tab-tornei"); await intera(p, "Tornei da ospite");
}
async function dentro() {
  const a = await utente("Una"), b = await utente("Altro"); for (const u of [a, b]) await patch("profiles?id=eq." + u.id, { deck: { ...DECK, lega: "attacco" } }); await comePrima(a, b);
  const sfida = (st) => post("duels", { challenger_id: b.id, opponent_id: a.id, challenger_name: b.nome, opponent_name: a.nome, challenger_username: "x", opponent_username: "y", deck_a: DECK, ...(st ? { deck_b: DECK, status: st } : {}), target: 4 });
  await sfida(); await sfida("in_corso"); await post("clubs", { name: "Club " + a.nome, owner_id: a.id }, a.tok);
  const p = await apriSito(browser, SITO, a, errori); await misura(p); await sleep(1500);
  const seg = (s, id) => p.click(`#${s} [data-seg="${id}"]`);
  await intera(p, "Home con una partita da giocare");
  // I caratteri dell'iPhone sono più larghi di quelli del container: con lettere allargate non deve comunque scorrere
  await p.addStyleTag({ content: "#screen-home *{ letter-spacing:.25px !important; }" }).then(async (s) => { await intera(p, "Home con caratteri più larghi"); await s.evaluate((e) => e.remove()); });
  await p.click("#acct-head"); await intera(p, "Profilo");
  for (let i = 0; i < 7; i++) { const h = p.locator("#profile-sections .mode-head").nth(i), t = await h.locator(".mname").textContent(); await h.click(); await intera(p, "Profilo › " + t); await h.click(); }
  ok("Profilo: chiudendo una scheda tornano tutte", (await p.locator("#profile-sections > .mode-card:visible").count()) === 7);
  await p.click("#tab-home"); await p.click("#card-premi-head"); await sleep(900); await intera(p, "Il cielo › Oggi"); await p.click('[data-cielo="negozio"]'); await intera(p, "Il cielo › Negozio");
  await p.click("#tab-sfide"); await sleep(700); await intera(p, "Sfide ricevute"); await p.click("#duel-fold-new .mode-head"); await intera(p, "Nuova sfida");
  await seg("screen-online-duels", "qm-card-cpu"); await intera(p, "Contro il computer"); await seg("screen-quick-menu", "qm-card-local"); await intera(p, "Stesso telefono");
  await p.click("#tab-tornei"); await sleep(500); await p.click("#btn-onl-create-go"); await intera(p, "Crea un torneo");
  await p.click("#tab-club"); await sleep(700); await seg("screen-clubs", "ccard-mine"); await p.locator("#club-list button").first().click(); await sleep(900); await intera(p, "Pagina del club");
  await p.click("#tab-club"); await sleep(700); await seg("screen-clubs", "ccard-scopri"); await p.click("#btn-club-plus"); await sleep(400); await intera(p, "Crea un club");
  ok("Crea un club: il modulo è in vista e l'elenco si nasconde", await p.isVisible("#club-new-name") && !(await p.isVisible("#clubs-grid")));
  await seg("screen-clubs", "ccard-scopri"); ok("Crea un club: toccando «Scopri» torna l'elenco", await p.isVisible("#club-scopri") && !(await p.isVisible("#club-new-name")));
  await p.click("#tab-combo"); await sleep(500); await intera(p, "Combo"); await p.locator(".cc-testa").first().click(); await intera(p, "Combo aperta");
  await p.locator(".cc-pezzi button").first().click(); await intera(p, "Scelta di un pezzo");
}
try { await Promise.all([ospite(), dentro()]); ok("nessun errore nella pagina", errori.length === 0, errori); }
catch (e) { ok("eccezione", false, e.message.slice(0, 500)); } finally { server.kill(); await browser.close(); }
fine();
