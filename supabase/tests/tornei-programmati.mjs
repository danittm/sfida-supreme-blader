// Tornei programmati: date, posti, club, invito in blocco, avvio e turni dal server.
// Solo copia locale. Uso: node supabase/tests/tornei-programmati.mjs
import { ok, fine, rest, post, patch, funzione, utente, iscrivi, torneoDi, codice, sleep } from "./aiuto.mjs";
const tra = (ore) => new Date(Date.now() + ore * 3600e3).toISOString();
const U = []; for (let i = 0; i < 10; i++) U.push(await utente("G" + i));
const [org, b, c, d, e, f, g, h, est, est2] = U;
const crea = (extra, u = org) => post("tournaments", { code: codice(), name: "Prova", organizer: u.id, max_players: 8, ...extra }, u.tok);
const segreto = (await rest("sveglia?id=eq.1")).data[0].segreto;
const sveglia = () => funzione("torneo", { azione: "sveglia" }, null, { "x-sveglia": segreto });
const az = (azione, t, u, x = {}) => funzione("torneo", { azione, id: t.id, ...x }, u.tok);

// Creazione e date
let r = await crea({}); ok("torneo semplice come prima", r.status === 201 && r.data[0].inizio_il === null && !r.data[0].riservato, r);
ok("chiusura nel passato: no", (await crea({ iscrizioni_fino: tra(-1), inizio_il: tra(5) })).status >= 400);
ok("inizio prima della chiusura: no", (await crea({ iscrizioni_fino: tra(5), inizio_il: tra(4) })).status >= 400);
ok("una data sola: no", (await crea({ inizio_il: tra(4) })).status >= 400);
ok("oltre 90 giorni: no", (await crea({ iscrizioni_fino: tra(5), inizio_il: tra(24 * 95) })).status >= 400);
r = await crea({ ufficiale: true, status: "finale", avvisi: { pochi: "x" } }); ok("nessuno si dà da solo «ufficiale» o uno stato", r.data[0].ufficiale === false && r.data[0].status === "iscrizione" && !r.data[0].avvisi.pochi);

// Posti: due ingressi insieme sull'ultimo posto
const pieno = (await crea({ max_players: 4, iscrizioni_fino: tra(2), inizio_il: tra(3) })).data[0];
for (const u of [org, b, c]) await iscrivi(pieno, u);
const due = await Promise.all([iscrivi(pieno, d), iscrivi(pieno, e)]);
ok("ultimo posto: entra uno solo dei due", due.filter((x) => x.status === 201).length === 1, due.map((x) => x.status));
ok("il rifiutato legge il motivo", /pieno/.test(due.find((x) => x.status >= 400)?.data?.message || ""));
await az("avanza", pieno, org); ok("pieno ma con data: aspetta la data", (await torneoDi(pieno.id)).status === "iscrizione");
await patch("tournaments?id=eq." + pieno.id, { status: "svizzera", current_round: 1 }, org.tok);
ok("una pagina vecchia non lo fa partire prima", (await torneoDi(pieno.id)).status === "iscrizione");
await patch("tournaments?id=eq." + pieno.id, { inizio_il: tra(500), ufficiale: true }, org.tok);
ok("date e «ufficiale» non si cambiano dal browser", (await torneoDi(pieno.id)).inizio_il.slice(0, 16) === pieno.inizio_il.slice(0, 16) && !(await torneoDi(pieno.id)).ufficiale);
ok("con data l'avvio a mano è rifiutato", (await az("avvia", pieno, org)).status === 409);
ok("date: un iscritto non può", (await az("date", pieno, b, { fino: tra(5), inizio: tra(6) })).status === 403);
ok("date sbagliate rifiutate", (await az("date", pieno, org, { fino: tra(6), inizio: tra(5) })).status === 400);
ok("date: l'organizzatore può", (await az("date", pieno, org, { fino: tra(5), inizio: tra(6) })).status === 200);

