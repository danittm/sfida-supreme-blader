// Funzione "regia": il pannello del proprietario (regia.html).
// Passa solo chi è nella tabella "amministratori" E ha confermato il secondo
// codice (TOTP) nelle ultime 12 ore. Ogni azione finisce in registro_regia.
import { createClient } from "npm:@supabase/supabase-js@2";
import { applicaValori, computeDeckBattle, gamesOfPlayer, PARTS, PARTS_BASE, POTERI, randomLuck, scoreLaunch, unwrapDeck, valoreValido, validateDeck, validLega, xpFromGames, xpLevelInfo } from "../_shared/motore.js";
import { avvia, controllaDate, elimina, giro, invitaInBlocco, leggi, spostaDate } from "../_shared/tornei-server.ts";
import { inviaPush, SITO } from "../_shared/notifiche.ts";
import { equilibrioPremio } from "../_shared/premi.js";
import { NOMI } from "../_shared/nomi.js";
// Nomi dei colpi finali dal tipo: valgono anche per le partite salvate prima del cambio dei nomi (14/12/2026)
const FINALI: Record<string, string> = { spin: "Ultimo giro", over: "Fuori orbita", burst: "Esplosione", xtreme: "Big Bang" };

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const risposta = (dati: unknown, status = 200) => Response.json(dati, { status, headers: cors });
class Errore extends Error { constructor(public stato: number, m: string) { super(m); } }
const no = (m: string, stato = 400): never => { throw new Errore(stato, m); };
// deno-lint-ignore no-explicit-any
type R = any;
const q = async (p: PromiseLike<{ data: R; error: R }>) => {
  const { data, error } = await p;
  if (error) { if (error.code === "P0001") no(error.message, 409); throw new Error(error.message); }
  return data;
};
// Legge tutte le righe, anche oltre le 1000 per pagina
async function tutte(fai: () => R) {
  const out: R[] = [];
  for (let i = 0; ; i += 1000) { const d = await q(fai().range(i, i + 999)); out.push(...d); if (d.length < 1000) return out; }
}
const testo = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const UUID = /^[0-9a-f-]{36}$/i;
const uuid = (v: unknown) => typeof v === "string" && UUID.test(v) ? v : no("id mancante");
const motivoDi = (b: R) => { const m = testo(b.motivo, 140); return m ? ` (${m})` : ""; };
const CHIAVI: Record<string, string> = { iscrizioni: "Nuove iscrizioni", duelli: "Duelli online", tornei: "Tornei", club: "Club", manutenzione: "Manutenzione", regole: "Settimane a regola speciale", negozio: "Negozio del cielo" };

async function profilo(id: string) {
  const p = await q(admin.from("profiles").select("*").eq("id", uuid(id)).maybeSingle());
  return p && !p.eliminato ? p : no("giocatore non trovato", 404);
}
async function partita(tipo: string, id: string) {
  if (tipo !== "duello" && tipo !== "partita") no("tipo non valido");
  const tab = tipo === "duello" ? "duels" : "matches";
  const r = await q(admin.from(tab).select("*").eq("id", uuid(id)).maybeSingle()) ?? no("partita non trovata", 404);
  return { tab, r, a: tipo === "duello" ? r.challenger_id : r.player_a, b: tipo === "duello" ? r.opponent_id : r.player_b };
}
const viva = (r: R) => ["pending", "in_corso", "da_giocare"].includes(r.status);
// Di chi è il turno (chi non ha ancora scelto l'ordine o lanciato)
function tocca(r: R, a: string, b: string): string[] {
  if (!viva(r)) return [];
  if (r.status === "pending") return [b];
  const g = Math.floor((r.battles || []).length / 3);
  const oa = !(r.orders_a || [])[g], ob = !(r.orders_b || [])[g];
  if (oa || ob) return [oa && a, ob && b].filter(Boolean) as string[];
  return [!r.move_a && a, !r.move_b && b].filter(Boolean) as string[];
}
const ultimoSegno = (r: R) => r.updated_at ?? r.created_at;

