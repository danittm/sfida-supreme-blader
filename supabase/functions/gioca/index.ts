// Funzione "gioca": mosse e risultati delle partite online decisi dal server.
// Il giocatore manda solo l'ordine segreto delle combo e la posizione del suo
// lancio; precisione, fortuna, dadi della battle, punteggi e vincitore li
// calcola il server con lo stesso motore del gioco (../_shared/motore.js,
// copiato da index.html con supabase/scripts/estrai_motore.py).
//
// Azioni (POST JSON, utente con login):
//   { azione: "ordine", tipo: "duello"|"partita", id, gruppo, perm: [0,1,2] }
//   { azione: "mossa",  tipo, id, pos: 0-100, incl?: "sx"|"piatto"|"dx", dir?: "dritto"|"rovescio" }
//     (incl e dir = tattica di lancio; se mancano valgono piatto e dritto)
//   { azione: "risolvi", tipo, id }
//   { azione: "premi" }   sblocca i premi meritati da chi chiama; risposta { presi, nuovi }
//   { azione: "lampo_entra", deck } / { azione: "lampo_stato" } / { azione: "lampo_esci" }   partita lampo:
//     coda tra chi è online, accoppiamento, avversario automatico dopo 30 s; risposta { stato, duello?, mancano?, ora }
//   { azione: "veto", tipo: "partita", id, combo: 0-2 }   partite a 7 dei tornei (con_veto): combo dell'avversario
//     vietata, segreta finché non hanno scelto tutti e due; poi 2 combo a testa, ordine di 2 (perm [0,1])
//   { azione: "reazione", tipo: "duello", id, faccina }   una delle 6 faccine fisse (REAZIONI); risposta { ok }
//   { azione: "sveglia" } dalla funzione "torneo" ogni 5 minuti, con il segreto x-sveglia:
//     turno degli avversari automatici (tabella bot, vedi 20261223000000_bot.sql)
// Risposta: { riga } con la partita aggiornata (e i miei segreti già inseriti),
// più { battle } se in questa chiamata è stata risolta una battle.
import { createClient } from "npm:@supabase/supabase-js@2";
import { inviaPush, SITO } from "../_shared/notifiche.ts";
import {
  PARTS, beyStats, capitanaManca, applicaValori, caricaPezziExtra, cieloStato, percorsoStelle, computeDeckBattle, deckDopoVeto, gamesOfPlayer, onlineBeyForBattle, potereMod, premiDelDeck, premiMeritati, randomLuck, scoreLaunch, unwrapDeck, validateDeck, validTattica,
} from "../_shared/motore.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Tipo = "duello" | "partita";
const TABELLA: Record<Tipo, string> = { duello: "duels", partita: "matches" };

class Errore extends Error {
  constructor(public stato: number, messaggio: string) { super(messaggio); }
}
const risposta = (dati: unknown, stato = 200) => Response.json(dati, { status: stato, headers: cors });

function giocatori(tipo: Tipo, r: any): [string | null, string | null] {
  return tipo === "duello" ? [r.challenger_id, r.opponent_id] : [r.player_a, r.player_b];
}
function giocabile(tipo: Tipo, r: any): boolean {
  if (tipo === "duello") return r.status === "in_corso";
  return !!r.player_b && (r.status === "da_giocare" || r.status === "in_corso");
}
function decksDi(r: any) {
  const a = unwrapDeck(r.deck_a), b = unwrapDeck(r.deck_b);
  return { a: a && !validateDeck(a) ? a : null, b: b && !validateDeck(b) ? b : null };
}
// Combo a giro: 3, oppure 2 nelle partite con il veto (LOGICHE 6 bis)
const misura = (r: any) => (r && r.con_veto ? 2 : 3);
const vetiScoperti = (r: any) => !!r && typeof r.veti?.a === "number" && typeof r.veti?.b === "number";
function permValida(p: unknown, k = 3): p is number[] {
  return Array.isArray(p) && p.length === k && [...p].sort().join() === (k === 2 ? "0,1" : "0,1,2");
}
// Mossa "vera" lasciata nella riga da una versione precedente del gioco
function mossaInRiga(m: any) {
  return m && typeof m === "object" && (typeof m.launch === "number" || typeof m.accuracy === "number") ? m : null;
}
// Tattica del lancio salvata nella mossa (le mosse vecchie sono neutre)
function tatticaDa(m: any) {
  return validTattica({ incl: m && m.incl, dir: m && m.dir });
}
function lanciaDa(m: any): number {
  return typeof m.launch === "number" ? m.launch : m.accuracy;
}

async function leggiRiga(tipo: Tipo, id: string) {
  const { data, error } = await admin.from(TABELLA[tipo]).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Errore(404, "partita non trovata");
  return data;
}
async function leggiSegreti(tipo: Tipo, id: string) {
  const { data, error } = await admin.from("segreti_partita").select("*").eq("tipo", tipo).eq("partita_id", id);
  if (error) throw new Error(error.message);
  const s: Record<string, any> = {};
  for (const row of data ?? []) s[row.lato] = row;
  return s;
}
async function salvaSegreto(tipo: Tipo, id: string, lato: string, campi: Record<string, unknown>) {
  const { error } = await admin.from("segreti_partita").upsert(
    { tipo, partita_id: id, lato, ...campi, aggiornato: new Date().toISOString() },
    { onConflict: "tipo,partita_id,lato" },
  );
  if (error) throw new Error(error.message);
}
// Ordine (permutazione) del gruppo per un lato: dal segreto, o dalla riga se
// la partita era stata iniziata con la versione precedente del gioco.
function ordiniDi(r: any, segreto: any, lato: "a" | "b"): any[] {
  const dallaRiga = (lato === "a" ? r.orders_a : r.orders_b) || [];
  const segreti = (segreto && Array.isArray(segreto.ordini)) ? segreto.ordini : [];
  const n = Math.max(dallaRiga.length, segreti.length);
  const out = [];
  const k = misura(r);
  for (let g = 0; g < n; g++) out.push(permValida(segreti[g], k) ? segreti[g] : (permValida(dallaRiga[g], k) ? dallaRiga[g] : null));
  return out;
}
// La riga come la vede chi chiama: con i SUOI ordini e il SUO lancio veri.
function conIMieiSegreti(r: any, segreti: Record<string, any>, mioLato: "a" | "b") {
  const out = { ...r };
  const s = segreti[mioLato];
  out[mioLato === "a" ? "orders_a" : "orders_b"] = ordiniDi(r, s, mioLato).map((p) => p ?? null);
  const n = (r.battles || []).length + 1;
  const col = mioLato === "a" ? "move_a" : "move_b";
  if (r[col] && s && s.mossa && s.mossa_n === n) out[col] = s.mossa;
  // Il mio veto lo vedo io anche prima che si scoprano
  if (r.con_veto && !vetiScoperti(r) && s && typeof s.veto === "number") out.veti = { ...(r.veti || {}), [mioLato]: s.veto };
  return out;
}