// Iscrizioni chiuse
const chiuso = (await crea({ iscrizioni_fino: tra(1), inizio_il: tra(2) })).data[0];
await patch("tournaments?id=eq." + chiuso.id, { iscrizioni_fino: tra(-0.1) });
r = await iscrivi(chiuso, b); ok("dopo la chiusura non si entra", r.status >= 400 && /chiuse/.test(r.data.message), r);

// Club
const club = (await post("clubs", { name: "Club " + codice(), owner_id: org.id }, org.tok)).data[0];
await post("club_members", [org, b, c, d, e].map((u) => ({ club_id: club.id, profile_id: u.id, role: u === org ? "owner" : "member" })));
ok("torneo di club: un membro non proprietario non può", (await crea({ club_id: club.id }, b)).status >= 400);
ok("torneo di club: un estraneo non può", (await crea({ club_id: club.id }, est)).status >= 400);
const tc = (await crea({ club_id: club.id, ore_turno: 48 })).data[0]; ok("torneo di club: il proprietario può", tc?.riservato === true);
await iscrivi(tc, org);
r = await iscrivi(tc, est); ok("un estraneo non entra nel torneo di club", r.status >= 400 && /riservato/.test(r.data.message), r);
ok("invito in blocco: un membro non può", (await az("invita_club", tc, b)).status === 403);
ok("invito in blocco: un estraneo non può", (await az("invita_club", tc, est)).status === 403);
r = await az("invita_club", tc, org); ok("invito in blocco ai soli membri", r.data?.inviti === 4, r);
const inv = (await rest(`tournament_invites?invitee_id=eq.${b.id}&tournament_id=eq.${tc.id}`, {}, b.tok)).data;
ok("ogni membro vede il suo invito tra quelli normali", inv.length === 1 && inv[0].status === "pending");
await patch("tournament_invites?id=eq." + (await rest(`tournament_invites?invitee_id=eq.${e.id}&tournament_id=eq.${tc.id}`)).data[0].id, { status: "declined" }, e.tok);
r = await az("invita_club", tc, org); ok("ripetuto: nessun doppione e chi ha rifiutato resta fuori", r.data?.inviti === 0 && (await rest(`tournament_invites?invitee_id=eq.${e.id}&tournament_id=eq.${tc.id}`)).data[0].status === "declined", r);
ok("torneo senza club: niente invito in blocco", (await az("invita_club", pieno, org)).status === 403);
ok("la funzione del database non si chiama dal browser", (await rest("rpc/invita_blocco", { method: "POST", body: JSON.stringify({ p_torneo: tc.id, p_da: org.id }) }, org.tok)).status >= 400);
await rest("clubs?id=eq." + club.id, { method: "DELETE" }, org.tok);
ok("club sciolto: il torneo non si apre a tutti", (await iscrivi(tc, est)).status >= 400);

// Accessi
ok("sveglia senza segreto: no", (await funzione("torneo", { azione: "sveglia" })).status === 403);
ok("segreto non leggibile da un giocatore", (await rest("sveglia", {}, org.tok)).status >= 400);
ok("avanza: un estraneo non può", (await az("avanza", pieno, est)).status === 403);
ok("senza login: no", (await funzione("torneo", { azione: "avanza", id: pieno.id })).status === 401);
ok("elimina: un iscritto non può", (await az("elimina", pieno, b)).status === 403);
ok("elimina: l'organizzatore può", (await az("elimina", pieno, org)).status === 200 && !(await torneoDi(pieno.id)));

// Meno di 4: non parte, e le nuove date lo rimettono in gioco
const pochi = (await crea({ iscrizioni_fino: tra(1), inizio_il: tra(2), ore_turno: 24 })).data[0];
for (const u of [org, b, c]) await iscrivi(pochi, u);
await patch("tournaments?id=eq." + pochi.id, { iscrizioni_fino: tra(-2), inizio_il: tra(-1) });
await sveglia(); let t = await torneoDi(pochi.id); ok("sotto i 4 non parte e l'avviso è segnato", t.status === "iscrizione" && !!t.avvisi.pochi);
await az("date", pochi, org, { fino: tra(1), inizio: tra(2) }); ok("dopo le nuove date ci si iscrive ancora", (await iscrivi(pochi, d)).status === 201);

