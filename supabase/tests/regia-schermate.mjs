// La pagina regia.html e i suoi effetti nel gioco, a 375 px. Solo copia locale.
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/regia-schermate.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
import { createHmac } from "crypto";
import { ok, fine, rest, post, patch, utente, codice, sleep, apriSito, DECK } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const FOTO = process.argv[2], BASE = "http://127.0.0.1:8767/";
function totp(s) { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let b = ""; for (const c of s.replace(/=+$/, "")) b += A.indexOf(c).toString(2).padStart(5, "0");
  const k = Buffer.from(b.match(/.{8}/g).map((x) => parseInt(x, 2))), t = Buffer.alloc(8); t.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", k).update(t).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0"); }
const [capo, a, b, c] = [await utente("Capo"), await utente("Ada"), await utente("Bruno"), await utente("Cleo")];
for (const u of [capo, a, b, c]) await patch("profiles?id=eq." + u.id, { deck: DECK, avatar: "avatar-3" });
await patch("profiles?id=eq." + a.id, { display_name: "<b>" + a.nome });
const club = (await post("clubs", { name: "Club S" + codice(), owner_id: a.id })).data[0]; await post("club_members", { club_id: club.id, profile_id: a.id, role: "owner" });
const d = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "in_corso", updated_at: new Date(Date.now() - 6 * 864e5).toISOString() })).data[0];
await post("amministratori", { id: capo.id });
const server = spawn("python3", ["-m", "http.server", "8767", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(1000);
const browser = await chromium.launch(), errori = [];
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: `${FOTO}/${n}.png` }); };
const largo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  const n = await apriSito(browser, BASE + "regia.html", c, errori); await sleep(1500);
  ok("un giocatore vede solo «riservata»", /riservata/.test(await n.textContent("#v")) && !(await n.isVisible("nav"))); await n.context().close();
  const p = await apriSito(browser, BASE + "regia.html", capo, errori);
  await p.waitForSelector("#tc6"); await foto(p, "r0-primo-accesso");
  const uri = await p.getAttribute("a.p", "href"), segreto = new URL(uri).searchParams.get("secret");
  await p.click("summary"); ok("primo accesso: link all'app e QR leggibile", uri.startsWith("otpauth://totp/") && await p.evaluate(() => { const i = document.querySelector(".in img"); return i.complete && i.naturalWidth > 0; }));
  await p.fill("#tc6", "000000"); await p.click("[data-a=verifica]"); await sleep(1200); ok("codice sbagliato: messaggio", /sbagliato/.test(await p.textContent("#er")));
  await p.fill("#tc6", totp(segreto)); await p.click("[data-a=verifica]"); await p.waitForSelector(".hero", { timeout: 10000 });
  ok("entra e vede Oggi", /guardare/.test(await p.textContent(".hero"))); await foto(p, "r1-oggi");
  const vai = async (t) => { await p.click(`nav [data-i=${t}]`); ok(`${t}: dentro lo schermo`, await largo(p)); await foto(p, "r-" + t); };
  const fatto = async () => { await p.waitForFunction(() => document.getElementById("toast").style.display === "flex" && !document.getElementById("d").open, null, { timeout: 10000 }); const t = await p.textContent("#toast"); return t; };
  await vai("gioc"); ok("i nomi non diventano codice", await p.evaluate(() => ![...document.querySelectorAll("#pl b b")].length));
  await p.fill("#q", b.nome); await p.click("#pl .row"); await foto(p, "r-scheda"); ok("scheda dentro lo schermo", await largo(p));
  await p.click("[data-a=priv]"); await p.waitForFunction(() => /@test/.test(document.getElementById("pv").textContent)); ok("dati protetti su richiesta", true);
  await p.click("[data-a=xp]"); await p.fill("#nx", "25"); await p.click("[data-a=si]"); ok("XP +25", /\+25/.test(await fatto()));
  await p.click("#toast [data-a=undo]"); await sleep(1500); ok("annulla dal messaggio", (await rest("xp_correzioni?profile_id=eq." + b.id)).data[0].xp === 0);
  await p.fill("#q", b.nome); await p.click("#pl .row"); await p.click("[data-a=sus]"); await p.fill("#mo", "Prova"); await p.click("[data-a=si]"); await fatto();
  await vai("part"); await p.click(`[data-a=m][data-i="${d.id}"]`); await foto(p, "r-partita"); await p.click("[data-a=ann]"); await p.click("[data-a=si]"); ok("annulla duello", /annullato/.test(await fatto()));
  await p.click('[data-i="Tornei"]'); await p.click("[data-a=nt]"); await p.waitForSelector("#tn"); await p.fill("#tn", "Torneo di Natale"); await foto(p, "r-nuovo-torneo"); ok("modulo torneo dentro lo schermo", await largo(p));
  await p.click("[data-a=si]"); ok("torneo ufficiale creato con inviti", /creato, \d+ inviti/.test(await fatto())); await p.click("[data-a=t]"); await foto(p, "r-torneo"); await p.click("[data-a=chiudi]");
  await vai("gioco"); await p.click('[data-a=z]'); await p.click('[data-a=pz][data-d="1"]'); await p.click("#s [data-a=sim]"); await p.waitForSelector(".wr", { timeout: 20000 }); await foto(p, "r-equilibrio"); ok("prova equilibrio con sei Lame", (await p.locator(".wr").count()) === 6);
  await p.click("[data-a=scar]"); await p.click('[data-i="Interruttori"]'); await p.click("#sw-club"); await sleep(1500); ok("interruttore spento davvero", (await rest("impostazioni?chiave=eq.club")).data[0].acceso === false); await p.click("#sw-club"); await sleep(1500);
  await vai("avv"); await p.fill("#at", "Buon Natale"); await p.fill("#ax", "Ci vediamo al torneo!"); await p.click("[data-a=inv]"); await p.click("[data-a=si]"); ok("avviso inviato", /Avviso/.test(await fatto()));
  await p.reload(); await p.waitForSelector(".hero", { timeout: 10000 }); ok("ricaricando non richiede il codice", true);
  // Nel gioco
  const g = await apriSito(browser, BASE + "index.html", b, errori); await g.waitForFunction(() => /Buon Natale/.test(document.getElementById("regia-box").textContent), null, { timeout: 10000 });
  ok("nel gioco: avviso e sospensione con motivo", /Account sospeso/.test(await g.textContent("#regia-box")) && /Prova/.test(await g.textContent("#regia-box"))); await g.locator("#regia-box").scrollIntoViewIfNeeded(); await foto(g, "g-avvisi"); ok("home dentro lo schermo", await largo(g));
  await g.click("[data-letto]"); await sleep(1500); ok("«Ho letto» lo toglie", !/Buon Natale/.test(await g.textContent("#regia-box")));
  await g.reload(); await sleep(3500); ok("e non torna più", !/Buon Natale/.test(await g.textContent("#regia-box")));
  const h = await apriSito(browser, BASE + "index.html", c, errori); await h.goto(BASE + "index.html?apri=tornei"); await h.locator("#onl-invites-list").getByText("Torneo ufficiale").waitFor({ timeout: 15000 }); await sleep(1500); await foto(h, "g-invito"); ok("invito ufficiale tra gli inviti del gioco", true);
  const nv = await utente("Nina", true), w = await apriSito(browser, BASE + "index.html", nv, errori); await w.goto(BASE + "index.html?apri=tornei");
  await w.locator("#onl-invites-list").getByText("Torneo ufficiale").waitFor({ timeout: 15000 }); await sleep(1500); await foto(w, "g-nuovo"); ok("chi si registra dopo trova l'invito ufficiale", true);
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 400)); } finally { await browser.close(); server.kill(); await patch("impostazioni?chiave=eq.club", { acceso: true }); }
fine();