async function fortuna(tipo: Tipo, r: any) {
  const ok = (v: unknown) => typeof v === "number" && v >= 0.10 && v <= 0.65;
  if (ok(r.luck_a) && ok(r.luck_b)) return r;
  const upd: Record<string, number> = {};
  if (!ok(r.luck_a)) upd.luck_a = randomLuck();
  if (!ok(r.luck_b)) upd.luck_b = randomLuck();
  const { data, error } = await admin.from(TABELLA[tipo]).update(upd).eq("id", r.id).select().maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? { ...r, ...upd };
}

async function ordine(tipo: Tipo, r: any, lato: "a" | "b", gruppo: unknown, perm: unknown) {
  if (!giocabile(tipo, r)) throw new Errore(409, "la partita non è in corso");
  if (r.con_veto && !vetiScoperti(r)) throw new Errore(409, "prima scegliete il veto");
  const atteso = Math.floor((r.battles || []).length / misura(r));
  if (gruppo !== atteso) throw new Errore(409, "ordine per un gruppo di battle diverso da quello attuale");
  if (!permValida(perm, misura(r))) throw new Errore(400, "ordine non valido");
  const segreti = await leggiSegreti(tipo, r.id);
  const attuali = ordiniDi(r, segreti[lato], lato);
  if (attuali[atteso]) throw new Errore(409, "ordine già scelto");
  const nuovi = (segreti[lato]?.ordini ?? []).slice();
  nuovi[atteso] = perm;
  await salvaSegreto(tipo, r.id, lato, { ordini: nuovi });
  // Nella riga resta solo il segno "ordine scelto", senza rivelarlo
  const col = lato === "a" ? "orders_a" : "orders_b";
  const segni = (r[col] || []).slice();
  segni[atteso] = true;
  const { error } = await admin.from(TABELLA[tipo]).update({ [col]: segni }).eq("id", r.id);
  if (error) throw new Error(error.message);
}

async function mossa(tipo: Tipo, r: any, lato: "a" | "b", pos: unknown, incl: unknown, dir: unknown) {
  if (!giocabile(tipo, r)) throw new Errore(409, "la partita non è in corso");
  if (typeof pos !== "number" || !isFinite(pos)) throw new Errore(400, "lancio non valido");
  if (incl !== undefined && incl !== "sx" && incl !== "piatto" && incl !== "dx") throw new Errore(400, "inclinazione non valida");
  if (dir !== undefined && dir !== "dritto" && dir !== "rovescio") throw new Errore(400, "direzione non valida");
  const t = validTattica({ incl, dir });
  const decks = decksDi(r);
  if (!decks.a || !decks.b) throw new Errore(409, "le combo non sono ancora pronte");
  const segreti = await leggiSegreti(tipo, r.id);
  const gruppo = Math.floor((r.battles || []).length / misura(r));
  if (!ordiniDi(r, segreti.a, "a")[gruppo] || !ordiniDi(r, segreti.b, "b")[gruppo]) {
    throw new Errore(409, "l'ordine delle combo non è ancora pronto");
  }
  const col = lato === "a" ? "move_a" : "move_b";
  if (r[col]) throw new Errore(409, "hai già lanciato in questa battle");
  const s = scoreLaunch(Math.max(0, Math.min(100, pos)));
  const m = { launch: s.accuracy, pos: s.pos, accuracy: s.accuracy, perfect: !!s.perfect, label: s.label, incl: t.incl, dir: t.dir };
  const n = (r.battles || []).length + 1;
  await salvaSegreto(tipo, r.id, lato, { mossa: m, mossa_n: n });
  const upd: Record<string, unknown> = { [col]: { pronto: true } };
  if (tipo === "partita") upd.status = "in_corso";
  const { data, error } = await admin.from(TABELLA[tipo]).update(upd).eq("id", r.id).is(col, null).neq("status", "finito").select();
  if (error) throw new Error(error.message);
  if (!data || !data.length) throw new Errore(409, "hai già lanciato in questa battle");
}

// Valori dei pezzi con cui è nata la partita (versione 0 = catalogo del gioco)
const VALORI: Record<number, any> = { 0: {} };
async function valoriDi(v: number) {
  if (VALORI[v]) return VALORI[v];
  const { data, error } = await admin.from("valori_gioco").select("valori").eq("versione", v).maybeSingle();
  if (error || !data) throw new Error("valori " + v + " non letti");
  return VALORI[v] = data.valori;
}

