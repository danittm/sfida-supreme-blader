// Vita di un torneo sul server: avvio, turni, scadenze, inviti e avvisi.
// Ogni passo si "prende" con un aggiornamento condizionato: se due chiamate
// arrivano insieme, una sola va avanti. Ripetere un giro non fa danni.
import { aTavolino, formato, partiteDelTurno, passoDopo } from "./torneo.js";
import { randomLuck, unwrapDeck, validateDeck } from "./motore.js";
import { inviaPush, SITO } from "./notifiche.ts";

const ORA = 3600_000, MINUTO = 60_000;
const quando = (d: string) => new Date(d).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const errore = (e: any) => { if (e) throw new Error(e.message); };

export async function leggi(admin: any, id: string) {
  const { data, error } = await admin.from("tournaments").select("*").eq("id", id).maybeSingle();
  errore(error);
  return data;
}
async function iscritti(admin: any, id: string) {
  const { data, error } = await admin.from("tournament_players").select("*").eq("tournament_id", id).order("created_at");
  errore(error);
  return data ?? [];
}
async function partite(admin: any, id: string) {
  const { data, error } = await admin.from("matches").select("*").eq("tournament_id", id).order("created_at").order("id");
  errore(error);
  return data ?? [];
}
const delTurno = (t: any, ms: any[]) => ms.filter((m) => m.round === t.current_round && (t.status === "svizzera") === (m.phase === "svizzera"));
// Turni brevi (minuti_turno, torneo in una sera) oppure a giorni (ore_turno)
const durata = (t: any) => (t.minuti_turno ? t.minuti_turno * MINUTO : (t.ore_turno ?? 0) * ORA);
const alle = (d: string) => new Date(d).toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" });
const scadenza = (t: any) => (durata(t) ? new Date(Date.now() + durata(t)).toISOString() : null);

// Segna un avviso automatico come mandato; falso se lo era già.
async function segna(admin: any, t: any, chiave: string) {
  if (t.avvisi?.[chiave]) return false;
  const avvisi = { ...(t.avvisi || {}), [chiave]: new Date().toISOString() };
  const { data, error } = await admin.from("tournaments").update({ avvisi }).eq("id", t.id).is(`avvisi->>${chiave}`, null).select("id");
  errore(error);
  t.avvisi = avvisi;
  return !!data?.length;
}

async function creaPartite(admin: any, t: any, players: any[], ms: any[]) {
  const deck = (id: string | null) => {
    const d = id ? players.find((p) => p.profile_id === id)?.deck : null;
    const u = unwrapDeck(d);
    return u && !validateDeck(u) ? d : null;
  };
  // created_at crescente: l'ordine delle partite decide le teste di serie
  const base = Date.now();
  const righe = partiteDelTurno(t, players, ms).map((m: any, i: number) => ({
    ...m, tournament_id: t.id, score_a: 0, score_b: 0, battles: [], orders_a: [], orders_b: [],
    deck_a: deck(m.player_a), deck_b: deck(m.player_b), luck_a: randomLuck(), luck_b: randomLuck(),
    status: m.player_b ? "da_giocare" : "finito", winner: m.player_b ? null : m.player_a,
    created_at: new Date(base + i).toISOString(),
  }));
  if (!righe.length) return;
  const { error } = await admin.from("matches").upsert(righe, { onConflict: "tournament_id,phase,round,player_a", ignoreDuplicates: true });
  errore(error);
  await avvisaTurno(admin, t);
}

// «È il tuo turno»: una volta per battle, con lo stesso registro di notify-turn.
async function avvisaTurno(admin: any, t: any) {
  const ms = delTurno(t, await partite(admin, t.id)).filter((m) => m.player_b && m.status !== "finito");
  const nomi = new Map((await iscritti(admin, t.id)).map((p: any) => [p.profile_id, p.display_name]));
  for (const m of ms) {
    const n = (m.battles || []).length + 1;
    const lati = [[m.player_a, m.player_b, m.move_a], [m.player_b, m.player_a, m.move_b]].filter((l) => !l[2]);
    for (const [io, altro] of lati) {
      const { data } = await admin.from("push_log").upsert({ match_id: m.id, battle_n: n, profile_id: io },
        { onConflict: "match_id,battle_n,profile_id", ignoreDuplicates: true }).select("id");
      if (!data?.length) continue;
      await inviaPush(admin, [io], { title: "È il tuo turno!",
        body: `${t.name}: tocca a te contro ${nomi.get(altro) ?? "un avversario"}.` + (!t.turno_scade ? "" : t.minuti_turno ? ` Gioca adesso: il turno si chiude alle ${alle(t.turno_scade)}.` : ` Hai tempo fino al ${quando(t.turno_scade)}.`),
        url: `${SITO}?apri=partita&t=${t.id}&id=${m.id}`, tag: `turno-${m.id}-${n}` });
    }
  }
}

