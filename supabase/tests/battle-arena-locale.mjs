// Lancio e battle con le trottole vere (4.2), partita contro il computer, nessun dato online:
// la Lama della combo gira nell'anello e nell'arena, sotto l'arena chi è in campo, poi il risultato col vincitore.
// Si prova anche su schermo piccolo e con «riduci movimento».
// Uso: PW_DIR=/tmp/sb-e2e/node_modules node supabase/tests/battle-arena-locale.mjs [cartella foto]
import { createRequire } from "module";
import { spawn } from "child_process";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const SITE = "http://127.0.0.1:8791/index.html", FOTO = process.argv[2];
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + " — " + JSON.stringify(extra)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn("python3", ["-m", "http.server", "8791", "--bind", "127.0.0.1"], { stdio: "ignore" });
await sleep(900);
const browser = await chromium.launch();
async function prova(nome, viewport, opz) {
  const errori = [], page = await (await browser.newContext({ viewport, deviceScaleFactor: 2, ...opz })).newPage();
  const foto = (n) => FOTO ? page.screenshot({ path: `${FOTO}/${nome}-${n}.png` }) : null;
  const ridotto = opz.reducedMotion === "reduce";
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  page.on("pageerror", (e) => errori.push(e.message));
  await page.goto(SITE);
  await page.waitForFunction(() => document.getElementById("btn-qm-cpu"));
  await page.evaluate(() => { document.getElementById("btn-qm-cpu").click(); document.getElementById("btn-cpu-start").click(); });
  await page.locator("button", { hasText: "Scegli l'ordine di lancio" }).first().click({ timeout: 10000 });
  await page.waitForSelector("#screen-order.active .order-btn", { timeout: 10000 });
  for (let i = 0; i < 3; i++) await page.locator("#screen-order .order-btn:not(.picked)").first().click();
  await page.locator("#screen-order button", { hasText: "Gioca" }).click();
  await page.waitForSelector("#ring-overlay.show", { timeout: 5000 });
  await page.click('#ring-tatt button[data-incl="piatto"][data-dir="dritto"]');
  await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 5000 });
  const gira = () => page.evaluate(() => { const i = document.querySelector("#ring-lama img"); return i && i.complete && i.naturalWidth ? i.style.transform : null; });
  await sleep(250); const g1 = await gira(); await sleep(250); const g2 = await gira();
  ok(nome + ": la trottola della combo è nell'anello" + (ridotto ? ", ferma" : " e gira"), g1 !== null && (ridotto ? g1 === g2 : g1 !== g2), [g1, g2]);
  await foto("1-lancio");
  await page.mouse.click(40, viewport.height - 20);
  await page.waitForFunction(() => document.getElementById("ring-res").textContent !== "");
  ok(nome + ": l'esito sta sotto l'anello e dentro lo schermo", await page.evaluate(() => { const r = document.getElementById("ring-sub").getBoundingClientRect(), s = document.getElementById("ring-overlay").querySelector("svg").getBoundingClientRect(); return document.getElementById("ring-res").getBoundingClientRect().top >= s.bottom - 1 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }));
  await page.waitForFunction(() => document.querySelector(".screen.active").id === "screen-battle", null, { timeout: 8000 });
  // Le trottole entrano da fuori dell'arena, disegnate su un foglio a tutto schermo che poi torna vuoto
  const volo = () => page.evaluate(() => { const c = document.getElementById("arena-volo"); if (!c || !c.width || getComputedStyle(c).display === "none") return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 64) if (d[i]) n++; return n; });
  let inVolo = 0; for (let i = 0; i < 5 && !ridotto; i++) { inVolo = Math.max(inVolo, await volo()); await sleep(120); }
  ok(nome + (ridotto ? ": con «riduci movimento» niente volo" : ": le trottole arrivano volando da fuori dell'arena"), ridotto ? await volo() === 0 : inVolo > 50, inVolo);
  await sleep(ridotto ? 300 : 900); await foto("2-battle");
  const vs = await page.evaluate(() => ({ n: document.querySelectorAll("#vs-box .vs-lato").length, img: [...document.querySelectorAll("#vs-box img")].filter((i) => i.naturalWidth).length, testo: document.getElementById("vs-box").innerText, largo: document.documentElement.scrollWidth <= innerWidth }));
  ok(nome + ": sotto l'arena le due combo con immagine, tipo e lancio", vs.n === 2 && vs.img === 2 && (vs.testo.match(/Lancio \d+%/g) || []).length === 2 && vs.largo, vs);
  const nomi = await page.evaluate(() => [0, 1].map((i) => { const e = document.getElementById("sbc-name-" + i); return e.scrollWidth <= e.clientWidth + 1; }));
  ok(nome + ": nomi interi nel tabellone durante la battle", nomi[0] && nomi[1], nomi);
  await page.waitForSelector("#tc-overlay.show", { timeout: 25000 }); await page.click("#tc-overlay");
  await page.waitForSelector("#round-result.show", { timeout: 15000 }); await sleep(900); await foto("3-risultato");
  ok(nome + ": a risultato mostrato niente resta sopra lo schermo", await volo() === 0);
  const r = await page.evaluate(() => { const v = (s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().height > 0; }, b = document.getElementById("btn-next").getBoundingClientRect(); return { arena: v("#arena"), vs: v("#vs-box"), eroe: v("#rr-eroe img"), pari: /Pareggio/.test(document.getElementById("rr-title").textContent), avanti: b.top >= 0 && b.bottom <= innerHeight, neri: document.querySelectorAll("#round-result .btn:not(.ghost)").length, casa: document.getElementById("btn-battle-home").classList.contains("ghost") }; });
  ok(nome + ": resta solo il risultato, con la trottola che ha vinto", !r.arena && !r.vs && (r.eroe || r.pari), r);
  ok(nome + ": «Prossima battle» si vede senza scorrere, «Torna alla home» è grigio", r.avanti && r.casa, r);
  // Seconda battle: l'arena torna e si combatte di nuovo
  await page.click("#btn-next"); await page.waitForSelector("#ring-overlay.show", { timeout: 8000 });
  await page.click('#ring-tatt button[data-incl="sx"][data-dir="rovescio"]');
  await page.waitForSelector("#ring-tap:not([disabled])", { timeout: 5000 }); await sleep(500); await page.mouse.click(40, viewport.height - 20);
  await page.waitForFunction(() => !document.getElementById("ring-overlay").classList.contains("show"), null, { timeout: 6000 }); await sleep(300);
  ok(nome + ": alla battle dopo l'arena torna", await page.evaluate(() => document.getElementById("arena").getBoundingClientRect().height > 100));
  ok(nome + ": nessun errore JavaScript", errori.length === 0, errori);
}
try {
  await Promise.all([
    prova("iphone12", { width: 390, height: 797 }, {}),
    prova("piccolo-scuro", { width: 375, height: 667 }, { colorScheme: "dark" }),
    prova("ridotto", { width: 390, height: 797 }, { reducedMotion: "reduce" }),
  ]);
} catch (e) { fail++; console.log("FAIL eccezione: " + e.message); } finally { await browser.close(); server.kill(); }
console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0);