async function dati() {
  const campiP = "id, score_a, score_b, target, status, winner, a_tavolino, created_at, move_a, move_b, orders_a, orders_b, battles";
  const [giocatori, duelli, partite, tornei, iscritti, club, membri, imp, registro, bacheca, valori, sveglia, premi, stagione, corr, uso, accessi, privati, online, ospiti] = await Promise.all([
    q(admin.rpc("regia_giocatori")),
    tutte(() => admin.from("duels").select(campiP + ", challenger_id, opponent_id, updated_at").order("created_at", { ascending: false }).order("id")),
    tutte(() => admin.from("matches").select(campiP + ", tournament_id, phase, round, player_a, player_b").not("player_b", "is", null).order("created_at", { ascending: false }).order("id")),
    tutte(() => admin.from("tournaments").select("*").order("created_at", { ascending: false })),
    tutte(() => admin.from("tournament_players").select("tournament_id, profile_id, ritirato").order("created_at")),
    tutte(() => admin.from("clubs").select("id, name, owner_id, ambito").order("name")),
    tutte(() => admin.from("club_members").select("club_id, profile_id").order("joined_at")),
    q(admin.from("impostazioni").select("*")),
    q(admin.from("registro_regia").select("id, quando, testo, annullata_il, annulla").order("id", { ascending: false }).limit(40)),
    q(admin.from("bacheca").select("id, titolo, testo, a_chi, creato_il, scade_il, bloccato_fino, per").order("creato_il", { ascending: false }).limit(20)),
    q(admin.from("valori_gioco").select("*").order("versione", { ascending: false }).limit(1).maybeSingle()),
    q(admin.from("sveglia").select("ultimo_giro, esito, url").eq("id", 1).maybeSingle()),
    q(admin.from("premi").select("*").order("stelle", { ascending: true, nullsFirst: true }).order("punti", { ascending: true, nullsFirst: true }).order("creato_il")),
    q(admin.from("stagione").select("da").eq("id", 1).maybeSingle()), q(admin.from("xp_correzioni").select("profile_id, dal")),
    q(admin.from("uso_gioco").select("giorno, tipo, voce, secondi, accessi").gt("giorno", new Date(Date.now() - 7 * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }))),
    tutte(() => admin.from("uso_accessi").select("id, codice, giorno, fascia, secondi, sezioni, sistema, icona").gt("giorno", new Date(Date.now() - 7 * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" })).order("id")),
    tutte(() => admin.from("profiles_private").select("id, fascia_eta, provincia").order("id")),
    q(admin.rpc("regia_online")), // solo il numero: telefoni con il gioco in uso negli ultimi 3 minuti
    // Chi gioca senza account: solo somme per giorno, ultimi 30 giorni
    q(admin.from("uso_ospiti").select("giorno, voce, n").gt("giorno", new Date(Date.now() - 30 * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }))),
  ]);
  // Segnalazioni dell'Assistenza: dopo un anno si cancellano (lo dice l'informativa)
  await q(admin.from("segnalazioni").delete().lt("creata_il", new Date(Date.now() - 365 * 864e5).toISOString()));
  const segnalazioni = await q(admin.from("segnalazioni").select("id, profile_id, tipo, testo, versione, dispositivo, creata_il, risolta_il").order("creata_il", { ascending: false }).limit(100));
  // Chi ha il regalo della beta (titolo di beta tester dato dalla regia o regalo dei primi tester)
  const idBeta = premi.filter((x: R) => x.punti == null && x.stelle == null && x.prezzo == null && !x.benvenuto).map((x: R) => x.id);
  const conBeta = new Set(idBeta.length ? (await tutte(() => admin.from("premi_presi").select("profile_id, premio_id").in("premio_id", idBeta).order("profile_id").order("premio_id"))).map((r: R) => r.profile_id) : []);
  const da = stagione && new Date(stagione.da) <= new Date() ? stagione.da : null, dal = Object.fromEntries(corr.map((c: R) => [c.profile_id, c.dal]));
  const finD = duelli.filter((d: R) => d.status === "finito"), finM = partite.filter((m: R) => m.status === "finito");
  const g = giocatori.map((p: R) => {
    const agg = xpFromGames(gamesOfPlayer(finD, finM, p.id, da));
    const xp = Math.max(0, agg.xp + (da && new Date(dal[p.id] ?? 0) < new Date(da) ? 0 : p.xp_corr));
    const deck = unwrapDeck(p.deck) as R;
    return { ...p, deck: deck ? Array.from(deck).map((c: R) => c?.lama ?? null) : [], lega: validLega(deck?.lega) ? deck.lega : null,
      pronto: !!deck && !validateDeck(deck), xp, livello: xpLevelInfo(xp).level, giocate: agg.played, vinte: agg.won, beta: conBeta.has(p.id) };
  });
  const scheda = (r: R, tipo: string, a: string, b: string) => ({ id: r.id, tipo, a, b, sa: r.score_a, sb: r.score_b, target: r.target, stato: r.status,
    vince: r.winner, tavolino: r.a_tavolino, segno: ultimoSegno(r), creata: r.created_at, tocca: tocca(r, a, b), torneo: r.tournament_id ?? null, fase: r.phase ?? null, round: r.round ?? null,
    battle: (r.battles || []).map((x: R) => ({ v: x.winner, f: x.finish ? `${FINALI[x.finish.type] || x.finish.name}, ${x.finish.pts} ${x.finish.pts === 1 ? "punto" : "punti"}` : "Pareggio" })) });
  const elenco = [...duelli.map((d: R) => scheda(d, "duello", d.challenger_id, d.opponent_id)), ...partite.map((m: R) => scheda(m, "partita", m.player_a, m.player_b))]
    .sort((x, y) => String(y.segno).localeCompare(String(x.segno)));
  const giorno = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
  const grafico = Array.from({ length: 7 }, (_, i) => { const k = giorno(new Date(Date.now() - (6 - i) * 864e5)); return { giorno: k, n: elenco.filter((x) => x.stato === "finito" && giorno(new Date(x.segno)) === k).length }; });
  // Partite online finite negli ultimi 7 giorni, per la classifica dei giocatori più attivi
  const sett = Date.now() - 7 * 864e5, recenti = elenco.filter((x) => x.stato === "finito" && !x.tavolino && new Date(x.segno).getTime() > sett);
  for (const p of g) p.partite7 = recenti.filter((x) => x.a === p.id || x.b === p.id).length;
  // Solo conteggi: chi ha scelto che cosa si vede uno per uno soltanto con «dati protetti», che resta nel registro
  const conta = (k: string) => privati.reduce((n: R, x: R) => { if (x[k]) n[x[k]] = (n[x[k]] ?? 0) + 1; return n; }, {});
  return {
    segnalazioni, fasce: conta("fascia_eta"), province: conta("provincia"), online: online ?? 0, ospiti, giocatori: g, uso, accessi: accessi.map(({ id: _, ...x }: R) => x), partite: [...elenco.filter((x) => ["pending", "in_corso", "da_giocare"].includes(x.stato)), ...elenco.filter((x) => x.stato === "finito").slice(0, 40)], grafico,
    tornei: tornei.map((t: R) => ({ ...t, iscritti: iscritti.filter((i: R) => i.tournament_id === t.id).map((i: R) => ({ id: i.profile_id, ritirato: i.ritirato })) })),
    club: club.map((c: R) => ({ ...c, membri: membri.filter((m: R) => m.club_id === c.id).map((m: R) => m.profile_id) })),
    impostazioni: Object.fromEntries(imp.map((i: R) => [i.chiave, i.acceso])),
    registro: registro.map((r: R) => ({ id: r.id, quando: r.quando, testo: r.testo, annullata: !!r.annullata_il, annullabile: !!r.annulla && !r.annullata_il })),
    bacheca: bacheca.map((b: R) => ({ ...b, per: undefined, quanti: b.per ? b.per.length : null })),
    valori: { versione: valori?.versione ?? 0, valori: valori?.valori ?? {} }, pezzi: PARTS_BASE, nomi: NOMI, premi, poteri: POTERI,
    sveglia: { attiva: !!sveglia?.url, ultimo_giro: sveglia?.ultimo_giro ?? null, esito: sveglia?.esito ?? null },
  };
}

function pulisciValori(v: R): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v && typeof v === "object" ? v : {})) {
    if (!valoreValido(k, n)) no("valore non valido: " + testo(k, 40));
    const [tipo, id, c] = k.split("|");
    if ((PARTS_BASE as R)[tipo].find((p: R) => p.id === id)[c] !== n) out[k] = n as number;
  }
  return out;
}
// Quante volte vince ogni Lama con pezzi e lanci casuali
function equilibrio(valori: R) {
  applicaValori(valori);
  const P = PARTS as R, caso = (a: R[]) => a[Math.floor(Math.random() * a.length)].id, lancio = () => scoreLaunch(50 + Math.random() * 50).accuracy;
  const out: Record<string, number> = {};
  for (const l of P.lame) {
    let v = 0, n = 0;
    while (n < 2000) {
      const A = { lama: l.id, ratchet: caso(P.ratchet), punta: caso(P.punte) }, B = { lama: caso(P.lame), ratchet: caso(P.ratchet), punta: caso(P.punte) };
      if (B.lama === l.id) continue;
      const r = computeDeckBattle(A, B, lancio(), lancio(), randomLuck(), randomLuck(), null, null);
      if (r.winnerSide === null) continue;
      n++; if (r.winnerSide === 0) v++;
    }
    out[l.id] = Math.round(v / n * 1000) / 10;
  }
  applicaValori({});
  return out;
}
// Un premio sbloccato è per sempre: non si toglie a chi lo ha vinto
async function nonVinto(id: string, cosa: string) {
  const n = (await q(admin.from("premi_presi").select("profile_id").eq("premio_id", id))).length;
  if (n) no(`${n === 1 ? "Un giocatore lo ha" : n + " giocatori lo hanno"} già sbloccato: non si può ${cosa}.`, 409);
}
// Controlla un premio scritto nella Regia e lo riduce ai soli campi validi
function pulisciPremio(b: R): R {
  const nome = testo(b.nome, 24) || no("Scrivi il nome del premio."), skin = b.tipo === "skin";
  if (!skin && b.tipo !== "pezzo") no("tipo di premio non valido");
  const kind = skin ? "lame" : ["lame", "ratchet", "punte"].includes(b.kind) ? b.kind : no("Scegli che pezzo è.");
  const num = (v: unknown, min: number, max: number, m: string) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : no(m);
  const immagine = b.immagine ? (/^(assets\/premio-[a-z0-9-]+|[a-z0-9-]+)\.jpg$/.test(String(b.immagine)) ? b.immagine : no("immagine non valida")) : null;
  const r: R = { tipo: b.tipo, kind, nome, immagine, stato: b.stato === "anteprima" ? "anteprima" : "bozza",
    punti: b.punti == null ? null : num(b.punti, 1, 100000, "I punti devono essere un numero intero da 1 in su."),
    stelle: b.stelle == null ? null : num(b.stelle, 1, 100000, "Le stelle devono essere un numero intero da 1 in su."),
    base: null, type: null, a: null, d: null, s: null, icona: null, potere: null, peso: null, denti: null, altezza: null };
  if (skin) return { ...r, base: (PARTS_BASE as R).lame.some((p: R) => p.id === b.base) ? b.base : no("Scegli la Lama da cambiare.") };
  const v = "I valori vanno da 0 a 12.";
  if (kind === "lame") r.peso = num(b.peso ?? 34, 28, 42, "Il peso va da 28 a 42 grammi.");
  if (kind === "ratchet") { r.denti = b.denti == null ? null : num(b.denti, 1, 12, "I denti vanno da 1 a 12."); r.altezza = ["bassa", "media", "alta"].includes(b.altezza) ? b.altezza : "media"; }
  return { ...r, type: ["attacco", "difesa", "resistenza"].includes(b.type) ? b.type : no("Scegli il tipo."), a: num(b.a, 0, 12, v), d: num(b.d, 0, 12, v), s: num(b.s, 0, 12, v),
    icona: testo(b.icona, 8) || null, potere: b.potere ? (Object.hasOwn(POTERI, b.potere) ? b.potere : no("superpotere non valido")) : null };
}
// Foto già ridotta dalla pagina: qui si controlla che sia davvero un JPEG piccolo
async function salvaFoto(foto: unknown): Promise<string> {
  let dati: Uint8Array;
  try { dati = Uint8Array.from(atob(String(foto).slice(0, 560000)), (c) => c.charCodeAt(0)); } catch { return no("immagine non valida"); }
  if (dati.length < 100 || dati.length > 400000 || dati[0] !== 0xff || dati[1] !== 0xd8 || dati[2] !== 0xff) no("L'immagine non va bene: prova con un'altra foto.");
  const nome = crypto.randomUUID() + ".jpg";
  const { error } = await admin.storage.from("premi").upload(nome, dati, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return nome;
}
async function avvisa(titolo: string, corpo: string, per: string[] | null, aChi: string, push: boolean, blocco = 0) {
  // blocco: giorni in cui il giocatore non può cancellarlo; 14 = finché non scade
  const scade_il = new Date(Date.now() + 14 * 864e5).toISOString();
  await q(admin.from("bacheca").insert({ titolo, testo: corpo, per, a_chi: aChi, scade_il, bloccato_fino: blocco >= 14 ? scade_il : blocco ? new Date(Date.now() + blocco * 864e5).toISOString() : null }));
  if (!push) return 0;
  const chi = per ?? (await tutte(() => admin.from("profiles").select("id").eq("eliminato", false).order("id"))).map((p: R) => p.id);
  return (await inviaPush(admin, chi, { title: titolo, body: corpo, url: `${SITO}?apri=avvisi`, tag: "bacheca" })).length;
}

// Ogni azione restituisce { testo, annulla?, extra? }. "annulla" è l'azione contraria.
const AZIONI: Record<string, (b: R, io: string) => Promise<R>> = {
  async nome(b) {
    const p = await profilo(b.id), nome = testo(b.nome, 20), user = b.username === undefined ? p.username : (testo(b.username, 24).toLowerCase() || null);
    if (nome.length < 2) no("Il nome deve avere almeno 2 caratteri.");
    if (user && user !== p.username && !/^[a-z0-9_]{3,20}$/.test(user)) no("@nome: da 3 a 20 caratteri, solo lettere, numeri e _.");
    const doppio = await q(admin.from("profiles").select("id").neq("id", p.id).ilike("display_name", nome.replace(/([%_\\])/g, "\\$1")).limit(1));
    if (doppio.length) no("Questo nome è già usato.", 409);
    if (user && (await q(admin.from("profiles").select("id").neq("id", p.id).eq("username", user).limit(1))).length) no("Questo @nome è già usato.", 409);
    await q(admin.rpc("regia_rinomina", { p_id: p.id, p_nome: nome, p_username: user }));
    return { testo: `Nome cambiato: ${p.display_name} ora è ${nome}${motivoDi(b)}`, annulla: { azione: "nome", id: p.id, nome: p.display_name, username: p.username ?? "" } };
  },
  async xp(b) {
    const p = await profilo(b.id), n = Math.trunc(Number(b.xp));
    if (!n || Math.abs(n) > 5000) no("Scrivi quanti XP aggiungere o togliere (al massimo 5000).");
    const c = await q(admin.from("xp_correzioni").select("xp, dal").eq("profile_id", p.id).maybeSingle()), st = await q(admin.from("stagione").select("da").eq("id", 1).maybeSingle());
    // Una correzione fatta prima dell'inizio non vale più: si riparte da zero
    const vecchia = c && st && new Date(st.da) <= new Date() && new Date(c.dal) < new Date(st.da), prima = c && !vecchia ? c.xp : 0;
    await q(admin.from("xp_correzioni").upsert({ profile_id: p.id, xp: prima + n, dal: new Date().toISOString() }));
    return { testo: `XP di ${p.display_name}: ${n > 0 ? "+" : ""}${n}${motivoDi(b)}`, annulla: { azione: "xp", id: p.id, xp: -n } };
  },
  // Titolo di beta tester (richiesta di Daniele del 22/12 per @gengischad): è il regalo della beta (premio senza punti né stelle,
  // non di benvenuto e non del negozio), che accende «☄️ Pioniere della beta» sotto il nome (vedi pionieri()). Si toglie e si annulla.
  async beta_tester(b) {
    const p = await profilo(b.id);
    if (await q(admin.from("bot").select("profile_id").eq("profile_id", p.id).maybeSingle())) no("I Custodi automatici non sono beta tester.");
    const pr = await q(admin.from("premi").select("id, nome").is("punti", null).is("stelle", null).is("prezzo", null).eq("benvenuto", false).order("creato_il").limit(1).maybeSingle()) ?? no("Tra i premi non c'è il regalo della beta.");
    if (b.togli) {
      await q(admin.from("premi_presi").delete().eq("profile_id", p.id).eq("premio_id", pr.id));
      return { testo: `Titolo di beta tester tolto a ${p.display_name}${motivoDi(b)}`, annulla: { azione: "beta_tester", id: p.id } };
    }
    await q(admin.from("premi_presi").upsert({ profile_id: p.id, premio_id: pr.id }, { onConflict: "profile_id,premio_id", ignoreDuplicates: true }));
    return { testo: `${p.display_name} è beta tester: «☄️ Pioniere della beta» e la skin «${pr.nome}»${motivoDi(b)}`, annulla: { azione: "beta_tester", id: p.id, togli: true } };
  },
  async sospendi(b) {
    const p = await profilo(b.id), giorni = Math.trunc(Number(b.giorni));
    if (await q(admin.from("amministratori").select("id").eq("id", p.id).maybeSingle())) no("Non puoi sospendere un amministratore.");
    const prima = await q(admin.from("sospensioni").select("*").eq("profile_id", p.id).maybeSingle());
    if (b.fino ? false : !giorni) {
      await q(admin.from("sospensioni").delete().eq("profile_id", p.id));
      return { testo: `Sospensione tolta a ${p.display_name}`, annulla: prima && { azione: "sospendi", id: p.id, fino: prima.fino, motivo: prima.motivo } };
    }
    if (!b.fino && (giorni < 1 || giorni > 365)) no("Scegli da 1 a 365 giorni.");
    const fino = b.fino ?? new Date(Date.now() + giorni * 864e5).toISOString();
    await q(admin.from("sospensioni").upsert({ profile_id: p.id, fino, motivo: testo(b.motivo, 140) }));
    return { testo: b.fino ? `Sospensione rimessa a ${p.display_name}` : `${p.display_name} sospeso per ${giorni} ${giorni === 1 ? "giorno" : "giorni"}${motivoDi(b)}`,
      annulla: prima ? { azione: "sospendi", id: p.id, fino: prima.fino, motivo: prima.motivo } : { azione: "sospendi", id: p.id, giorni: 0 } };
  },
  async protetti(b) {
    const p = await profilo(b.id);
    const d = await q(admin.from("profiles_private").select("fascia_eta, provincia, regione").eq("id", p.id).maybeSingle());
    const { data: u } = await admin.auth.admin.getUserById(p.id);
    return { testo: `Aperti i dati protetti di ${p.display_name}`, extra: { ...(d ?? {}), email: u?.user?.email ?? null } };
  },
  async elimina_giocatore(b) {
    const p = await profilo(b.id);
    if (testo(b.conferma, 40) !== p.display_name) no("Per eliminare scrivi esattamente il nome del giocatore.");
    const tornei = (await q(admin.from("tournament_players").select("tournament_id").eq("profile_id", p.id))).map((x: R) => x.tournament_id);
    await q(admin.rpc("regia_anonimizza", { p_id: p.id }));
    const { error } = await admin.auth.admin.deleteUser(p.id);
    if (error) throw new Error(error.message);
    for (const t of tornei) await giro(admin, t);
    return { testo: "Un giocatore è stato eliminato" }; // il nome non resta nemmeno qui
  },
  async sollecita(b) {
    const { r, a, b: z } = await partita(b.tipo, b.id), chi = tocca(r, a, z);
    if (!chi.length) no("Questa partita non aspetta nessuno.", 409);
    const url = b.tipo === "duello" ? `${SITO}?apri=duello&id=${r.id}` : `${SITO}?apri=partita&t=${r.tournament_id}&id=${r.id}`;
    const arrivate = await inviaPush(admin, chi, { title: "Ti stanno aspettando!", body: r.status === "pending" ? "Hai una sfida da accettare." : "Tocca a te: il tuo avversario aspetta la tua mossa.", url, tag: "sollecito-" + r.id });
    const resto = chi.filter((x) => !arrivate.includes(x));
    if (resto.length) await avvisa("Tocca a te!", r.status === "pending" ? "Hai una sfida in attesa di risposta: la trovi in «Sfide»." : "C'è una partita che aspetta la tua mossa: la trovi in «Partite in attesa».", resto, "Chi deve giocare", false);
    return { testo: `Sollecito: ${arrivate.length ? "notifica sul telefono" : ""}${arrivate.length && resto.length ? " e " : ""}${resto.length ? "avviso in bacheca (notifiche spente)" : ""}` };
  },
  async vittoria(b) {
    const { tab, r, a, b: z } = await partita(b.tipo, b.id);
    if (!viva(r) || r.status === "pending") no("Questa partita non è in corso.", 409);
    if (b.vincitore !== a && b.vincitore !== z) no("Scegli chi ha vinto.");
    const p = await profilo(b.vincitore), lato = b.vincitore === a ? "score_a" : "score_b";
    const altro = lato === "score_a" ? "score_b" : "score_a";
    await q(admin.from(tab).update({ status: "finito", winner: p.id, [lato]: r.target, [altro]: Math.min(r[altro], r.target - 1) }).eq("id", r.id).neq("status", "finito"));
    if (r.tournament_id) await giro(admin, r.tournament_id);
    return { testo: `Vittoria assegnata a ${p.display_name}${motivoDi(b)}`, annulla: { azione: "_riapri", tipo: b.tipo, id: r.id, status: r.status, score_a: r.score_a, score_b: r.score_b } };
  },
  async annulla_duello(b) {
    const { r } = await partita("duello", b.id);
    if (!viva(r)) no("Questo duello è già chiuso.", 409);
    await q(admin.from("duels").update({ status: "rifiutato" }).eq("id", r.id));
    return { testo: `Duello annullato: ${r.challenger_name} contro ${r.opponent_name}${motivoDi(b)}`, annulla: { azione: "_riapri", tipo: "duello", id: r.id, status: r.status, score_a: r.score_a, score_b: r.score_b } };
  },
  async torneo_crea(b, io) {
    const nome = testo(b.nome, 40) || no("Scrivi il nome del torneo."), posti = [4, 8, 16, 32].includes(b.posti) ? b.posti : no("Scegli i posti.");
    const minuti = b.minuti === 15 ? 15 : null, ore = !minuti && [24, 48, 72].includes(b.ore) ? b.ore : null, club = b.club ? uuid(b.club) : null;
    let date = {};
    if (b.fino || b.inizio) { const m = controllaDate(b.fino, b.inizio); if (m) no(m); date = { iscrizioni_fino: b.fino, inizio_il: b.inizio }; }
    if (b.gioco) { const u = unwrapDeck((await profilo(io)).deck); if (!u || validateDeck(u)) no("Per giocare anche tu devi prima completare le tue 3 combo."); }
    let t: R = null;
    for (let i = 0; i < 6 && !t; i++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ"[n % 24]).join("");
      const { data, error } = await admin.from("tournaments").insert({ code, name: nome, organizer: io, status: "iscrizione", current_round: 0, swiss_rounds: 0, cut_size: 0, max_players: posti, ore_turno: ore, minuti_turno: minuti, club_id: club, riservato: !!club, ufficiale: true, aperto: !club, invita_nuovi: !!b.invita && !club, ...date }).select().maybeSingle();
      if (error && error.code !== "23505") throw new Error(error.message);
      t = data;
    }
    if (!t) throw new Error("codice torneo non trovato");
    if (b.gioco) { const p = await profilo(io); await q(admin.from("tournament_players").insert({ tournament_id: t.id, profile_id: io, display_name: p.display_name, bey_type: "attacco", deck: p.deck })); }
    const esito = b.invita ? await invitaInBlocco(admin, t, io, club) : null;
    return { testo: `Torneo «${nome}» creato${esito ? `, ${esito.inviti} inviti` : ""}${b.gioco ? ". Tu sei già iscritto" : ""}`, extra: { id: t.id, ...(esito ?? {}) } };
  },
  async torneo_invita(b, io) {
    const t = await leggi(admin, uuid(b.id)) ?? no("torneo non trovato", 404);
    if (t.status !== "iscrizione" || (t.iscrizioni_fino && new Date(t.iscrizioni_fino) <= new Date())) no("Le iscrizioni sono chiuse.", 409);
    if (t.riservato && !t.club_id) no("Il club di questo torneo non esiste più.", 409);
    // Da qui in poi l'invito arriva da solo anche a chi si registra dopo
    if (t.ufficiale && !t.riservato) await q(admin.from("tournaments").update({ invita_nuovi: true }).eq("id", t.id));
    const e = await invitaInBlocco(admin, t, io, t.club_id);
    return { testo: `Inviti per «${t.name}»: ${e.inviti} nuovi, ${e.notifiche} con notifica`, extra: e };
  },
  async torneo_date(b) {
    const t = await leggi(admin, uuid(b.id)) ?? no("torneo non trovato", 404), m = controllaDate(b.fino, b.inizio);
    if (m) no(m);
    if (!await spostaDate(admin, t, b.fino, b.inizio)) no("Il torneo è già partito.", 409);
    return { testo: `Date di «${t.name}» cambiate` };
  },
  async torneo_avvia(b) {
    const t = await leggi(admin, uuid(b.id)) ?? no("torneo non trovato", 404);
    if (t.status !== "iscrizione") no("Il torneo è già partito.", 409);
    if (!await avvia(admin, t)) no("Servono almeno 4 iscritti.", 409);
    return { testo: `«${t.name}» è partito` };
  },
  async torneo_elimina(b) {
    const t = await leggi(admin, uuid(b.id)) ?? no("torneo non trovato", 404);
    await elimina(admin, t);
    return { testo: `Torneo «${t.name}» eliminato${motivoDi(b)}` };
  },
  async torneo_togli(b) {
    const t = await leggi(admin, uuid(b.id)) ?? no("torneo non trovato", 404), p = await profilo(b.giocatore);
    if (t.status === "finito") no("Il torneo è finito.", 409);
    const riga = admin.from("tournament_players");
    if (t.status === "iscrizione") {
      await q(riga.delete().eq("tournament_id", t.id).eq("profile_id", p.id));
      await q(admin.from("tournament_invites").update({ status: "declined" }).eq("tournament_id", t.id).eq("invitee_id", p.id));
    } else { await q(riga.update({ ritirato: true }).eq("tournament_id", t.id).eq("profile_id", p.id)); await giro(admin, t.id); }
    return { testo: `${p.display_name} tolto da «${t.name}»${motivoDi(b)}` };
  },
  async club_sciogli(b) {
    const c = await q(admin.from("clubs").select("*").eq("id", uuid(b.id)).maybeSingle()) ?? no("club non trovato", 404);
    await q(admin.from("clubs").delete().eq("id", c.id));
    return { testo: `Club «${c.name}» sciolto${motivoDi(b)}` };
  },
  async interruttore(b) {
    if (!(b.chiave in CHIAVI) || typeof b.acceso !== "boolean") no("interruttore non valido");
    const prima = await q(admin.from("impostazioni").select("*").eq("chiave", b.chiave).maybeSingle());
    if (prima?.acceso === b.acceso) return { testo: `${CHIAVI[b.chiave]}: già ${b.acceso ? "acceso" : "spento"}`, zitto: true };
    if (b.chiave === "manutenzione" && !b.acceso) await q(admin.rpc("regia_allunga_turni", { p_da: prima.dal }));
    await q(admin.from("impostazioni").upsert({ chiave: b.chiave, acceso: b.acceso, dal: new Date().toISOString() }));
    return { testo: `${CHIAVI[b.chiave]}: ${b.acceso ? "acceso" : "spento"}`, annulla: { azione: "interruttore", chiave: b.chiave, acceso: !b.acceso } };
  },
  async avviso(b) {
    const titolo = testo(b.titolo, 40) || no("Scrivi il titolo."), corpo = testo(b.testo, 140), a = String(b.a ?? "tutti");
    let per: string[] | null = null, nome = "Tutti";
    if (a === "fermi") {
      const g = await q(admin.rpc("regia_giocatori")); const soglia = Date.now() - 7 * 864e5;
      per = g.filter((p: R) => !p.visto || new Date(p.visto).getTime() < soglia).map((p: R) => p.id); nome = "Fermi da più di 7 giorni";
    } else if (a.startsWith("club:")) {
      const c = await q(admin.from("clubs").select("id, name").eq("id", uuid(a.slice(5))).maybeSingle()) ?? no("club non trovato", 404);
      per = (await q(admin.from("club_members").select("profile_id").eq("club_id", c.id))).map((m: R) => m.profile_id); nome = c.name;
    } else if (a.startsWith("id:")) { const p = await profilo(a.slice(3)); per = [p.id]; nome = p.display_name; } else if (a !== "tutti") no("destinatari non validi");
    if (per && !per.length) no("Nessun giocatore in questo gruppo.", 409);
    const blocco = [0, 1, 3, 7, 14].includes(Number(b.blocco ?? 0)) ? Number(b.blocco ?? 0) : no("Scegli per quanto tempo resta.");
    const n = await avvisa(titolo, corpo, per, nome, !!b.push, blocco);
    return { testo: `Avviso «${titolo}» a: ${nome}${b.push ? `, ${n} notifiche arrivate` : ""}`, extra: { notifiche: n } };
  },
  async avviso_sblocca(b) {
    const a = await q(admin.from("bacheca").update({ bloccato_fino: null }).eq("id", uuid(b.id)).select("titolo"));
    return { testo: `Avviso «${a[0]?.titolo ?? ""}»: ora si può cancellare` };
  },
  async avviso_togli(b) {
    const a = await q(admin.from("bacheca").delete().eq("id", uuid(b.id)).select("titolo"));
    return { testo: `Avviso «${a[0]?.titolo ?? ""}» tolto dalla bacheca` };
  },
  async pubblica(b) {
    const v = pulisciValori(b.valori);
    const ora = await q(admin.from("valori_gioco").select("*").order("versione", { ascending: false }).limit(1).maybeSingle());
    if (JSON.stringify(Object.entries(v).sort()) === JSON.stringify(Object.entries(ora?.valori ?? {}).sort())) no("Non c'è niente di nuovo da pubblicare.", 409);
    const versione = (ora?.versione ?? 0) + 1;
    await q(admin.from("valori_gioco").insert({ versione, valori: v }));
    return { testo: `Valori dei pezzi pubblicati (versione ${versione})`, annulla: { azione: "pubblica", valori: ora?.valori ?? {} } };
  },
  async premio_salva(b) {
    const r = pulisciPremio(b), id = b.id ? String(b.id) : null;
    const prima = id ? await q(admin.from("premi").select("*").eq("id", id).maybeSingle()) ?? no("premio non trovato", 404) : null;
    const stesso = (n: unknown) => String(n).toLowerCase() === r.nome.toLowerCase();
    if ((PARTS_BASE as R)[r.kind].some((p: R) => stesso(p.name)) || (await q(admin.from("premi").select("id, nome").eq("kind", r.kind))).some((p: R) => p.id !== id && stesso(p.nome))) no(`«${r.nome}» c'è già: scegli un altro nome.`);
    if (r.kind === "lame" && !r.immagine && !b.foto) no("Scegli un'immagine.");
    if (prima?.stato === "anteprima" && r.stato === "bozza") await nonVinto(id!, "nascondere");
    if (b.foto) r.immagine = await salvaFoto(b.foto);
    if (prima) await q(admin.from("premi").update(r).eq("id", id));
    const nuovo = id ?? "x-" + crypto.randomUUID().slice(0, 13);
    if (!prima) await q(admin.from("premi").insert({ ...r, id: nuovo }));
    return { testo: `Premio «${r.nome}» ${r.stato === "bozza" ? "salvato in bozza" : prima?.stato === "anteprima" ? "aggiornato" : "pubblicato in anteprima"}`,
      annulla: prima ? { ...prima, azione: "premio_salva" } : { azione: "premio_togli", id: nuovo }, extra: { id: nuovo } };
  },
  async premio_togli(b) {
    await nonVinto(String(b.id ?? ""), "eliminare");
    const p = await q(admin.from("premi").delete().eq("id", String(b.id ?? "")).select().maybeSingle()) ?? no("premio non trovato", 404);
    return { testo: `Premio «${p.nome}» eliminato`, annulla: { azione: "_premio_rimetti", premio: p } };
  },
  async _premio_rimetti(b) {
    await q(admin.from("premi").insert(b.premio));
    return { testo: `Premio «${b.premio.nome}» rimesso` };
  },
  async segnalazione(b) {
    const id = Math.trunc(Number(b.id)) || no("segnalazione non trovata", 404), fatta = b.risolta !== false;
    await q(admin.from("segnalazioni").update({ risolta_il: fatta ? new Date().toISOString() : null }).eq("id", id).select("id").maybeSingle()) ?? no("segnalazione non trovata", 404);
    return { testo: `Segnalazione n. ${id} ${fatta ? "risolta" : "riaperta"}`, annulla: { azione: "segnalazione", id, risolta: !fatta } };
  },
  // Solo come annullamento di "vittoria" e "annulla_duello"
  async _riapri(b) {
    const { tab, r } = await partita(b.tipo, b.id);
    if (r.tournament_id) {
      const t = await leggi(admin, r.tournament_id);
      const fase = r.phase === "svizzera" ? "svizzera" : "finale";
      if (!t || t.status !== fase || t.current_round !== r.round) no("Il torneo è già andato avanti: non si può più annullare.", 409);
    }
    await q(admin.from(tab).update({ status: b.status, winner: null, score_a: b.score_a, score_b: b.score_b }).eq("id", r.id));
    if (r.tournament_id) await q(admin.rpc("classifica_ricalcola", { tid: r.tournament_id }));
    return { testo: "Partita riaperta" };
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await admin.auth.getUser(jwt);
    const io = auth?.user?.id;
    if (!io) return risposta({ error: "login richiesto" }, 401);
    if (!await q(admin.from("amministratori").select("id").eq("id", io).maybeSingle())) return risposta({ error: "non autorizzato" }, 403);
    // getUser ha già controllato la firma: qui si legge solo il contenuto
    const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0))));
    const codice = (Array.isArray(c.amr) ? c.amr : []).find((m: R) => m.method === "totp");
    if (c.aal !== "aal2" || !codice || Date.now() / 1000 - codice.timestamp > 12 * 3600) return risposta({ error: "serve il codice", codice: true }, 403);

    const b = await req.json().catch(() => ({}));
    if (b.azione === "dati") return risposta(await dati());
    if (b.azione === "prova") { const v = pulisciValori(b.valori), ora = pulisciValori(b.attuali); return risposta({ prima: equilibrio(ora), dopo: equilibrio(v) }); }
    if (b.azione === "prova_premio") return risposta({ vittorie: equilibrioPremio({ ...pulisciPremio({ ...b, nome: "Prova" }), id: "x-prova" }, 4000) });
    let cosa = b, riga: R = null;
    if (b.azione === "annulla") {
      riga = await q(admin.from("registro_regia").update({ annullata_il: new Date().toISOString() }).eq("id", Number(b.id) || 0).is("annullata_il", null).not("annulla", "is", null).select().maybeSingle()) ?? no("Questa azione non si può più annullare.", 409);
      cosa = riga.annulla;
    } else if (String(b.azione).startsWith("_")) no("azione non valida");
    const fai = Object.hasOwn(AZIONI, cosa.azione) ? AZIONI[cosa.azione] : no("azione non valida");
    let r: R;
    try { r = await fai(cosa, io); } catch (e) { if (riga) await admin.from("registro_regia").update({ annullata_il: null }).eq("id", riga.id); throw e; }
    let id = null;
    if (!r.zitto) id = (await q(admin.from("registro_regia").insert({ chi: io, azione: cosa.azione, testo: riga ? "Annullato: " + riga.testo : r.testo, annulla: riga ? null : r.annulla ?? null }).select("id").single())).id;
    return risposta({ ok: true, testo: riga ? "Annullato" : r.testo, annulla: !riga && r.annulla ? id : null, extra: r.extra ?? null });
  } catch (e) {
    if (e instanceof Errore) return risposta({ error: e.message }, e.stato);
    console.error(e);
    return risposta({ error: "errore interno" }, 500);
  }
});
