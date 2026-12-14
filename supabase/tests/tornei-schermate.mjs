// Schermate dei tornei programmati a 375 px, solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/tornei-schermate.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { ok, fine, rest, post, patch, utente, codice, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], URL_ = "http://127.0.0.1:8766/index.html";
const [org, mem, est] = [await utente("Olga"), await utente("Mino"), await utente("Ester")];
for (const u of [org, mem, est]) await patch("profiles?id=eq." + u.id, { deck: DECK });
const club = (await post("clubs", { name: "Club Prova " + codice(), owner_id: org.id })).data[0];
await post("club_members", [{ club_id: club.id, profile_id: org.id, role: "owner" }, { club_id: club.id, profile_id: mem.id, role: "member" }]);
const server = spawn("python3", ["-m", "http.server", "8766", "--bind", "127.0.0.1"], { stdio: "ignore" });
await sleep(1000);
const browser = await chromium.launch(), errori = [];
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); };
const largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  const a = await apriSito(browser, URL_, org, errori);
  await a.evaluate(() => document.getElementById("btn-onl-create-go").click());
  await a.waitForSelector("#onl-who-wrap", { state: "visible" });
  ok("il proprietario può scegliere il suo club", (await a.locator("#onl-who option").count()) === 2);
  await a.fill("#onl-tourney-name", "Natale di prova");
  await a.selectOption("#onl-who", club.id);
  await a.selectOption("#onl-when", "data");
  ok("con la data compaiono i campi e 2 giorni a turno", await a.isVisible("#onl-close-at") && (await a.inputValue("#onl-turn")) === "48");
  ok("modulo dentro lo schermo", await largo(a)); await a.locator("#onl-who").scrollIntoViewIfNeeded(); await foto(a, "1-modulo");
  const z = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const buono = await a.inputValue("#onl-start-at");
  await a.fill("#onl-start-at", z(new Date(Date.now() + 36e5)));
  await a.click("#btn-onl-create"); await sleep(800);
  ok("date al contrario: messaggio chiaro", /dopo la chiusura/.test(await a.textContent("#onl-create-msg")));
  await a.fill("#onl-start-at", buono);
  await a.click("#btn-onl-create");
  await sleep(1500); if (await a.isVisible("#screen-deck.active")) { const b = a.locator("#screen-deck button.btn:visible").first(); await b.click(); }
  await a.waitForFunction(() => /membr/.test(document.getElementById("onl-room-msg").textContent), null, { timeout: 15000 }).catch(() => {});
  ok("creato e membri invitati", /1 membro/.test(await a.textContent("#onl-room-msg")), await a.textContent("#onl-room-msg"));
  const t = (await rest(`tournaments?organizer=eq.${org.id}`)).data[0];
  ok("salvato riservato, con date e 48 ore", t?.riservato && t.ore_turno === 48 && !!t.inizio_il, t);
  ok("la sala mostra le date e niente avvio a mano", /Si comincia/.test(await a.textContent("#onl-room-count")) && !(await a.isVisible("#btn-onl-start")) && await a.isVisible("#onl-room-dates"));
  ok("sala dentro lo schermo", await largo(a)); await foto(a, "2-sala");

  const b = await apriSito(browser, URL_, mem, errori); await b.goto(URL_ + "?apri=tornei");
  const inv = b.locator("#onl-invites-list").getByText("Si comincia").first(); await inv.waitFor({ timeout: 15000 });
  ok("l'invito arriva con le date", true); await sleep(2500); await inv.scrollIntoViewIfNeeded(); await foto(b, "3-invito"); ok("inviti dentro lo schermo", await largo(b));
  await b.locator("#onl-invites-list button", { hasText: /^Accetta$/ }).first().click(); await sleep(2500);
  if (await b.isVisible("#screen-deck.active")) await b.locator("#screen-deck button.btn:visible").first().click();
  await sleep(2500);
  ok("accettando entra davvero", (await rest(`tournament_players?tournament_id=eq.${t.id}&profile_id=eq.${mem.id}`)).data.length === 1);

  const c = await apriSito(browser, URL_, est, errori);
  await c.evaluate(() => document.getElementById("btn-onl-join-go").click());
  await c.fill("#onl-join-code", t.code); await c.click("#btn-onl-join"); await sleep(2500);
  if (await c.isVisible("#screen-deck.active")) await c.locator("#screen-deck button.btn:visible").first().click();
  await sleep(2000);
  ok("con il codice un estraneo legge che è riservato", /riservato/.test(await c.textContent("#onl-join-msg")), await c.textContent("#onl-join-msg")); await foto(c, "4-riservato");

  await a.click("#btn-onl-delete"); ok("elimina chiede un secondo tocco", !!(await rest("tournaments?id=eq." + t.id)).data.length && /ancora/.test(await a.textContent("#btn-onl-delete")));
  await a.click("#btn-onl-delete"); await sleep(2000);
  ok("elimina davvero", !(await rest("tournaments?id=eq." + t.id)).data.length);
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message); } finally { await browser.close(); server.kill(); }
fine();