// Torneo intero senza nessuno collegato: solo sveglia e scadenze, con 8 e 5 iscritti
for (const n of [8, 5]) {
  const w = (await crea({ iscrizioni_fino: tra(1), inizio_il: tra(2), ore_turno: 24, name: "Solo sveglia " + n })).data[0];
  for (const u of U.slice(0, n)) await iscrivi(w, u);
  await funzione("torneo", { azione: "avanza", id: w.id }, org.tok);
  await post("tournament_invites", { tournament_id: w.id, inviter_id: org.id, invitee_id: est2.id, invitee_username: "x", status: "pending" }, org.tok);
  await patch("tournaments?id=eq." + w.id, { iscrizioni_fino: tra(-2), inizio_il: tra(-1) });
  await Promise.all([sveglia(), sveglia(), az("avanza", w, org)]);
  t = await torneoDi(w.id); let ms = (await rest("matches?tournament_id=eq." + w.id)).data;
  ok(`${n} iscritti: parte da solo, senza doppioni`, t.status === "svizzera" && t.current_round === 1 && ms.length === Math.ceil(n / 2), [t.status, ms.length]);
  ok("inviti in attesa chiusi al via", (await rest(`tournament_invites?tournament_id=eq.${w.id}&status=eq.pending`)).data.length === 0);
  ok("c'è una scadenza a 24 ore", Math.abs(new Date(t.turno_scade) - Date.now() - 86400e3) < 60e3);
  ok("le combo sono nella partita", !!ms.find((m) => m.player_b).deck_a);
  const avanti = ms.find((m) => m.player_b); // uno è avanti nei punti: deve passare lui
  await patch("matches?id=eq." + avanti.id, { score_b: 2, status: "in_corso" });
  let giri = 0;
  while ((t = await torneoDi(w.id)).status !== "finito" && giri++ < 12) {
    await patch("tournaments?id=eq." + w.id, { turno_scade: tra(-0.01) });
    await Promise.all([sveglia(), sveglia()]);
  }
  ms = (await rest("matches?tournament_id=eq." + w.id + "&order=created_at")).data;
  ok("arriva fino in fondo da solo", t.status === "finito", t);
  ok("passa chi era avanti nei punti", ms.find((m) => m.id === avanti.id).winner === avanti.player_b && ms.find((m) => m.id === avanti.id).a_tavolino);
  ok("una finale e una finale per il terzo posto", ms.filter((m) => m.phase === "finale").length === 1 && ms.filter((m) => m.phase === "terzo").length === 1);
  ok("ogni partita ha un vincitore", ms.every((m) => m.winner && m.status === "finito"));
}
// Turno rimasto senza partite: si riprende
const rotto = (await crea({})).data[0]; for (const u of [org, b, c, d]) await iscrivi(rotto, u);
ok("avvio a mano senza data", (await az("avvia", rotto, org)).status === 200);
await rest("matches?tournament_id=eq." + rotto.id, { method: "DELETE" });
await sveglia(); ok("appena preso: non ci mette le mani", (await rest("matches?tournament_id=eq." + rotto.id)).data.length === 0);
await patch("tournaments?id=eq." + rotto.id, { turno_dal: tra(-1) });
await sveglia(); ok("turno interrotto: partite ricreate", (await rest("matches?tournament_id=eq." + rotto.id)).data.length === 2);
// Pieno senza data: parte subito, come prima
const subito = (await crea({ max_players: 4 })).data[0]; for (const u of [org, b, c, d]) await iscrivi(subito, u);
await az("avanza", subito, b); ok("senza data, al completo parte subito", (await torneoDi(subito.id)).status === "svizzera");
fine();
