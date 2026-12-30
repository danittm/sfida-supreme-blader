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
const browser = await chromium.launch(), errori = []; const INIZIO = new Date().toISOString();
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
  // Chi gioca senza account: numeri degli ultimi 7 o 30 giorni
  const og = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }), pr = new Date(Date.now() - 20 * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
  await rest("uso_ospiti?giorno=not.is.null", { method: "DELETE" });
  await post("uso_ospiti", [[og, "entrati", 12], [og, "giocato", 9], [og, "iscritti_dopo", 3], [og, "iscritti_prima", 1], [og, "rientrati_dopo", 1], [og, "rientrati_prima", 1], [og, "iniziate", 21], [og, "finite", 15], [og, "premio", 6], [og, "codice", 4], [og, "tornato", 2], [pr, "entrati", 5], [pr, "giocato", 4], [pr, "iniziate", 6]].map(([giorno, voce, n]) => ({ giorno, voce, n })));
  await p.click("[data-a=ricarica]"); await sleep(1500); let sa = await p.textContent("#v"); ok("senza account, 7 giorni: 5 giocano e non si registrano, 21 partite", /non si registrano5Partite iniziate21/.test(sa) && /Entrati senza account10Hanno giocato8/.test(sa) && /«Tieni il premio»6Hanno chiesto il codice4/.test(sa) && /Tornati un altro giorno2/.test(sa), sa.slice(0, 900));
  await p.click('[data-k=osp][data-i="30 giorni"]'); sa = await p.textContent("#v"); ok("senza account, 30 giorni: 9 e 27", /non si registrano9Partite iniziate27/.test(sa)); ok("ospiti dentro lo schermo", await largo(p)); await p.evaluate(() => document.querySelector("[data-k=osp]").scrollIntoView({ block: "center" })); await foto(p, "r-ospiti");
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
  // Attività: classifica per partite e statistiche di tutti; avvisi che non si cancellano
  for (let i = 0; i < 25; i++) await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "finito", winner: a.id, score_a: 4, score_b: 1, target: 4 });
  const cod = crypto.randomUUID(); for (const s of ["iPhone", "Android"]) await rest("rpc/uso_segna", { method: "POST", body: JSON.stringify({ p_accesso: crypto.randomUUID(), p_codice: s === "iPhone" ? cod : crypto.randomUUID(), p_sezioni: { online: 400, combo: 100 }, p_sistema: s, p_icona: true }) }, a.tok);
  await p.click("[data-a=ricarica]"); await sleep(1500); await vai("gioc"); await p.click('[data-k=gioc][data-i="Attività"]'); const at = await p.locator("[data-a=p]").allTextContents(), tv = await p.textContent("#v");
  ok("attività: classifica per partite", at.some((x) => x.includes(a.nome) && /2\d partite/.test(x)), at.slice(0, 4)); ok("statistiche di tutti: tempo, sezioni, dispositivi", /Al giorno/.test(tv) && /Partite online/.test(tv) && /iPhone/.test(tv) && /Android/.test(tv), tv.slice(0, 900)); ok("attività dentro lo schermo", await largo(p)); await p.evaluate(() => document.getElementById("toast").style.display = "none"); await foto(p, "r-attivita"); if (FOTO) await p.screenshot({ path: FOTO + "/r-attivita-tutta.png", fullPage: true });
  await p.click(`[data-a=an][data-i="${cod}"]`); const an = await p.textContent("#s"); ok("giocatore anonimo: accessi, sezioni, dispositivo", /Anonimo/.test(an) && /Ultimi accessi/.test(an) && /iPhone, dall’icona. Più tempo in: Partite online/.test(an) && !an.includes(a.nome), an.slice(0, 500)); ok("anonimo dentro lo schermo", await largo(p)); await foto(p, "r-anonimo"); await p.click("[data-a=chiudi]");
  await p.click(`[data-a=p][data-i="${a.id}"]`); const sk = await p.textContent("#s"); ok("scheda: partite, ma niente tempo del singolo", /in 7 giorni2\d/.test(sk) && !/Media al giorno|Ultimi \d accessi/.test(sk), sk.slice(0, 500)); await p.click("[data-a=chiudi]"); await p.click('[data-k=gioc][data-i="Elenco"]'); await rest(`duels?challenger_id=eq.${a.id}&status=eq.finito`, { method: "DELETE" });
  await vai("avv"); await p.fill("#at", "Nota fissa"); await p.selectOption("#ab", "14"); await p.uncheck("#ah"); await p.click("[data-a=inv]"); ok("la conferma dice che non si cancella", /Finché non scade non si può cancellare/.test(await p.textContent("#s"))); await p.click("[data-a=si]"); await fatto(); await foto(p, "r-avviso-fisso");
  const nf = (await rest("bacheca?titolo=eq.Nota fissa&order=creato_il.desc&limit=1")).data[0]; ok("avviso bloccato fino alla scadenza", nf.bloccato_fino === nf.scade_il && /finché non scade/.test(await p.textContent("#v"))); await p.click(`[data-a=avs][data-i="${nf.id}"]`); await sleep(2000); ok("«Sblocca» lo libera", (await rest("bacheca?id=eq." + nf.id)).data[0].bloccato_fino === null); await rest("bacheca?id=eq." + nf.id, { method: "DELETE" }); await vai("gioco");
  // Premi e ultimi iscritti
  await p.click('[data-i="Premi"]'); await foto(p, "r-premi"); ok("elenco premi dentro lo schermo", (await p.locator("[data-a=pr][data-i]").count()) >= 6 && await largo(p));
  // Nomi proposti dalla regola (NOMI.md)
  const nome = () => p.inputValue("#pn"), scegli = async (o) => { for (const [i, v] of Object.entries(o)) { await p.selectOption("#" + i, v); await sleep(80); } return nome(); };
  await p.locator("[data-a=pr]:not([data-i])").click(); await p.waitForSelector("#pn"); ok("nomi: la skin prende Lama e tema", /^Supernova \S+$/.test(await nome()), await nome()); ok("nomi: la skin segue la Lama", /^Luna /.test(await scegli({ pb: "unicorno" })));
  await p.click('[data-a=prt][data-i="pezzo"]'); await p.waitForSelector("#pw"); ok("nomi: Attacco tra Cometa e Supernova → Nova", (await scegli({ pt: "attacco", pw: "34" })) === "Nova", await nome()); ok("nomi: Attacco più pesante → Pulsar", (await scegli({ pw: "36" })) === "Pulsar", await nome());
  ok("nomi: Difesa oltre Nettuno → Saturno", (await scegli({ pt: "difesa", pw: "39" })) === "Saturno", await nome()); await foto(p, "r-nomi-lama"); await scegli({ pw: "35" }); ok("nomi: posto occupato, lo dice", /più vicino/.test(await p.textContent("#d"))); ok("nomi: Stamina → Costellazione", (await scegli({ pt: "resistenza", pw: "34" })) === "Costellazione", await nome());
  ok("nomi: Orbita da altezza e denti", (await scegli({ pk: "ratchet", pz: "8", ph: "alta" })) === "Orbita Alta 8", await nome()); await foto(p, "r-nomi-ratchet"); ok("nomi: Orbita già esistente, lo dice", (await scegli({ pz: "9" })) === "" && /c’è già/.test(await p.textContent("#d")));
  ok("nomi: Punta con elemento e simbolo", (await scegli({ pk: "punte" })) === "Ghiaccio" && (await p.inputValue("#pi")) === "🧊", await nome()); await p.click('[data-a=prn][data-i="Vento"]'); ok("nomi: altro elemento con un tocco", (await nome()) === "Vento" && (await p.inputValue("#pi")) === "💨"); await foto(p, "r-nomi-punta"); ok("nomi: dentro lo schermo", await largo(p));
  await p.fill("#pn", "acqua"); await p.click('[data-a=prs][data-i="bozza"]'); await p.waitForFunction(() => /c'è già/.test(document.getElementById("se").textContent)); ok("nomi: doppione rifiutato", true);
  await p.fill("#pn", "Mio"); ok("nomi: quello scritto da me resta", (await scegli({ pt: "difesa" })) === "Mio"); await p.click("[data-a=chiudi]");
  const premio = "Prova " + codice(); await p.locator("[data-a=pr]:not([data-i])").click(); await p.waitForSelector("#pn"); await p.fill("#pn", premio); await p.evaluate(() => { const c = document.getElementById("pc"); c.value = 120; c.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(800);
  await foto(p, "r-premio-skin"); ok("skin: colore cambiato, nome conservato, dentro lo schermo", (await p.inputValue("#pn")) === premio && (await p.getAttribute("#s .pad img", "src")).startsWith("data:image/jpeg") && await largo(p));
  await p.click('[data-a=prt][data-i="pezzo"]'); await p.waitForSelector("#pk"); await p.selectOption("#pp", "altalena"); await sleep(300); await p.setInputFiles("#pf", "assets/avatars/avatar-3.jpg"); await sleep(1200); await p.click("[data-a=prq]"); await p.waitForFunction(() => /%/.test(document.getElementById("pq").textContent), null, { timeout: 20000 }); await p.evaluate(() => document.getElementById("pq").scrollIntoView({ block: "center" })); await foto(p, "r-premio-pezzo"); ok("pezzo con superpotere: equilibrio provato", (await p.inputValue("#pp")) === "altalena");
  await p.click('[data-a=prs][data-i="anteprima"]'); ok("pubblicato con la foto caricata", /pubblicato/.test(await fatto())); const salvato = (await rest("premi?nome=eq." + encodeURIComponent(premio))).data[0]; ok("l'immagine è nel deposito", /^[0-9a-f-]+\.jpg$/.test(salvato.immagine) && (await fetch("http://127.0.0.1:54321/storage/v1/object/public/premi/" + salvato.immagine)).headers.get("content-type") === "image/jpeg");
  await p.click(`[data-a=pr][data-i="${salvato.id}"]`); await p.evaluate(() => { const c = document.getElementById("pc"); c.value = 200; c.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(1200); ok("si ricolora anche un'immagine già caricata", (await p.getAttribute("#s .pad img", "src")).startsWith("data:image/jpeg")); await p.click("[data-a=chiudi]");
  await p.click("nav [data-i=oggi]"); ok("ultimi iscritti in Oggi", /Ultimi iscritti/.test(await p.textContent("#v"))); await p.evaluate(() => [...document.querySelectorAll("h2")].find((x) => x.textContent === "Ultimi iscritti").scrollIntoView()); await foto(p, "r-iscritti"); await p.click("[data-a=tutn]"); ok("elenco dal più recente", (await p.getAttribute('[data-i="Nuovi"]', "aria-pressed")) === "true" && (await p.locator("#pl .row").count()) >= 4);
  await vai("avv"); await p.fill("#at", "Buon Natale"); await p.fill("#ax", "Ci vediamo al torneo!"); await p.click("[data-a=inv]"); await p.click("[data-a=si]"); ok("avviso inviato", /Avviso/.test(await fatto()));
  await p.reload(); await p.waitForSelector(".hero", { timeout: 10000 }); ok("ricaricando non richiede il codice", true);
  // Nel gioco
  const g = await apriSito(browser, BASE + "index.html", b, errori), num = () => g.locator("#avvisi-n").isVisible(), lista = () => g.textContent("#avvisi-list");
  await g.locator("#avvisi-n").waitFor({ timeout: 10000 }); const quanti = +(await g.textContent("#avvisi-n"));
  ok("nel gioco: sospensione in Home, avviso solo nella campanella", /Account sospeso/.test(await g.textContent("#regia-box")) && /Prova/.test(await g.textContent("#regia-box")) && !/Buon Natale/.test(await g.textContent("#regia-box")) && quanti >= 1, quanti);
  ok("finestra chiusa finché non la tocchi", !await g.locator("#avvisi-ov").isVisible()); await g.evaluate(() => scrollTo(0, 0)); await foto(g, "g-campanella"); ok("home dentro lo schermo", await largo(g));
  await g.click("#avvisi-btn"); await sleep(600); await foto(g, "g-avvisi"); ok("si apre sopra la pagina, con «Nuovo»", await g.locator("#avvisi-ov").isVisible() && /NuovoBuon Natale/.test(await lista())); ok("aprendola il numero sparisce", !await num());
  await g.click("#avvisi-x"); await sleep(500); ok("la ✕ la chiude", !await g.locator("#avvisi-ov").isVisible()); ok("la campanella non resta accesa", !await g.locator("#avvisi-btn").getAttribute("aria-expanded"));
  await g.click("#avvisi-btn"); await sleep(500); ok("riaperta: si rilegge, senza «Nuovo»", /Buon Natale/.test(await lista()) && !/Nuovo/.test(await lista())); await g.mouse.click(8, 8); await sleep(500); ok("toccando fuori si chiude", !await g.locator("#avvisi-ov").isVisible());
  await g.reload(); await sleep(3500); ok("ricaricando resta letto", !await num() && await g.locator("#avvisi-btn").isVisible());
  await g.goto(BASE + "index.html?apri=avvisi"); await g.locator("#avvisi-ov.show").waitFor({ timeout: 15000 }); ok("dalla notifica si apre la campanella", /Buon Natale/.test(await lista())); await g.keyboard.press("Escape"); await sleep(400); ok("Esc la chiude", !await g.locator("#avvisi-ov").isVisible());
  await rest("bacheca", { method: "POST", body: JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ titolo: "Avviso <b>" + i, testo: "Testo lungo ".repeat(9), per: [b.id], a_chi: "prova" }))) }); await g.reload(); await g.locator("#avvisi-n").waitFor({ timeout: 10000 }); ok("tanti avvisi: «9+»", (await g.textContent("#avvisi-n")) === "9+");
  await g.click("#avvisi-btn"); await sleep(600); await foto(g, "g-tanti"); ok("la lista scorre dentro la finestra, HTML mostrato come testo", await g.evaluate(() => { const l = document.getElementById("avvisi-list"), c = l.parentNode.getBoundingClientRect(); return l.scrollHeight > l.clientHeight && c.top >= 0 && c.bottom <= innerHeight && /<b>/.test(l.textContent); }));
  const os = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(); await os.goto(BASE + "index.html"); await sleep(2000); ok("senza accesso niente campanella", !await os.locator("#avvisi-btn").isVisible());
  const h = await apriSito(browser, BASE + "index.html", c, errori); await h.goto(BASE + "index.html?apri=tornei"); await h.locator("#onl-invites-list").getByText("Torneo ufficiale").waitFor({ timeout: 15000 }); await sleep(1500); await foto(h, "g-invito"); ok("invito ufficiale tra gli inviti del gioco", true);
  const nv = await utente("Nina", true), w = await apriSito(browser, BASE + "index.html", nv, errori); await w.goto(BASE + "index.html?apri=tornei");
  await w.locator("#onl-invites-list").getByText("Torneo ufficiale").waitFor({ timeout: 15000 }); await sleep(1500); await foto(w, "g-nuovo"); ok("chi si registra dopo trova l'invito ufficiale", true);
  ok("nessun errore JavaScript", !errori.length, errori.slice(0, 4));
} catch (e) { ok("eccezione", false, e.message.slice(0, 400)); } finally { await browser.close(); server.kill(); await patch("impostazioni?chiave=eq.club", { acceso: true });
  // Niente residui nel cantiere: i tornei ufficiali invitano tutti, gli avvisi arrivano a tutti
  await patch("tournaments?organizer=eq." + capo.id, { status: "finito" }); await rest("bacheca?creato_il=gte." + INIZIO, { method: "DELETE" }); await rest("premi?nome=like.Prova%20Z*", { method: "DELETE" }); }
fine();