export async function avvia(admin: any, t: any) {
  const players = await iscritti(admin, t.id);
  if (players.length < 4 || players.length > 32) return false;
  const f = formato(players.length);
  const { data, error } = await admin.from("tournaments").update({ status: "svizzera", current_round: 1, swiss_rounds: f.rounds, cut_size: f.cut, turno_scade: scadenza(t) })
    .eq("id", t.id).eq("status", "iscrizione").select().maybeSingle();
  errore(error);
  if (!data) return false;
  await admin.from("tournament_invites").update({ status: "declined" }).eq("tournament_id", t.id).eq("status", "pending");
  await creaPartite(admin, data, await iscritti(admin, t.id), await partite(admin, t.id));
  return true;
}

// Porta avanti un torneo di tutto quello che è maturo adesso.
export async function giro(admin: any, id: string) {
  const { data: man } = await admin.from("impostazioni").select("acceso").eq("chiave", "manutenzione").maybeSingle();
  if (man?.acceso) return; // in manutenzione il tempo è fermo
  for (let passo = 0; passo < 24; passo++) {
    const t = await leggi(admin, id);
    if (!t || t.status === "finito") return;
    const ora = Date.now();

    if (t.status === "iscrizione") {
      const players = await iscritti(admin, id);
      const chi = players.map((p: any) => p.profile_id);
      if (!t.inizio_il) {
        if (t.max_players && players.length >= t.max_players && players.length >= 4) { if (await avvia(admin, t)) continue; }
        return;
      }
      const inizio = new Date(t.inizio_il).getTime();
      if (ora >= inizio) {
        if (await avvia(admin, t)) continue;
        if (players.length < 4 && await segna(admin, t, "pochi")) {
          await inviaPush(admin, [t.organizer], { title: "Il torneo non è partito", body: `${t.name}: servono almeno 4 iscritti, sono ${players.length}. Apri la sala per spostare le date o eliminarlo.`, url: SITO + "?apri=tornei", tag: "pochi-" + id });
        }
        return;
      }
      if (inizio - ora <= 24 * ORA && new Date(t.created_at).getTime() < inizio - 24 * ORA && await segna(admin, t, "domani")) {
        await inviaPush(admin, chi, { title: "Si comincia tra poco!", body: `${t.name} parte il ${quando(t.inizio_il)}. Controlla le tue combo.`, url: SITO + "?apri=tornei", tag: "domani-" + id });
      }
      // Torneo in una sera: bisogna essere collegati all'inizio, quindi un avviso anche poco prima
      if (t.minuti_turno && inizio - ora <= 15 * MINUTO && await segna(admin, t, "adesso")) {
        await inviaPush(admin, chi, { title: "Si comincia alle " + alle(t.inizio_il), body: `${t.name}: apri il gioco, si gioca tutto di seguito con ${t.minuti_turno} minuti a turno.`, url: SITO + "?apri=tornei", tag: "adesso-" + id });
      }
      return;
    }

    const players = await iscritti(admin, id), tutte = await partite(admin, id), ms = delTurno(t, tutte);
    if (!ms.length) {
      // Turno preso ma rimasto senza partite (interruzione): si riprende da qui
      if (ora - new Date(t.turno_dal).getTime() < 60_000) return;
      await creaPartite(admin, t, players, tutte);
      if (!delTurno(t, await partite(admin, id)).length) return;
      continue;
    }
    const aperte = ms.filter((m) => m.status !== "finito");
    // Chi è stato ritirato dal torneo perde subito a tavolino
    const via = new Set(players.filter((p: any) => p.ritirato).map((p: any) => p.profile_id));
    const ferme = aperte.filter((m) => via.has(m.player_a) || via.has(m.player_b));
    for (const m of ferme) {
      const winner = via.has(m.player_a) === via.has(m.player_b) ? aTavolino(m, players, tutte) : via.has(m.player_a) ? m.player_b : m.player_a;
      errore((await admin.from("matches").update({ status: "finito", winner, a_tavolino: true, move_a: null, move_b: null }).eq("id", m.id).neq("status", "finito")).error);
    }
    if (ferme.length) continue;
    if (aperte.length) {
      if (!t.turno_scade) return;
      const scade = new Date(t.turno_scade).getTime();
      if (ora >= scade) {
        for (const m of aperte) {
          const { error } = await admin.from("matches").update({ status: "finito", winner: aTavolino(m, players, tutte), a_tavolino: true, move_a: null, move_b: null }).eq("id", m.id).neq("status", "finito");
          errore(error);
        }
        continue;
      }
      const chiave = `promemoria_${t.status}_${t.current_round}`;
      if (scade - ora <= (t.minuti_turno ? 5 * MINUTO : 12 * ORA) && await segna(admin, t, chiave)) {
        const manca = aperte.flatMap((m) => [m.move_a ? null : m.player_a, m.move_b ? null : m.player_b]).filter(Boolean) as string[];
        await inviaPush(admin, manca, { title: t.minuti_turno ? "Ultimi minuti per giocare" : "Ultime ore per giocare", body: `${t.name}: il turno si chiude ${t.minuti_turno ? "alle " + alle(t.turno_scade) : "il " + quando(t.turno_scade)}. Se non giochi perdi a tavolino.`, url: SITO + "?apri=tornei", tag: `scade-${id}-${chiave}` });
      }
      return;
    }
    const dopo = passoDopo(t);
    const { data, error } = await admin.from("tournaments").update({ ...dopo, turno_scade: dopo.status === "finito" ? null : scadenza(t) })
      .eq("id", id).eq("status", t.status).eq("current_round", t.current_round).select().maybeSingle();
    errore(error);
    if (!data || data.status === "finito") return;
    await creaPartite(admin, data, players, tutte);
  }
}

