// Attrezzi comuni alle prove sulla SOLA copia locale.
import { execSync } from "child_process";
const env = Object.fromEntries(execSync("supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  .split("\n").map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
export const API = env.API_URL, ANON = env.ANON_KEY, SERVICE = env.SERVICE_ROLE_KEY, PW = "Prova-locale-123";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API || "")) { console.log("Non è la copia locale: mi fermo"); process.exit(1); }
let pass = 0, fail = 0;
export const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); } };
export const fine = () => { console.log(`${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0); };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adminH = { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" };
export async function rest(path, opts = {}, tok = null) {
  const h = tok ? { apikey: ANON, Authorization: "Bearer " + tok, "Content-Type": "application/json" } : adminH;
  const r = await fetch(API + "/rest/v1/" + path, { ...opts, headers: { ...h, Prefer: "return=representation", ...(opts.headers || {}) } });
  const t = await r.text();
  return { status: r.status, data: t ? JSON.parse(t) : null };
}
export const post = (tab, riga, tok) => rest(tab, { method: "POST", body: JSON.stringify(riga) }, tok);
export const patch = (q, riga, tok) => rest(q, { method: "PATCH", body: JSON.stringify(riga) }, tok);
export async function funzione(nome, body, tok = null, extra = {}) {
  const r = await fetch(API + "/functions/v1/" + nome, { method: "POST", headers: { apikey: ANON, "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}), ...extra }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) };
}
export const run = Date.now().toString(36);
export async function accedi(email) {
  return (await (await fetch(API + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: ANON, "Content-Type": "application/json" }, body: JSON.stringify({ email, password: PW }) })).json()).access_token;
}
// senzaProfilo: solo l'account, come un giocatore che deve ancora registrarsi
export async function utente(n, senzaProfilo = false) {
  const email = `${n.toLowerCase()}-${run}@test.local`;
  const u = await (await fetch(API + "/auth/v1/admin/users", { method: "POST", headers: adminH, body: JSON.stringify({ email, password: PW, email_confirm: true }) })).json();
  if (senzaProfilo) return { id: u.id, nome: n, email, tok: await accedi(email) };
  const p = await post("profiles", { id: u.id, display_name: n + "-" + run.slice(-4), username: n.toLowerCase() + run });
  if (p.status >= 300) throw new Error(JSON.stringify(p));
  return { id: u.id, nome: p.data[0].display_name, email, tok: await accedi(email) };
}
// Account «di prima» del 23/12/2026: per le prove di Tornei e Club, che per i nuovi si aprono dopo 2 e 3 partite (percorso-locale)
export const comePrima = (...us) => Promise.all(us.map((u) => patch("profiles?id=eq." + u.id, { created_at: "2026-12-20T10:00:00+01:00" })));
export const DECK = { combos: [{ lama: "squalo", ratchet: "5-70", punta: "rush" }, { lama: "cavaliere", ratchet: "4-60", punta: "needle" }, { lama: "mago", ratchet: "3-60", punta: "ball" }], lega: null };
let k = 0;
export const codice = () => ("Z" + (k++).toString(36).padStart(2, "0") + run.slice(-3)).toUpperCase();
export const iscrivi = (t, u) => post("tournament_players", { tournament_id: t.id, profile_id: u.id, display_name: u.nome, bey_type: "attacco", deck: DECK }, u.tok);
export const torneoDi = async (id) => (await rest("tournaments?id=eq." + id)).data[0];
// Apre il sito locale a misura di iPhone, già dentro con l'account dato.
export async function apriSito(browser, url, u, errori) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, deviceScaleFactor: 2, timezoneId: "Europe/Rome", locale: "it-IT" });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text())) errori.push(m.text()); });
  page.on("pageerror", (e) => errori.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem("ssb_tutorial", JSON.stringify({ never: true })); } catch (e) {} });
  await page.goto(url);
  await page.waitForFunction(() => window.supabase);
  await page.evaluate(async ({ email, pw, api, anon }) => {
    await window.supabase.createClient(api, anon).auth.signInWithPassword({ email, password: pw });
  }, { email: u.email, pw: PW, api: API, anon: ANON });
  await page.reload(); await sleep(2500);
  return page;
}