// Premi e data di inizio: prima di quella data nessuno sblocca niente
async function leggiPremi() {
  const { data, error } = await admin.from("premi").select("*");
  if (error) throw new Error(error.message);
  return data ?? [];
}
async function tutteLePartite(tabella: string, a: string, b: string, chi: string) {
  const out: any[] = [];
  for (;;) {
    const { data, error } = await admin.from(tabella).select(`id, ${a}, ${b}, score_a, score_b, target, winner, a_tavolino, created_at, battles`)
      .eq("status", "finito").or(`${a}.eq.${chi},${b}.eq.${chi}`).order("created_at").order("id").range(out.length, out.length + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}
async function assegnaPremi(chi: string) {
  const bot = (await botAttivi()).has(chi);
  const [{ data: st }, { data: gia, error }] = await Promise.all([
    admin.from("stagione").select("da").eq("id", 1).maybeSingle(),
    admin.from("premi_presi").select("premio_id").eq("profile_id", chi),
  ]);
  if (error) throw new Error(error.message);
  const presi = bot ? [] : (gia ?? []).map((x: any) => x.premio_id);
  if (!st || new Date(st.da) > new Date()) return { presi, nuovi: [] };
  const [premi, duelli, partite, { data: perc }] = await Promise.all([leggiPremi(),
    tutteLePartite("duels", "challenger_id", "opponent_id", chi), tutteLePartite("matches", "player_a", "player_b", chi),
    admin.from("percorso").select("tappe").eq("profile_id", chi).maybeSingle()]);
  const valide = gamesOfPlayer(duelli, partite, chi, st.da), tutte = gamesOfPlayer(duelli, partite, chi, null);
  const extra = bot ? 0 : percorsoStelle(perc?.tappe ?? {}); // stelle delle tappe del Percorso del Custode
  // Riaccendi il cielo: riepilogo ricalcolato da zero (si può ripetere senza danni). Anche i bot,
  // così sembrano giocatori normali; ma i bot non prendono premi.
  const cielo = cieloStato(valide, new Date().toISOString(), extra);
  const rc = await admin.from("cielo").upsert({ profile_id: chi, stelle: cielo.stelle, capitolo: cielo.capitolo, fiamma: cielo.fiamma, aggiornato_il: new Date().toISOString() });
  if (rc.error) console.error("cielo", rc.error.message);
  if (bot) return { presi: [], nuovi: [] };
  const nuovi = premiMeritati(premi, valide, tutte.length > valide.length, extra).filter((id: string) => !presi.includes(id));
  if (nuovi.length) {
    const r = await admin.from("premi_presi").upsert(nuovi.map((premio_id: string) => ({ profile_id: chi, premio_id })), { onConflict: "profile_id,premio_id", ignoreDuplicates: true });
    if (r.error) throw new Error(r.error.message);
  }
  return { presi: [...presi, ...nuovi], nuovi };
}
// In partita vanno solo i premi sbloccati. Chi gestisce il gioco prova anche gli altri, ma non le bozze.
async function controllaPremi(chi: string, deck: unknown) {
  const usati = premiDelDeck(unwrapDeck(deck));
  if (!usati.length) return;
  const [presi, capo, premi] = await Promise.all([
    admin.from("premi_presi").select("premio_id").eq("profile_id", chi), admin.from("amministratori").select("id").eq("id", chi).maybeSingle(), leggiPremi()]);
  if (presi.error) throw new Error(presi.error.message);
  const miei = new Set((presi.data ?? []).map((x: any) => x.premio_id));
  for (const id of usati) {
    const p = premi.find((x: any) => x.id === id);
    if (!p || !(miei.has(id) || (capo.data && p.stato === "anteprima"))) {
      throw new Errore(409, `«${p && p.stato === "anteprima" ? p.nome : "Un premio"}» non è ancora tuo: cambia quella combo`);
    }
  }
}

async function risolvi(tipo: Tipo, id: string) {
  let r = await leggiRiga(tipo, id);
  if (!r.move_a || !r.move_b || !giocabile(tipo, r)) return null;
  const decks = decksDi(r);
  if (!decks.a || !decks.b) return null;
  r = await fortuna(tipo, r);
  const valori = await valoriDi(r.valori_v || 0), premi = await leggiPremi();
  const segreti = await leggiSegreti(tipo, id);
  const n = (r.battles || []).length + 1;
  const mA = (segreti.a?.mossa_n === n && segreti.a?.mossa) || mossaInRiga(r.move_a);
  const mB = (segreti.b?.mossa_n === n && segreti.b?.mossa) || mossaInRiga(r.move_b);
  if (!mA || !mB) return null;
  // Presa in carico atomica: solo una chiamata risolve questa battle
  const presa = await admin.from(TABELLA[tipo]).update({ move_a: null, move_b: null })
    .eq("id", id).not("move_a", "is", null).not("move_b", "is", null).select();
  if (presa.error) throw new Error(presa.error.message);
  if (!presa.data || !presa.data.length) return null;

  const ordA = ordiniDi(r, segreti.a, "a"), ordB = ordiniDi(r, segreti.b, "b");
  const beyA = onlineBeyForBattle(deckDopoVeto(decks.a, r.veti, "a"), ordA, n);
  const beyB = onlineBeyForBattle(deckDopoVeto(decks.b, r.veti, "b"), ordB, n);
  applicaValori(valori); // da qui al risultato niente attese: i valori sono di questa partita
  caricaPezziExtra(premi);
  const arrivo = r.target || 4;
  const res = computeDeckBattle(beyA, beyB, lanciaDa(mA), lanciaDa(mB), r.luck_a, r.luck_b, decks.a.lega, decks.b.lega,
    tatticaDa(mA), tatticaDa(mB), potereMod(beyA, n, r.score_a, r.score_b, arrivo), potereMod(beyB, n, r.score_b, r.score_a, arrivo),
    r.regola || "normale"); // la regola con cui è nata la partita (LOGICHE 2 bis)
  let sA = r.score_a, sB = r.score_b;
  if (res.winnerSide === 0) sA += res.finish.pts;
  else if (res.winnerSide === 1) sB += res.finish.pts;
  const [idA, idB] = giocatori(tipo, r);
  const battle = {
    n, quando: new Date().toISOString(),
    bey_a: beyA, bey_b: beyB,
    lega_a: res.legaA, lega_b: res.legaB,
    lega_mod_a: res.legaModA, lega_mod_b: res.legaModB,
    c_a: res.cA, c_b: res.cB,
    launch_a: { pos: mA.pos, accuracy: mA.accuracy, perfect: !!mA.perfect, label: mA.label || "", incl: res.tattA.incl, dir: res.tattA.dir },
    launch_b: { pos: mB.pos, accuracy: mB.accuracy, perfect: !!mB.perfect, label: mB.label || "", incl: res.tattB.incl, dir: res.tattB.dir },
    regola: res.regola, reg_mod_a: res.regModA, reg_mod_b: res.regModB,
    urti: res.urti, tatt_mod_a: res.tattModA, tatt_mod_b: res.tattModB, pot_mod_a: res.potModA, pot_mod_b: res.potModB,
    totals: res.totals,
    winner: res.winnerSide === null ? null : (res.winnerSide === 0 ? idA : idB),
    finish: res.finish,
    score_a: sA, score_b: sB,
  };
  const target = r.target || 4;
  const finita = sA >= target || sB >= target;
  const upd = {
    battles: [...(r.battles || []), battle], score_a: sA, score_b: sB,
    status: finita ? "finito" : "in_corso", winner: finita ? (sA >= target ? idA : idB) : null,
  };
  const { error } = await admin.from(TABELLA[tipo]).update(upd).eq("id", id).neq("status", "finito");
  if (error) throw new Error(error.message);
  await admin.from("segreti_partita").update({ mossa: null, mossa_n: null })
    .eq("tipo", tipo).eq("partita_id", id).eq("mossa_n", n);
  // Uno sblocco non riuscito non rovina la partita: si ritenta alla prossima apertura dei premi
  if (finita) await Promise.all([idA, idB].map((x) => assegnaPremi(x!).catch((e) => console.error("premi", e))));
  return battle;
}


// ---------------- Avversari automatici ----------------
// Giocano come una persona: ordine a caso, lancio vicino alla zona perfetta ma
// non sempre preciso, tattica a caso. Fanno la loro mossa appena possono, così
// chi gioca contro di loro non aspetta.
let BOT: Map<string, string> | null = null; // id -> lega
async function botLeghe(): Promise<Map<string, string>> {
  if (BOT) return BOT;
  const { data } = await admin.from("bot").select("profile_id, lega").eq("attivo", true);
  return BOT = new Map((data ?? []).map((b: any) => [b.profile_id, b.lega]));
}
async function botAttivi(): Promise<Set<string>> { return new Set((await botLeghe()).keys()); }
const caso = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function mescola<T>(a: T[]): T[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
// La capitana (LOGICHE 2 ter): almeno una trottola del tipo della propria Lega, solo per le partite che iniziano adesso
// Prima si leggono premi e valori di adesso: una skin vale il tipo della sua Lama, e i valori decidono il tipo di una combo
async function conCapitana(d: any) {
  const [premi, { data: v, error }] = await Promise.all([leggiPremi(),
    admin.from("valori_gioco").select("valori").order("versione", { ascending: false }).limit(1).maybeSingle()]);
  if (error) throw new Error(error.message);
  caricaPezziExtra(premi); applicaValori(v?.valori ?? {});
  const manca = capitanaManca(d);
  if (manca) throw new Errore(400, `Ti manca la capitana: serve almeno una trottola ${({ attacco: "Attacco", difesa: "Difesa", resistenza: "Stamina" } as Record<string, string>)[manca]}. Sistemala in Combo.`);
}
function botDeck(lega: string) {
  for (let t = 0; t < 50; t++) {
    const l = mescola(PARTS.lame.map((x: any) => x.id)), r = mescola(PARTS.ratchet.map((x: any) => x.id)), p = mescola(PARTS.punte.map((x: any) => x.id));
    const combos = [0, 1, 2].map((i) => ({ lama: l[i], ratchet: r[i], punta: p[i] }));
    if (!validateDeck(combos) && !capitanaManca(Object.assign(combos.slice(), { lega }))) return { combos, lega };
  }
  throw new Error("combo del bot non valide");
}
// Fa avanzare il bot finché può: ordine del gruppo, lancio e (dalla sveglia)
// risoluzione. Durante la chiamata di chi gioca il bot prepara solo ordine e
// lancio: la battle la risolve la chiamata stessa, che così la restituisce.
async function botGioca(id: string, risolvere: boolean) {
  const bot = await botAttivi();
  for (let giro = 0; giro < 12; giro++) {
    const r = await leggiRiga("duello", id);
    if (!giocabile("duello", r)) return;
    const dk = decksDi(r); if (!dk.a || !dk.b) return; // combo mancanti: il bot non può giocare
    // Lati in mano ai bot: uno contro un giocatore, tutti e due tra bot
    const lati = (["a", "b"] as const).filter((l) => bot.has(l === "a" ? r.challenger_id : r.opponent_id));
    if (!lati.length) return;
    const segreti = await leggiSegreti("duello", id);
    const gruppo = Math.floor((r.battles || []).length / 3);
    const senzaOrdine = lati.find((l) => !ordiniDi(r, segreti[l], l)[gruppo]);
    if (senzaOrdine) { await ordine("duello", r, senzaOrdine, gruppo, mescola([0, 1, 2])); continue; }
    const pronti = ordiniDi(r, segreti.a, "a")[gruppo] && ordiniDi(r, segreti.b, "b")[gruppo];
    const senzaLancio = pronti && lati.find((l) => !r[l === "a" ? "move_a" : "move_b"]);
    if (senzaLancio) {
      const pos = Math.round(Math.max(35, Math.min(100, 84 + gauss() * 9)));
      await mossa("duello", r, senzaLancio, pos, caso(["sx", "piatto", "piatto", "dx"]), caso(["dritto", "dritto", "rovescio"]));
      continue;
    }
    if (!risolvere || !(await risolvi("duello", id))) return;
    // Tra due bot una battle per giro (ogni 5 minuti): la partita dura come una vera
    if (lati.length === 2) return;
  }
}
async function botProva(id: string, risolvere = true) { try { await botGioca(id, risolvere); } catch (e) { console.error("bot", id, e); } }

// Sfide dirette ai bot: al massimo BOT_GIORNO al giorno per giocatore. Le partite lampo con i bot non hanno limite
// (scelta di Daniele del 19/12): si gioca sempre, ma oltre il tetto del giorno non si guadagnano stelle né XP (motore).
const BOT_GIORNO = 10, BOT_TRA_GIORNO = 4; // partite al giorno: sfide di un giocatore ai bot; dei bot tra loro
// Tutte le righe di una lettura, a pagine da 1000 (il server ne dà al massimo 1000 per volta)
async function tuttePagine(pagina: (da: number) => any): Promise<{ data: any[] }> {
  const out: any[] = [];
  for (;;) {
    const { data, error } = await pagina(out.length);
    if (error) console.error("pagine", error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return { data: out };
  }
}
async function botSveglia(forza = false, subito = false) {
  const leghe = await botLeghe(), ids = [...leghe.keys()];
  if (!ids.length) return { bot: 0 };
  const { data: profili } = await admin.from("profiles").select("id, display_name, username").in("id", ids);
  const nome = new Map((profili ?? []).map((p: any) => [p.id, p]));
  let accettate = 0, mandate = 0;
  // 1. Sfide ricevute dai bot: subito se la chiamata nasce dalla sfida stessa,
  //    altrimenti (giro dei 5 minuti) quelle arrivate da almeno 2 minuti
  let q = admin.from("duels").select("*").eq("status", "pending").in("opponent_id", ids);
  if (!subito) q = q.lt("created_at", new Date(Date.now() - 2 * 60000).toISOString());
  const { data: ricevute } = await q;
  const giaMosse = new Set<string>();
  // Come un giocatore vero, i bot non giocano all'infinito con la stessa persona:
  // al massimo BOT_GIORNO partite al giorno con i bot (tutti insieme) e una alla volta con lo stesso bot.
  // Le sfide in più restano in attesa; dopo 12 ore senza posto il bot rifiuta.
  const umani = [...new Set((ricevute ?? []).map((d: any) => d.challenger_id).filter((x: string) => !leghe.has(x)))];
  const giorno = new Date(Date.now() - 86400000).toISOString();
  const { data: giocate } = umani.length ? await admin.from("duels").select("challenger_id, opponent_id, status, created_at")
    .in("challenger_id", umani).in("opponent_id", ids).in("status", ["in_corso", "finito"]) .gte("created_at", giorno) : { data: [] };
  const oggi = new Map<string, number>(), aperte = new Set<string>();
  for (const g of giocate ?? []) {
    oggi.set(g.challenger_id, (oggi.get(g.challenger_id) ?? 0) + 1);
    if (g.status === "in_corso") aperte.add(g.challenger_id + "|" + g.opponent_id);
  }
  for (const d of (ricevute ?? []).sort((a: any, b: any) => a.created_at < b.created_at ? -1 : 1)) {
    if (!leghe.has(d.challenger_id)) {
      if ((oggi.get(d.challenger_id) ?? 0) >= BOT_GIORNO || aperte.has(d.challenger_id + "|" + d.opponent_id)) {
        if (Date.parse(d.created_at) < Date.now() - 12 * 3600000)
          await admin.from("duels").update({ status: "rifiutato" }).eq("id", d.id).eq("status", "pending");
        continue;
      }
      oggi.set(d.challenger_id, (oggi.get(d.challenger_id) ?? 0) + 1);
      aperte.add(d.challenger_id + "|" + d.opponent_id);
    }
    const deck = botDeck(leghe.get(d.opponent_id)!);
    const { data } = await admin.from("duels").update({ deck_b: deck, opponent_bey: beyStats(deck.combos[0]).dom, status: "in_corso" })
      .eq("id", d.id).eq("status", "pending").select();
    if (!data || !data.length) continue;
    accettate++; giaMosse.add(d.id);
    await botProva(d.id);
    if (leghe.has(d.challenger_id)) continue; // sfida tra bot: nessuna notifica
    const b = nome.get(d.opponent_id);
    await inviaPush(admin, [d.challenger_id], { title: "Sfida accettata!", body: (b?.display_name ?? "Il tuo avversario") + " ha accettato la tua sfida: tocca a te!", url: `${SITO}?apri=duello&id=${encodeURIComponent(d.id)}`, tag: "duello-" + d.id }).catch(() => {});
  }
  // 2. Duelli in corso con un bot: il bot fa la sua parte se manca
  const { data: inCorso } = await admin.from("duels").select("id").eq("status", "in_corso")
    .or(`challenger_id.in.(${ids.join(",")}),opponent_id.in.(${ids.join(",")})`);
  for (const d of inCorso ?? []) if (!giaMosse.has(d.id)) await botProva(d.id);
  // 2 bis. Partite lampo abbandonate (nessuno ha il gioco aperto): il tempo scade anche senza chiamate
  const { data: lampi } = await admin.from("duels").select("id").eq("lampo", true).eq("status", "in_corso").lt("scade_il", new Date().toISOString());
  for (const d of lampi ?? []) await lampoTempo(d.id).catch((e) => console.error("lampo", d.id, e));
  // 3. Sfide nuove: tra le 9 e le 21, una ogni 2 giorni al massimo per chi ha giocato negli ultimi 7 giorni
  const ora = Number(new Intl.DateTimeFormat("it-IT", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Rome" }).format(new Date()));
  if (!subito && (forza || (ora >= 9 && ora < 21))) {
    const sette = new Date(Date.now() - 7 * 86400000).toISOString(), due = new Date(Date.now() - 2 * 86400000).toISOString();
    const [dd, mm, nuovi] = await Promise.all([
      tuttePagine((da) => admin.from("duels").select("id, challenger_id, opponent_id").gte("updated_at", sette).order("id").range(da, da + 999)),
      // le partite di torneo non hanno updated_at: conta quando sono nate, e solo se si è giocato davvero
      tuttePagine((da) => admin.from("matches").select("id, player_a, player_b").gte("created_at", sette).neq("battles", "[]").order("id").range(da, da + 999)),
      admin.from("profiles").select("id").gte("created_at", sette),
    ]);
    const attivi = new Set<string>();
    for (const x of dd.data ?? []) { attivi.add(x.challenger_id); attivi.add(x.opponent_id); }
    for (const x of mm.data ?? []) { if (x.player_a) attivi.add(x.player_a); if (x.player_b) attivi.add(x.player_b); }
    for (const x of nuovi.data ?? []) attivi.add(x.id);
    for (const b of ids) attivi.delete(b);
    if (attivi.size) {
      const lista = [...attivi];
      const pezzi: string[][] = []; for (let i = 0; i < lista.length; i += 100) pezzi.push(lista.slice(i, i + 100));
      const [prof, { data: recenti }, { data: capi }] = await Promise.all([
        Promise.all(pezzi.map((x) => admin.from("profiles").select("id, display_name, username, eliminato").in("id", x)))
          .then((rr) => rr.flatMap((r: any) => r.data ?? [])),
        // A pagine da 1000: il server ne dà al massimo 1000 per volta, e con tante partite ai bot
        // chi ha appena giocato rischierebbe di non risultare occupato (e di ricevere un'altra sfida)
        tuttePagine((da) => admin.from("duels").select("id, challenger_id, opponent_id, status, created_at")
          .or(`challenger_id.in.(${ids.join(",")}),opponent_id.in.(${ids.join(",")})`)
          .or(`created_at.gte.${due},status.in.(pending,in_corso)`)
          .order("id").range(da, da + 999)),
        admin.from("amministratori").select("id"),
      ]);
      const occupati = new Set<string>();
      for (const x of recenti ?? []) { occupati.add(x.challenger_id); occupati.add(x.opponent_id); }
      for (const x of capi ?? []) occupati.add(x.id); // chi gestisce il gioco non riceve sfide dai bot
      for (const p of mescola(prof)) {
        if (p.eliminato || !p.username || occupati.has(p.id)) continue;
        if (!forza && Math.random() > 1 / 12) continue; // in media entro un'ora: non tutti nello stesso momento
        const b = caso(ids), bp = nome.get(b), deck = botDeck(leghe.get(b)!);
        if (!bp?.username) continue;
        const { data, error } = await admin.from("duels").insert({
          challenger_id: b, opponent_id: p.id, challenger_name: bp.display_name, opponent_name: p.display_name,
          challenger_username: bp.username, opponent_username: p.username,
          challenger_bey: beyStats(deck.combos[0]).dom, deck_a: deck, luck_a: randomLuck(), luck_b: randomLuck(),
          orders_a: [], orders_b: [], score_a: 0, score_b: 0, target: 4, battles: [], status: "pending",
        }).select("id");
        if (error || !data?.length) { if (error) console.error("bot sfida", error.message); continue; }
        mandate++;
        await inviaPush(admin, [p.id], { title: "Nuova sfida!", body: bp.display_name + " (@" + bp.username + ") ti ha sfidato in un Duello 1 contro 1!", url: `${SITO}?apri=sfide`, tag: "sfida-" + data[0].id }).catch(() => {});
      }
    }
  }
  // 4. Sfide tra bot, per lo storico: tra le 8 e le 23, in media una ogni 3 ore,
  //    una sola aperta alla volta e al massimo BOT_TRA_GIORNO al giorno
  let traBot = 0;
  if (!subito && ids.length > 1 && (forza || (ora >= 8 && ora < 23 && Math.random() < 1 / 36))) {
    const [{ count: aperteTra }, { count: oggiTra }] = await Promise.all([
      admin.from("duels").select("id", { count: "exact", head: true })
        .in("status", ["pending", "in_corso"]).in("challenger_id", ids).in("opponent_id", ids),
      admin.from("duels").select("id", { count: "exact", head: true })
        .in("challenger_id", ids).in("opponent_id", ids).gte("created_at", new Date(Date.now() - 86400000).toISOString()),
    ]);
    if ((aperteTra ?? 0) < 1 && (oggiTra ?? 0) < BOT_TRA_GIORNO) {
      const [x, y] = mescola(ids), px = nome.get(x), py = nome.get(y), deck = botDeck(leghe.get(x)!);
      if (px?.username && py?.username) {
        const { error } = await admin.from("duels").insert({
          challenger_id: x, opponent_id: y, challenger_name: px.display_name, opponent_name: py.display_name,
          challenger_username: px.username, opponent_username: py.username,
          challenger_bey: beyStats(deck.combos[0]).dom, deck_a: deck, luck_a: randomLuck(), luck_b: randomLuck(),
          orders_a: [], orders_b: [], score_a: 0, score_b: 0, target: 4, battles: [], status: "pending",
        });
        if (error) console.error("bot contro bot", error.message); else traBot++;
      }
    }
  }
  return { bot: ids.length, accettate, in_corso: (inCorso ?? []).length, mandate, tra_bot: traBot };
}

// ---------------- Partita lampo ----------------
// «Gioca ora»: coda (tabella coda_lampo, solo il server scrive), accoppiamento atomico nel database
// (lampo_accoppia), dopo 15 secondi un avversario automatico (senza limite al giorno; 30 fino al 22/12, Daniele: «troppi»).
// In partita: 30 s per l'ordine, 20 s per ogni lancio (più il tempo per guardare la battle).
// Se il tempo finisce il server gioca al posto di chi manca: ordine a caso, lancio al centro.
// Due mosse saltate di fila: partita persa a tavolino (niente XP né stelle per nessuno).
const LAMPO_ATTESA = 15, LAMPO_ORDINE = 30, LAMPO_LANCIO = 20, LAMPO_VISTA = 30; // secondi (la battle si guarda con la telecronaca che rallenta l'azione: circa 25 s)
const tra = (sec: number) => new Date(Date.now() + sec * 1000).toISOString();
async function lampoDuelloAperto(io: string) {
  const { data } = await admin.from("duels").select("id").eq("lampo", true).eq("status", "in_corso")
    .or(`challenger_id.eq.${io},opponent_id.eq.${io}`).limit(1);
  return data && data[0] ? data[0].id as string : null;
}
async function lampoEntra(io: string, deck: unknown) {
  const d = unwrapDeck(deck);
  if (!d || validateDeck(d)) throw new Errore(400, "Prima prepara le tue 3 combo.");
  await conCapitana(d);
  await controllaPremi(io, deck);
  for (const cosa of ["gioca", "duelli"]) {
    const { data: perche, error } = await admin.rpc("blocco_regia", { p_chi: io, p_cosa: cosa });
    if (error) throw new Error(error.message);
    if (perche) throw new Errore(423, perche);
  }
  const aperto = await lampoDuelloAperto(io);
  if (aperto) return { stato: "pronto", duello: aperto };
  const { data: c } = await admin.from("coda_lampo").select("profile_id, duello_id").eq("profile_id", io).maybeSingle();
  const riga = c ? { deck, visto_il: new Date().toISOString() } : { profile_id: io, deck, entrata: new Date().toISOString(), visto_il: new Date().toISOString(), duello_id: null };
  const { error } = c ? await admin.from("coda_lampo").update(riga).eq("profile_id", io) : await admin.from("coda_lampo").insert(riga);
  if (error) throw new Error(error.message);
  return await lampoStato(io);
}
async function lampoStato(io: string): Promise<Record<string, unknown>> {
  const { data: c } = await admin.from("coda_lampo").select("*").eq("profile_id", io).maybeSingle();
  if (!c) { const aperto = await lampoDuelloAperto(io); return aperto ? { stato: "pronto", duello: aperto } : { stato: "fuori" }; }
  const pronto = async (id: string) => { await admin.from("coda_lampo").delete().eq("profile_id", io); return { stato: "pronto", duello: id }; };
  if (c.duello_id) return await pronto(c.duello_id);
  await admin.from("coda_lampo").update({ visto_il: new Date().toISOString() }).eq("profile_id", io);
  const { data: d, error } = await admin.rpc("lampo_accoppia", { p_io: io });
  if (error) throw new Error(error.message);
  if (d) return await pronto(d as string);
  const atteso = (Date.now() - Date.parse(c.entrata)) / 1000;
  if (atteso < LAMPO_ATTESA) return { stato: "attesa", mancano: Math.ceil(LAMPO_ATTESA - atteso) };
  // Nessuno libero: esco dalla coda (se nel frattempo nessuno mi ha preso) e gioca un bot, se si può
  const { data: tolta } = await admin.from("coda_lampo").delete().eq("profile_id", io).is("duello_id", null).select();
  if (!tolta || !tolta.length) return await lampoStato(io);
  const leghe = await botLeghe(), ids = [...leghe.keys()];
  if (!ids.length) return { stato: "nessuno" };
  // Nessun limite al giorno: solo un bot già in partita con me non è libero
  const { data: giocate } = await admin.from("duels").select("opponent_id, status").eq("challenger_id", io).in("opponent_id", ids)
    .eq("status", "in_corso");
  const occupati = new Set((giocate ?? []).filter((g: any) => g.status === "in_corso").map((g: any) => g.opponent_id));
  const liberi = ids.filter((b) => !occupati.has(b));
  if (!liberi.length) return { stato: "nessuno" };
  const b = caso(liberi), botDk = botDeck(leghe.get(b)!);
  const { data: pp } = await admin.from("profiles").select("id, display_name, username").in("id", [io, b]);
  const p = (pp ?? []).find((x: any) => x.id === io), q = (pp ?? []).find((x: any) => x.id === b);
  const { data: nuovo, error: e2 } = await admin.from("duels").insert({
    challenger_id: io, opponent_id: b, challenger_name: p?.display_name ?? "Custode", opponent_name: q?.display_name ?? "Custode",
    challenger_username: p?.username ?? "", opponent_username: q?.username ?? "", deck_a: c.deck, deck_b: botDk,
    opponent_bey: beyStats(botDk.combos[0]).dom, luck_a: randomLuck(), luck_b: randomLuck(),
    status: "in_corso", target: 4, lampo: true, scade_il: tra(LAMPO_ORDINE),
  }).select("id");
  if (e2 || !nuovo?.length) throw new Error(e2?.message ?? "duello lampo non creato");
  await botProva(nuovo[0].id, false);
  return { stato: "pronto", duello: nuovo[0].id, bot: true };
}
// Rivincita (segnalazione di Daniele del 22/12: contro un bot «non partiva»). Contro un avversario automatico
// la rivincita la crea e la accetta subito il server, e chi la chiede entra direttamente nella partita nuova:
// prima diventava una sfida «in attesa» che il bot accettava solo alla sveglia (nel cantiere mai).
// Dopo una partita lampo la rivincita è un'altra partita lampo (senza limite al giorno); dopo una sfida diretta
// è una sfida diretta, nel limite di BOT_GIORNO al giorno. Contro una persona risponde «umano»: il sito manda
// la sfida normale, che l'altro deve accettare.
async function rivincita(io: string, id: unknown, deck: unknown) {
  if (typeof id !== "string") throw new Errore(400, "id mancante");
  const r = await leggiRiga("duello", id);
  if (!r || (r.challenger_id !== io && r.opponent_id !== io)) throw new Errore(403, "non autorizzato");
  if (r.status !== "finito") throw new Errore(409, "la partita non è ancora finita");
  const altro = r.challenger_id === io ? r.opponent_id : r.challenger_id;
  const leghe = await botLeghe();
  if (!leghe.has(altro)) return { stato: "umano" };
  caricaPezziExtra(await leggiPremi()); // una skin conta come la sua Lama anche nei controlli
  const d = unwrapDeck(deck);
  if (!d || validateDeck(d)) throw new Errore(400, "Prima prepara le tue 3 combo.");
  await conCapitana(d);
  await controllaPremi(io, deck);
  for (const cosa of ["gioca", "duelli"]) {
    const { data: perche, error } = await admin.rpc("blocco_regia", { p_chi: io, p_cosa: cosa });
    if (error) throw new Error(error.message);
    if (perche) throw new Errore(423, perche);
  }
  // Una sola partita alla volta con lo stesso bot: se c'è già (doppio tocco), si entra in quella
  const { data: aperta } = await admin.from("duels").select("id, lampo").eq("status", "in_corso")
    .or(`and(challenger_id.eq.${io},opponent_id.eq.${altro}),and(challenger_id.eq.${altro},opponent_id.eq.${io})`).limit(1);
  if (aperta && aperta[0]) return { stato: "pronto", duello: aperta[0].id, lampo: !!aperta[0].lampo };
  const lampo = !!r.lampo;
  if (!lampo) {
    const { data: giocate } = await tuttePagine((da) => admin.from("duels").select("id").eq("challenger_id", io).in("opponent_id", [...leghe.keys()])
      .in("status", ["in_corso", "finito"]).gte("created_at", new Date(Date.now() - 86400000).toISOString()).range(da, da + 999));
    if (giocate.length >= BOT_GIORNO) throw new Errore(429, "Per oggi hai già giocato tante sfide dirette con i Custodi automatici: con «⚡ Gioca ora» puoi continuare quando vuoi.");
  }
  const botDk = botDeck(leghe.get(altro)!);
  const { data: pp } = await admin.from("profiles").select("id, display_name, username").in("id", [io, altro]);
  const p = (pp ?? []).find((x: any) => x.id === io), q = (pp ?? []).find((x: any) => x.id === altro);
  const { data: nuovo, error } = await admin.from("duels").insert({
    challenger_id: io, opponent_id: altro, challenger_name: p?.display_name ?? "Custode", opponent_name: q?.display_name ?? "Custode",
    challenger_username: p?.username ?? "", opponent_username: q?.username ?? "", deck_a: deck, deck_b: botDk,
    challenger_bey: beyStats(d[0]).dom, opponent_bey: beyStats(botDk.combos[0]).dom, luck_a: randomLuck(), luck_b: randomLuck(),
    status: "in_corso", target: 4, ...(lampo ? { lampo: true, scade_il: tra(LAMPO_ORDINE) } : {}),
  }).select("id");
  if (error || !nuovo?.length) throw new Error(error?.message ?? "rivincita non creata");
  await botProva(nuovo[0].id, false);
  return { stato: "pronto", duello: nuovo[0].id, lampo };
}
// Fase della partita: quante battle e se gli ordini del gruppo ci sono già
function lampoFase(r: any) {
  const n = (r.battles || []).length, g = Math.floor(n / 3);
  return { n, lancio: !!((r.orders_a || [])[g] && (r.orders_b || [])[g]) };
}
// Dopo ogni passo: se la fase è cambiata, nuovo tempo per la mossa che manca
async function lampoAvanza(prima: any, id: string) {
  const r = await leggiRiga("duello", id);
  if (!r.lampo || r.status !== "in_corso") return;
  const a = lampoFase(prima), b = lampoFase(r);
  if (a.n === b.n && a.lancio === b.lancio) return;
  const sec = (b.n > a.n ? LAMPO_VISTA : 0) + (b.lancio ? LAMPO_LANCIO : LAMPO_ORDINE);
  await admin.from("duels").update({ scade_il: tra(sec) }).eq("id", id).eq("status", "in_corso");
}
// Tempo scaduto: il server gioca per chi manca. Si può ripetere senza danni (presa in carico sulla scadenza).
async function lampoTempo(id: string) {
  const r = await leggiRiga("duello", id);
  if (!r.lampo || r.status !== "in_corso" || !r.scade_il || Date.parse(r.scade_il) > Date.now()) return false;
  const presa = await admin.from("duels").update({ scade_il: tra(LAMPO_LANCIO) }).eq("id", id).eq("scade_il", r.scade_il).select();
  if (!presa.data || !presa.data.length) return false;
  const segreti = await leggiSegreti("duello", id), f = lampoFase(r), g = Math.floor(f.n / 3);
  const salta: Record<string, number> = { a: r.saltate_a, b: r.saltate_b }, colpa: string[] = [];
  for (const l of ["a", "b"] as const) {
    if (!f.lancio) { if (!ordiniDi(r, segreti[l], l)[g]) { await ordine("duello", await leggiRiga("duello", id), l, g, mescola([0, 1, 2])); colpa.push(l); } }
    else if (!r[l === "a" ? "move_a" : "move_b"]) { await mossa("duello", await leggiRiga("duello", id), l, 50, "piatto", "dritto"); colpa.push(l); }
  }
  for (const l of colpa) salta[l]++;
  const fuori = colpa.filter((l) => salta[l] >= 2);
  if (fuori.length) {
    // Due mosse saltate di fila: persa a tavolino (se tutti e due, vince chi ha più punti; pari = lo sfidante perde)
    const perde = fuori.length === 1 ? fuori[0] : (r.score_a > r.score_b ? "b" : "a");
    await admin.from("duels").update({ status: "finito", a_tavolino: true, winner: perde === "a" ? r.opponent_id : r.challenger_id, saltate_a: salta.a, saltate_b: salta.b, move_a: null, move_b: null })
      .eq("id", id).eq("status", "in_corso");
    return true;
  }
  await admin.from("duels").update({ saltate_a: salta.a, saltate_b: salta.b }).eq("id", id);
  await risolvi("duello", id);
  await lampoAvanza(r, id);
  return true;
}

// ---------------- Veto nelle partite a 7 ----------------
// Ognuno vieta in segreto una combo dell'avversario; quando hanno scelto tutti e due si scoprono insieme.
async function veto(r: any, lato: "a" | "b", combo: unknown) {
  if (!r.con_veto) throw new Errore(409, "in questa partita non c'è il veto");
  if (!giocabile("partita", r) || (r.battles || []).length) throw new Errore(409, "il veto si sceglie prima della prima battle");
  if (vetiScoperti(r)) throw new Errore(409, "i veti sono già scoperti");
  if (combo !== 0 && combo !== 1 && combo !== 2) throw new Errore(400, "combo non valida");
  const s0 = await leggiSegreti("partita", r.id);
  if (typeof s0[lato]?.veto === "number") throw new Errore(409, "hai già scelto il veto");
  await salvaSegreto("partita", r.id, lato, { veto: combo });
  // Segni «ha scelto», poi (ricontrollando, così due scelte insieme non si perdono) i veti scoperti
  for (let i = 0; i < 2; i++) {
    const s = await leggiSegreti("partita", r.id);
    const va = s.a?.veto, vb = s.b?.veto, tutti = typeof va === "number" && typeof vb === "number";
    const veti = tutti ? { a: va, b: vb } : { ...(typeof va === "number" ? { a: true } : {}), ...(typeof vb === "number" ? { b: true } : {}) };
    let q = admin.from("matches").update({ veti }).eq("id", r.id);
    // i soli segni non devono coprire veti già scoperti da una chiamata arrivata insieme
    if (!tutti) for (const x of [0, 1, 2]) q = q.not("veti", "cs", JSON.stringify({ a: x }));
    const { error } = await q;
    if (error) throw new Error(error.message);
    if (tutti) break;
  }
}

// ---------------- Reazioni in partita ----------------
// Sei faccine fisse, niente testo. Solo chi gioca il duello, mentre è in corso o nei 5 minuti dopo la fine;
// al massimo una ogni 3 secondi e 20 a partita a testa.
const REAZIONI = ["applauso", "wow", "fuoco", "stretta", "fiu", "festa"], REAZ_OGNI = 3, REAZ_MAX = 20;
async function reazione(io: string, r: any, faccina: unknown) {
  if (typeof faccina !== "string" || !REAZIONI.includes(faccina)) throw new Errore(400, "faccina non valida");
  const aperta = r.status === "in_corso" || (r.status === "finito" && Date.parse(r.updated_at) > Date.now() - 5 * 60000);
  if (!aperta) throw new Errore(409, "la partita non è in corso");
  const { data: perche } = await admin.rpc("blocco_regia", { p_chi: io, p_cosa: "gioca" });
  if (perche) throw new Errore(423, perche);
  const { data: mie, error } = await admin.from("reazioni").select("creata_il").eq("duello_id", r.id).eq("da", io).order("creata_il", { ascending: false });
  if (error) throw new Error(error.message);
  if ((mie ?? []).length >= REAZ_MAX) throw new Errore(429, "hai già mandato tutte le reazioni di questa partita");
  if (mie && mie[0] && Date.parse(mie[0].creata_il) > Date.now() - REAZ_OGNI * 1000) throw new Errore(429, "aspetta un attimo prima della prossima");
  const ins = await admin.from("reazioni").insert({ duello_id: r.id, da: io, faccina });
  if (ins.error) throw new Error(ins.error.message);
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    BOT = null; // l'elenco dei bot si rilegge a ogni chiamata
    const body = await req.json().catch(() => ({}));
    if (body.azione === "sveglia") {
      const { data } = await admin.from("sveglia").select("segreto").eq("id", 1).maybeSingle();
      if (!data?.segreto || (req.headers.get("x-sveglia") ?? "") !== data.segreto) return risposta({ error: "non autorizzato" }, 403);
      return risposta(await botSveglia(body.forza === true, body.subito === true)); // forza: solo per le prove, salta orario e sorteggio
    }
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await admin.auth.getUser(jwt);
    const io = auth?.user?.id;
    if (!io) return risposta({ error: "login richiesto" }, 401);

    if (body.azione === "premi") return risposta(await assegnaPremi(io));
    if (body.azione === "lampo_entra") return risposta({ ...(await lampoEntra(io, body.deck)), ora: new Date().toISOString() });
    if (body.azione === "lampo_stato") return risposta({ ...(await lampoStato(io)), ora: new Date().toISOString() });
    if (body.azione === "rivincita") return risposta({ ...(await rivincita(io, body.id, body.deck)), ora: new Date().toISOString() });
    if (body.azione === "lampo_esci") { await admin.from("coda_lampo").delete().eq("profile_id", io).is("duello_id", null); return risposta({ stato: "fuori", ora: new Date().toISOString() }); }
    const tipo = body.tipo as Tipo;
    if (tipo !== "duello" && tipo !== "partita") throw new Errore(400, "tipo non valido");
    if (typeof body.id !== "string") throw new Errore(400, "id mancante");

    caricaPezziExtra(await leggiPremi()); // una skin conta come la sua Lama anche nei controlli
    let r = await leggiRiga(tipo, body.id);
    const [idA, idB] = giocatori(tipo, r);
    const lato: "a" | "b" | null = io === idA ? "a" : io === idB ? "b" : null;
    if (!lato) return risposta({ error: "non autorizzato" }, 403);

    if (body.azione === "veto") {
      if (tipo !== "partita") throw new Errore(400, "il veto c'è solo nelle partite dei tornei");
      const { data: perche } = await admin.rpc("blocco_regia", { p_chi: io, p_cosa: "gioca" });
      if (perche) throw new Errore(423, perche);
      await veto(r, lato, body.combo);
      r = await leggiRiga(tipo, body.id);
      return risposta({ riga: conIMieiSegreti(r, await leggiSegreti(tipo, body.id), lato) });
    }
    if (body.azione === "reazione") {
      if (tipo !== "duello") throw new Errore(400, "le reazioni ci sono solo nei duelli");
      return risposta(await reazione(io, r, body.faccina));
    }
    if (body.azione === "ordine" || body.azione === "mossa") {
      const { data: perche, error } = await admin.rpc("blocco_regia", { p_chi: io, p_cosa: "gioca" });
      if (error) throw new Error(error.message);
      if (perche) throw new Errore(423, perche);
      await controllaPremi(io, lato === "a" ? r.deck_a : r.deck_b);
    }
    if (tipo === "duello" && r.lampo) { await lampoTempo(body.id); r = await leggiRiga(tipo, body.id); }
    const prima = r;
    if (tipo === "duello" && body.azione === "mossa") { await botProva(body.id, false); r = await leggiRiga(tipo, body.id); }
    if (body.azione === "ordine") await ordine(tipo, r, lato, body.gruppo, body.perm);
    else if (body.azione === "mossa") await mossa(tipo, r, lato, body.pos, body.incl, body.dir);
    else if (body.azione !== "risolvi") throw new Errore(400, "azione non valida");

    if (tipo === "duello") await botProva(body.id, false); // contro un bot: tocca subito a lui
    const battle = await risolvi(tipo, body.id);
    if (battle && tipo === "duello") await botProva(body.id, false); // e prepara la battle dopo
    if (tipo === "duello" && prima.lampo) {
      if (body.azione === "ordine" || body.azione === "mossa") await admin.from("duels").update({ ["saltate_" + lato]: 0 }).eq("id", body.id).eq("status", "in_corso");
      await lampoAvanza(prima, body.id);
    }
    r = await leggiRiga(tipo, body.id);
    const segreti = await leggiSegreti(tipo, body.id);
    return risposta({ riga: conIMieiSegreti(r, segreti, lato), battle });
  } catch (e) {
    if (e instanceof Errore) return risposta({ error: e.message }, e.stato);
    console.error(e);
    return risposta({ error: "errore interno" }, 500);
  }
});