export async function giroTutti(admin: any) {
  const { data, error } = await admin.from("tournaments").select("id").neq("status", "finito");
  errore(error);
  const falliti: string[] = [];
  for (const t of data ?? []) { try { await giro(admin, t.id); } catch (e) { console.error(t.id, e); falliti.push(t.id); } }
  await admin.from("sveglia").update({ ultimo_giro: new Date().toISOString(), esito: { tornei: (data ?? []).length, falliti } }).eq("id", 1);
  return { tornei: (data ?? []).length, falliti: falliti.length };
}

export async function invitaInBlocco(admin: any, t: any, da: string, club: string | null) {
  const { data, error } = await admin.rpc("invita_blocco", { p_torneo: t.id, p_da: da, p_club: club });
  errore(error);
  const righe = (data ?? []) as { invito: string; giocatore: string }[];
  const { data: chi } = await admin.from("profiles").select("display_name").eq("id", da).maybeSingle();
  const arrivate = await inviaPush(admin, righe.map((r) => r.giocatore), { title: "Sei invitato a un torneo!",
    body: `${chi?.display_name ?? "Un giocatore"} ti invita a «${t.name}».` + (t.iscrizioni_fino ? ` Iscrizioni fino al ${quando(t.iscrizioni_fino)}.` : ""), url: SITO + "?apri=tornei", tag: "torneo-" + t.id });
  const log = righe.filter((r) => arrivate.includes(r.giocatore)).map((r) => ({ invite_id: r.invito, recipient: r.giocatore }));
  if (log.length) await admin.from("push_log_invites").upsert(log, { onConflict: "invite_id,recipient", ignoreDuplicates: true });
  return { inviti: righe.length, notifiche: arrivate.length };
}

// Nuove date (solo prima del via): restituisce un messaggio se non vanno bene.
export function controllaDate(fino: unknown, inizio: unknown): string | null {
  const f = new Date(String(fino)).getTime(), i = new Date(String(inizio)).getTime();
  if (!isFinite(f) || !isFinite(i)) return "Servono tutte e due le date: chiusura delle iscrizioni e inizio.";
  if (f <= Date.now()) return "Le iscrizioni devono chiudersi in una data futura.";
  if (i < f) return "L'inizio deve venire dopo la chiusura delle iscrizioni.";
  if (i > Date.now() + 90 * 24 * ORA) return "L'inizio può essere al massimo tra 90 giorni.";
  return null;
}
export async function spostaDate(admin: any, t: any, fino: string, inizio: string) {
  const { data, error } = await admin.from("tournaments").update({ iscrizioni_fino: fino, inizio_il: inizio, avvisi: {} })
    .eq("id", t.id).eq("status", "iscrizione").select().maybeSingle();
  errore(error);
  if (!data) return false;
  const chi = (await iscritti(admin, t.id)).map((p: any) => p.profile_id).filter((x: string) => x !== t.organizer);
  await inviaPush(admin, chi, { title: "Date cambiate", body: `${t.name} ora comincia il ${quando(inizio)}.`, url: SITO + "?apri=tornei", tag: "date-" + t.id });
  return true;
}
export async function elimina(admin: any, t: any) {
  const chi = (await iscritti(admin, t.id)).map((p: any) => p.profile_id).filter((x: string) => x !== t.organizer);
  errore((await admin.from("tournament_invites").delete().eq("tournament_id", t.id)).error);
  errore((await admin.from("tournaments").delete().eq("id", t.id)).error);
  await inviaPush(admin, chi, { title: "Torneo annullato", body: `${t.name} è stato annullato dall'organizzatore.`, url: SITO, tag: "annullato-" + t.id });
}
