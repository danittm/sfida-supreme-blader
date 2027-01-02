// Musica, passaggi fra le sezioni e cambio dei pezzi a tutto schermo, da ospite (non serve Supabase).
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/passaggi-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const PORTA = process.env.PORTA || "8797", SITO = "http://127.0.0.1:" + PORTA + "/index.html", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + n + (c || !x ? "" : " — " + JSON.stringify(x))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn("python3", ["-m", "http.server", PORTA, "--bind", "127.0.0.1"], { stdio: "ignore" }), browser = await chromium.launch();
await sleep(800);
async function apri(alto, largo, opz = {}) {
  const p = await (await browser.newContext({ viewport: { width: largo, height: alto }, ...opz })).newPage(); p.errori = []; p.on("pageerror", (e) => p.errori.push(e.message));
  await p.addInitScript(() => localStorage.setItem("ssb_tutorial", '{"never":true,"done":true}')); await p.goto(SITO); await sleep(2500); return p;
}
const passa = (p) => p.evaluate(() => { const e = document.querySelector(".cu-passa:not(.via)"); return e ? e.querySelector("b").textContent : null; });
try {
  for (const [largo, alto] of [[390, 797], [375, 667]]) {
    const p = await apri(alto, largo), foto = (n) => FOTO ? p.screenshot({ path: `${FOTO}/${largo}-${n}.png` }) : null;
    ok(`${largo}: musica zitta prima del primo tocco`, await p.evaluate(() => CUSTODI.musica.accesa() && !CUSTODI.musica.suona()));
    for (const [t, nome] of [["combo", "Combo"], ["sfide", "Sfide"], ["tornei", "Tornei"], ["home", "Home"]]) {
      await p.click("#tab-" + t); ok(`${largo}: passaggio «${nome}»`, await passa(p) === nome); await sleep(420); await foto("passa-" + t); await sleep(1000); ok(`${largo}: «${nome}» si toglie da solo`, await p.locator(".cu-passa").count() === 0);
    }
    ok(`${largo}: dopo un tocco la musica suona`, await p.evaluate(() => CUSTODI.musica.suona()));
    await p.click("#tab-combo"); await p.mouse.click(largo / 2, 200); await sleep(60); ok(`${largo}: un tocco salta il passaggio`, await passa(p) === null); await sleep(400);
    await p.locator(".cc-testa").first().click(); const salvate = await p.evaluate(() => JSON.stringify([...document.querySelectorAll(".cc-pn")].map((x) => x.textContent)));
    for (const k of ["lame", "ratchet", "punte"]) {
      await p.click(`.cc-pz[data-k=${k}]`); await sleep(500); await p.locator(".cc-min:not(.sel):not(.chiuso)").first().click(); await sleep(700); await foto("pezzi-" + k);
      const r = await p.evaluate(() => { const c = document.querySelector(".cc.piena"), b = c && c.getBoundingClientRect(), f = c && c.querySelector(".of-fatto").getBoundingClientRect(); return c && { pieno: b.top === 0 && b.left === 0 && b.width === innerWidth && b.height === innerHeight, avanzo: c.scrollHeight - c.clientHeight, fatto: f.bottom <= innerHeight, delta: !!c.querySelector(".of-delta b") }; });
      ok(`${largo}: ${k} a tutto schermo, in una schermata, con i valori cambiati`, r && r.pieno && r.avanzo <= 0 && r.fatto && r.delta, r);
    }
    await p.keyboard.press("Escape"); await sleep(500); ok(`${largo}: si chiude con Esc e i pezzi sono cambiati`, await p.evaluate((s) => !document.querySelector(".piena") && JSON.stringify([...document.querySelectorAll(".cc-pn")].map((x) => x.textContent)) !== s, salvate));
    await p.click(".cc-pz[data-k=lame]"); await sleep(300); await p.click(".of-fatto"); await sleep(300); ok(`${largo}: «Fatto» torna alla scheda, «Salva le combo» è lì`, await p.locator(".piena").count() === 0 && await p.locator("#btn-deck-save").isVisible());
    await p.evaluate(() => document.getElementById("btn-deck-cancel").click()); await sleep(1300);
    await p.evaluate(() => document.getElementById("tab-home").click()); await sleep(900); await p.click("#btn-musica"); await foto("home");
    ok(`${largo}: «Musica: OFF» la spegne`, await p.evaluate(() => !CUSTODI.musica.suona() && /OFF/.test(document.getElementById("btn-musica").textContent)));
    await p.reload(); await sleep(1500); await p.click("#tab-sfide"); await sleep(1400); ok(`${largo}: resta spenta riaprendo il gioco`, await p.evaluate(() => !CUSTODI.musica.suona()));
    await p.evaluate(() => document.getElementById("btn-musica").click()); await p.evaluate(() => document.getElementById("btn-audio").click()); ok(`${largo}: «Audio: OFF» spegne anche la musica`, await p.evaluate(() => CUSTODI.musica.accesa() && !CUSTODI.musica.suona()));
    await sleep(4200); await p.evaluate(() => document.getElementById("tab-home").click()); ok(`${largo}: niente passaggio se nessuno ha toccato`, await passa(p) === null);
    ok(`${largo}: nessun errore`, !p.errori.length, p.errori); await p.context().close();
  }
  // Guide dentro il gioco: nessuna finestra nuova, si torna sempre, e chi ha fatto l'accesso lo tiene (stessa pagina)
  for (const [largo, alto] of [[390, 797], [375, 667]]) {
    const g = await apri(alto, largo), F = () => g.frameLocator(".pagina-box iframe"); let finestre = 0; g.context().on("page", () => finestre++); await g.evaluate(() => { window.segno = 1; });
    const apriGuida = async (s) => { if (!await g.locator(s).isVisible()) await g.evaluate(() => document.querySelector('[data-pagina][href="inizia.html"]').closest(".mode-card").querySelector(".mode-head").click()); await g.click(s); await sleep(700); };
    const chiusa = () => g.evaluate(() => !document.querySelector(".pagina-box") && window.segno === 1);
    for (const [s, n] of [['[data-pagina][href="inizia.html"]', "guida"], ['[data-pagina][href="wiki.html"]', "wiki"], ['#screen-home [data-pagina][href="wiki.html#novita"]', "novita"]]) {
      await apriGuida(s); if (FOTO) await g.screenshot({ path: `${FOTO}/${largo}-${n}.png` });
      ok(`${largo}: ${n}: «Torna al gioco» in vista, barra sotto libera`, await F().locator(".barra a").isVisible() && await g.evaluate(() => document.querySelector(".pagina-box").getBoundingClientRect().bottom <= document.getElementById("tabbar").getBoundingClientRect().top + 1));
      const f = g.frames().find((x) => x !== g.mainFrame()); ok(`${largo}: ${n}: non scorre di lato`, await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await f.evaluate(() => scrollTo(0, 1e6)); await sleep(200);
      ok(`${largo}: ${n}: «Torna al gioco» resta in vista in fondo`, await f.evaluate(() => Math.abs(document.querySelector(".barra").getBoundingClientRect().top) < 1)); if (FOTO) await g.screenshot({ path: `${FOTO}/${largo}-${n}-fondo.png` });
      await F().locator(n === "guida" ? "a.cta" : ".barra a").click(); await sleep(200); ok(`${largo}: ${n}: si torna al gioco senza ricaricarlo`, await chiusa());
    }
    await apriGuida('[data-pagina][href="wiki.html"]'); await F().locator("a.cta2").click(); await sleep(500); ok(`${largo}: dalla Wiki alla Guida veloce, sempre dentro`, await F().locator("body.p-guida").count() === 1);
    await g.click("#tab-sfide"); await sleep(1300); ok(`${largo}: la barra in basso porta via dalla guida`, await chiusa() && await g.evaluate(() => document.querySelector(".screen.active").id !== "screen-home"));
    ok(`${largo}: nessuna finestra nuova, nessun errore`, !finestre && !g.errori.length, [finestre, g.errori]); await g.context().close();
  }
  const q = await apri(797, 390, { reducedMotion: "reduce" }); await q.click("#tab-combo"); ok("riduci movimento: nessun passaggio", await passa(q) === null);
} finally { await browser.close(); server.kill(); }
console.log(`${pass} PASS, ${fail} FAIL`); process.exit(fail ? 1 : 0);
