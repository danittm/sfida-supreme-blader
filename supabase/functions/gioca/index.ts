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
// Risposta: { riga } con la partita aggiornata (e i miei segreti già inseriti),
// più { battle } se in questa chiamata è stata risolta una battle.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  applicaValori, caricaPezziExtra, computeDeckBattle, gamesOfPlayer, onlineBeyForBattle, potereMod, premiDelDeck, premiMeritati, randomLuck, scoreLaunch, unwrapDeck, validateDeck, validTattica,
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
function permValida(p: unknown): p is number[] {
  return Array.isArray(p) && p.length === 3 && [...p].sort().join() === "0,1,2";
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
  for (let g = 0; g < n; g++) out.push(permValida(segreti[g]) ? segreti[g] : (permValida(dallaRiga[g]) ? dallaRiga[g] : null));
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
  const atteso = Math.floor((r.battles || []).length / 3);
  if (gruppo !== atteso) throw new Errore(409, "ordine per un gruppo di battle diverso da quello attuale");
  if (!permValida(perm)) throw new Errore(400, "ordine non valido");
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
  const gruppo = Math.floor((r.battles || []).length / 3);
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
    const { data, error } = await admin.from(tabella).select(`id, ${a}, ${b}, score_a, score_b, target, winner, a_tavolino, created_at`)
      .eq("status", "finito").or(`${a}.eq.${chi},${b}.eq.${chi}`).order("created_at").order("id").range(out.length, out.length + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}
async function assegnaPremi(chi: string) {
  const [{ data: st }, { data: gia, error }] = await Promise.all([
    admin.from("stagione").select("da").eq("id", 1).maybeSingle(),
    admin.from("premi_presi").select("premio_id").eq("profile_id", chi),
  ]);
  if (error) throw new Error(error.message);
  const presi = (gia ?? []).map((x: any) => x.premio_id);
  if (!st || new Date(st.da) > new Date()) return { presi, nuovi: [] };
  const [premi, duelli, partite] = await Promise.all([leggiPremi(),
    tutteLePartite("duels", "challenger_id", "opponent_id", chi), tutteLePartite("matches", "player_a", "player_b", chi)]);
  const valide = gamesOfPlayer(duelli, partite, chi, st.da), tutte = gamesOfPlayer(duelli, partite, chi, null);
  const nuovi = premiMeritati(premi, valide, tutte.length > valide.length).filter((id: string) => !presi.includes(id));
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
  const beyA = onlineBeyForBattle(decks.a, ordA, n);
  const beyB = onlineBeyForBattle(decks.b, ordB, n);
  applicaValori(valori); // da qui al risultato niente attese: i valori sono di questa partita
  caricaPezziExtra(premi);
  const arrivo = r.target || 4;
  const res = computeDeckBattle(beyA, beyB, lanciaDa(mA), lanciaDa(mB), r.luck_a, r.luck_b, decks.a.lega, decks.b.lega,
    tatticaDa(mA), tatticaDa(mB), potereMod(beyA, n, r.score_a, r.score_b, arrivo), potereMod(beyB, n, r.score_b, r.score_a, arrivo));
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await admin.auth.getUser(jwt);
    const io = auth?.user?.id;
    if (!io) return risposta({ error: "login richiesto" }, 401);

    const body = await req.json().catch(() => ({}));
    if (body.azione === "premi") return risposta(await assegnaPremi(io));
    const tipo = body.tipo as Tipo;
    if (tipo !== "duello" && tipo !== "partita") throw new Errore(400, "tipo non valido");
    if (typeof body.id !== "string") throw new Errore(400, "id mancante");

    caricaPezziExtra(await leggiPremi()); // una skin conta come la sua Lama anche nei controlli
    let r = await leggiRiga(tipo, body.id);
    const [idA, idB] = giocatori(tipo, r);
    const lato: "a" | "b" | null = io === idA ? "a" : io === idB ? "b" : null;
    if (!lato) return risposta({ error: "non autorizzato" }, 403);

    if (body.azione === "ordine" || body.azione === "mossa") {
      const { data: perche, error } = await admin.rpc("blocco_regia", { p_chi: io, p_cosa: "gioca" });
      if (error) throw new Error(error.message);
      if (perche) throw new Errore(423, perche);
      await controllaPremi(io, lato === "a" ? r.deck_a : r.deck_b);
    }
    if (body.azione === "ordine") await ordine(tipo, r, lato, body.gruppo, body.perm);
    else if (body.azione === "mossa") await mossa(tipo, r, lato, body.pos, body.incl, body.dir);
    else if (body.azione !== "risolvi") throw new Errore(400, "azione non valida");

    const battle = await risolvi(tipo, body.id);
    r = await leggiRiga(tipo, body.id);
    const segreti = await leggiSegreti(tipo, body.id);
    return risposta({ riga: conIMieiSegreti(r, segreti, lato), battle });
  } catch (e) {
    if (e instanceof Errore) return risposta({ error: e.message }, e.stato);
    console.error(e);
    return risposta({ error: "errore interno" }, 500);
  }
});
