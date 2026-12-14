// Un nuovo iscritto con un nome da giocatore già usato deve entrare lo stesso. SOLO copia locale.
// Uso: PW_DIR=… node supabase/tests/nome-doppio.mjs
import { spawn } from "child_process";
import { createRequire } from "module";
import { ok, fine, sleep, rest, run } from "./aiuto.mjs";
const { chromium } = createRequire(process.env.PW_DIR + "/")("playwright");
const srv = spawn("python3", ["-m", "http.server", "8773", "--bind", "127.0.0.1"], { stdio: "ignore" }); await sleep(900);
const MAIL = "http://127.0.0.1:54324/api/v1", nome = "Doppio" + run.slice(-5), browser = await chromium.launch();
async function iscrivi(nick, k) {
  const p = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), email = `doppio${k}${run}@test.local`;
  await p.addInitScript(() => localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })));
  await p.goto("http://127.0.0.1:8773/index.html"); await sleep(1000); await p.click("#auth-tab-register");
  await p.fill("#onl-name", nick); if (k !== 3) await p.fill("#onl-username", `dop${k}${run}`); await p.fill("#onl-email", email); await p.click("#btn-onl-register");
  let code; for (let i = 0; i < 30 && !code; i++) { await sleep(400); const m = (await (await fetch(`${MAIL}/search?query=${encodeURIComponent("to:" + email)}`)).json()).messages?.[0]; if (m) code = ((await (await fetch(`${MAIL}/message/${m.ID}`)).json()).Text || "").match(/\b\d{6}\b/)?.[0]; }
  await p.fill("#onl-code", code || ""); await p.click("#btn-onl-verify");
  const dentro = await p.waitForFunction(() => document.getElementById("account-logged").style.display === "block", null, { timeout: 10000 }).then(() => true, () => false);
  await sleep(800); return { dentro, nome: await p.textContent("#acct-displayname"), user: await p.textContent("#acct-username") };
}
try {
  const a = await iscrivi(nome, 1); ok("primo: entra col suo nome", a.dentro && a.nome === nome, a);
  const b = await iscrivi(nome.toLowerCase(), 2); ok("secondo con lo stesso nome: entra con il 2", b.dentro && b.nome === nome.toLowerCase() + " 2" && b.user === "@dop2" + run, b);
  const c = await iscrivi(nome, 3); ok("terzo, senza @nome: entra con il 3", c.dentro && c.nome === nome + " 3" && /^@\w+/.test(c.user), c);
  ok("un solo profilo a testa", (await rest(`profiles?display_name=ilike.${nome}*&select=id`)).data.length === 3);
} catch (e) { ok("eccezione", false, e.message.slice(0, 300)); }
await browser.close(); srv.kill(); fine();
