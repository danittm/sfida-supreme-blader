// Regia: accesso con secondo codice, ogni azione e il suo annullamento, blocchi ed eliminazione.
// Solo copia locale. Uso: node supabase/tests/regia.mjs
import { createHmac } from "crypto";
import { ok, fine, rest, post, patch, funzione, utente, iscrivi, torneoDi, codice, API, ANON, DECK, accedi } from "./aiuto.mjs";
const tra = (ore) => new Date(Date.now() + ore * 3600e3).toISOString();
export function totp(segreto) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bit = ""; for (const c of segreto.replace(/=+$/, "")) bit += A.indexOf(c).toString(2).padStart(5, "0");
  const k = Buffer.from(bit.match(/.{8}/g).map((b) => parseInt(b, 2))), t = Buffer.alloc(8); t.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", k).update(t).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}
const auth = async (path, body, tok) => (await fetch(API + "/auth/v1/" + path, { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
const [capo, a, b, c, d, e] = [await utente("Capo"), await utente("Anna"), await utente("Beppe"), await utente("Carla"), await utente("Dino"), await utente("Elio")];
for (const u of [capo, a, b, c, d, e]) await patch("profiles?id=eq." + u.id, { deck: DECK });
let tok = a.tok; const R = (azione, x = {}) => funzione("regia", { azione, ...x }, tok);

// Accesso
ok("giocatore normale: no", (await R("dati")).status === 403);
ok("senza login: no", (await funzione("regia", { azione: "dati" })).status === 401);
await post("amministratori", { id: capo.id }); tok = capo.tok;
let r = await R("dati"); ok("amministratore senza secondo codice: no", r.status === 403 && r.data.codice === true, r);
ok("nessuno si nomina amministratore", (await post("amministratori", { id: a.id }, a.tok)).status >= 400);
for (const t of ["amministratori", "registro_regia"]) ok(`tabella ${t} chiusa al browser`, (await rest(t, {}, a.tok)).status >= 400);
const f = await auth("factors", { factor_type: "totp", friendly_name: "regia" }, capo.tok), ch = await auth(`factors/${f.id}/challenge`, {}, capo.tok);
const v = await auth(`factors/${f.id}/verify`, { challenge_id: ch.id, code: totp(f.totp.secret) }, capo.tok); tok = v.access_token;
r = await R("dati"); ok("con il secondo codice entra", r.status === 200 && r.data.giocatori.length >= 6, r.data?.error);
ok("i dati protetti non viaggiano nell'elenco", !/@test\.local|"fascia_eta"|"email"/.test(JSON.stringify(r.data)));
const n0 = r.data.online; ok("online ora: solo un numero", Number.isInteger(n0), r.data.online);
await post("rpc/uso_segna", { p_accesso: crypto.randomUUID(), p_codice: crypto.randomUUID(), p_sezioni: { home: 30 }, p_sistema: "iPhone", p_icona: false }, b.tok);
ok("online ora: chi usa il gioco si conta", (await R("dati")).data.online === n0 + 1);
ok("online ora: tabella chiusa al browser", (await rest("uso_ora", {}, b.tok)).status >= 400);
const solaEmail = await accedi(capo.email); tok = solaEmail; ok("un nuovo accesso con sola email non basta", (await R("dati")).status === 403); tok = v.access_token;

// Giocatori
const prof = async (u) => (await rest("profiles?id=eq." + u.id)).data[0];
r = await R("nome", { id: a.id, nome: "Annina" }); ok("cambia nome", r.status === 200 && (await prof(a)).display_name === "Annina", r);
ok("nome doppio rifiutato", (await R("nome", { id: b.id, nome: "annina" })).status === 409);
await R("annulla", { id: r.data.annulla }); ok("annulla: torna il nome di prima", (await prof(a)).display_name.startsWith("Anna-"));
ok("non si annulla due volte", (await R("annulla", { id: r.data.annulla })).status === 409);
const xp = async () => (await rest("xp_correzioni?profile_id=eq." + a.id, {}, b.tok)).data[0]?.xp ?? 0;
r = await R("xp", { id: a.id, xp: 30 }); ok("XP +30, lo vedono tutti", (await xp()) === 30); await R("annulla", { id: r.data.annulla }); ok("annulla XP", (await xp()) === 0);
// Titolo di beta tester: regalo della beta e «Pioniere della beta», si annulla; il regalo di benvenuto NON fa pionieri
const pionieri = async () => ((await post("rpc/pionieri", {}, b.tok)).data || []).map((x) => typeof x === "string" ? x : x.pionieri);
ok("prima: Carla non è pioniera", !(await pionieri()).includes(c.id));
await post("rpc/premio_benvenuto", {}, c.tok);
await post("premi_presi", { profile_id: c.id, premio_id: "x-supernova-ghiaccio" }).catch(() => {});
ok("il regalo di benvenuto e una skin del negozio NON fanno pionieri", !(await pionieri()).includes(c.id));
r = await R("beta_tester", { id: c.id, motivo: "tester" });
ok("titolo di beta tester: pioniera e segnata nei dati", r.status === 200 && (await pionieri()).includes(c.id) && (await R("dati")).data.giocatori.find((g) => g.id === c.id)?.beta === true, r);
await R("annulla", { id: r.data.annulla }); ok("annulla il titolo di beta tester", !(await pionieri()).includes(c.id));
ok("un giocatore non si dà il regalo della beta", (await post("premi_presi", { profile_id: c.id, premio_id: "x-cometa-pioniere" }, c.tok)).status >= 400);
ok("un giocatore non chiama la regia per il titolo", (await funzione("regia", { azione: "beta_tester", id: c.id }, c.tok)).status === 403);
ok("un giocatore non si dà XP", (await post("xp_correzioni", { profile_id: a.id, xp: 999 }, a.tok)).status >= 400);
const duello = (x, y, extra = {}) => post("duels", { challenger_id: x.id, opponent_id: y.id, challenger_name: x.nome, opponent_name: y.nome, challenger_username: "x", opponent_username: "y", deck_a: DECK, ...extra }, x.tok);
r = await R("sospendi", { id: a.id, giorni: 7, motivo: "prova" });
let du = await duello(a, b); ok("sospeso: non sfida e legge perché", du.status >= 400 && /sospeso fino/.test(du.data.message), du);
ok("sospeso: vede solo la sua sospensione", (await rest("sospensioni", {}, a.tok)).data.length === 1 && (await rest("sospensioni", {}, b.tok)).data.length === 0);
ok("sospeso: non se la toglie", !((await rest("sospensioni?profile_id=eq." + a.id, { method: "DELETE" }, a.tok)).status < 300) || (await rest("sospensioni?profile_id=eq." + a.id)).data.length === 1);
await R("annulla", { id: r.data.annulla }); ok("sospensione tolta: sfida di nuovo", (du = await duello(a, b)).status === 201, du);
ok("non può sospendere sé stesso", (await R("sospendi", { id: capo.id, giorni: 1 })).status === 400);
await post("profiles_private", { id: a.id, fascia_eta: "10-13", provincia: "Ravenna" });
r = await R("protetti", { id: a.id }); ok("dati protetti su richiesta e nel registro", r.data.extra.fascia_eta === "10-13" && r.data.extra.provincia === "Ravenna" && (await rest("registro_regia?azione=eq.protetti")).data.length >= 1);

// Partite
let D = du.data[0]; await patch("duels?id=eq." + D.id, { status: "in_corso", deck_b: DECK }, b.tok);
const riga = async (t, id) => (await rest(`${t}?id=eq.${id}`)).data[0];
ok("sollecito senza notifiche: va in bacheca", (await R("sollecita", { tipo: "duello", id: D.id })).status === 200 && (await rest("bacheca", {}, a.tok).then((x) => x.status >= 400)) && (await rest("bacheca?select=id,titolo&titolo=eq.Tocca a te!", {}, a.tok)).data.length === 1 && (await rest("bacheca?select=id,titolo&titolo=eq.Tocca a te!", {}, c.tok)).data.length === 0);
r = await R("vittoria", { tipo: "duello", id: D.id, vincitore: a.id }); let z = await riga("duels", D.id); ok("assegna vittoria", z.status === "finito" && z.winner === a.id && z.score_a === 4, z);
await R("annulla", { id: r.data.annulla }); z = await riga("duels", D.id); ok("annulla: la partita si riapre com'era", z.status === "in_corso" && !z.winner && z.score_a === 0);
r = await R("annulla_duello", { id: D.id }); ok("annulla duello", (await riga("duels", D.id)).status === "rifiutato"); await R("annulla", { id: r.data.annulla }); ok("duello ripristinato", (await riga("duels", D.id)).status === "in_corso");
ok("azione interna non chiamabile", (await R("_riapri", { tipo: "duello", id: D.id, status: "finito" })).status === 400);

// Interruttori e manutenzione
const gioca = (u, x) => funzione("gioca", x, u.tok);
for (const [k, prova] of [["duelli", () => duello(c, d)], ["club", () => post("clubs", { name: "X" + codice(), owner_id: c.id }, c.tok)], ["tornei", () => post("tournaments", { code: codice(), name: "x", organizer: c.id }, c.tok)]]) {
  await R("interruttore", { chiave: k, acceso: false }); const no = await prova(); await R("interruttore", { chiave: k, acceso: true }); const si = await prova();
  ok(`interruttore ${k}`, no.status >= 400 && /pausa/.test(no.data.message) && si.status === 201, [no.status, si.status, si.data]);
}
await R("interruttore", { chiave: "duelli", acceso: false }); ok("duelli spenti: quelli iniziati si finiscono", (await gioca(a, { azione: "ordine", tipo: "duello", id: D.id, gruppo: 0, perm: [0, 1, 2] })).status === 200); await R("interruttore", { chiave: "duelli", acceso: true });
await R("interruttore", { chiave: "manutenzione", acceso: true }); r = await gioca(b, { azione: "ordine", tipo: "duello", id: D.id, gruppo: 0, perm: [0, 1, 2] }); ok("manutenzione: non si gioca, con il motivo", r.status === 423 && /manutenzione/.test(r.data.error), r);
await R("interruttore", { chiave: "manutenzione", acceso: false }); ok("fine manutenzione: si gioca", (await gioca(b, { azione: "ordine", tipo: "duello", id: D.id, gruppo: 0, perm: [0, 1, 2] })).status === 200);
ok("gli interruttori non si toccano dal browser", (await patch("impostazioni?chiave=eq.duelli", { acceso: false }, a.tok)).status >= 400);

// Valori dei pezzi
r = await R("prova", { valori: { "lame|squalo|a": 12 }, attuali: {} }); ok("prova di equilibrio", r.data?.dopo?.squalo > r.data?.prima?.squalo + 5, r.data);
ok("valori assurdi rifiutati", (await R("pubblica", { valori: { "lame|squalo|a": 99 } })).status === 400);
const v0 = (await riga("duels", D.id)).valori_v; r = await R("pubblica", { valori: { "lame|squalo|a": 12 } });
const D2 = (await duello(c, a)).data[0]; ok("la partita nuova prende i valori nuovi, quella in corso no", D2.valori_v === v0 + 1 && (await riga("duels", D.id)).valori_v === v0, [v0, D2.valori_v]);
await patch("duels?id=eq." + D2.id, { status: "in_corso", deck_b: DECK }, a.tok);
const battle = async (D, x, y) => { for (const u of [x, y]) await gioca(u, { azione: "ordine", tipo: "duello", id: D.id, gruppo: 0, perm: [0, 1, 2] }); await gioca(x, { azione: "mossa", tipo: "duello", id: D.id, pos: 50 }); return (await gioca(y, { azione: "mossa", tipo: "duello", id: D.id, pos: 50 })).data?.battle; };
const b1 = await battle(D, a, b), b2 = await battle(D2, c, a); ok("il server usa i valori giusti per ciascuna", b1 && b2 && b2.c_a > b1.c_a, [b1?.c_a, b2?.c_a]);
await R("annulla", { id: r.data.annulla }); r = await R("dati"); ok("annulla: valori di prima, come nuova versione", Object.keys(r.data.valori.valori).length === 0 && r.data.valori.versione === v0 + 2, r.data.valori);

// Torneo ufficiale
const clubC = (await post("clubs", { name: "Club R" + codice(), owner_id: b.id }, b.tok)).data[0]; await post("club_members", { club_id: clubC.id, profile_id: b.id, role: "owner" }, b.tok); await post("club_members", { club_id: clubC.id, profile_id: c.id, role: "member" });
r = await R("torneo_crea", { nome: "Natale", posti: 32, ore: 48, fino: tra(5), inizio: tra(6), gioco: true, invita: true }); const T = r.data.extra; ok("torneo ufficiale con invito a tutti", r.status === 200 && T.inviti >= 5 && (await torneoDi(T.id)).ufficiale, r);
ok("invito normale per ogni giocatore", (await rest(`tournament_invites?tournament_id=eq.${T.id}&invitee_id=eq.${e.id}`, {}, e.tok)).data[0]?.status === "pending");
for (const u of [a, b, c, d]) await iscrivi(T, u);
ok("togli un iscritto prima del via", (await R("torneo_togli", { id: T.id, giocatore: d.id })).status === 200 && (await rest("tournament_players?tournament_id=eq." + T.id)).data.length === 4);
ok("sposta date", (await R("torneo_date", { id: T.id, fino: tra(7), inizio: tra(8) })).status === 200);
ok("avvia subito", (await R("torneo_avvia", { id: T.id })).status === 200 && (await torneoDi(T.id)).status === "svizzera");
let ms = (await rest(`matches?tournament_id=eq.${T.id}`)).data, m1 = ms[0]; r = await R("vittoria", { tipo: "partita", id: m1.id, vincitore: m1.player_a });
const cl = async (id) => (await rest(`tournament_players?tournament_id=eq.${T.id}&profile_id=eq.${id}`)).data[0].wins;
ok("vittoria in torneo: conta in classifica", (await cl(m1.player_a)) === 1); await R("annulla", { id: r.data.annulla }); ok("annullata: classifica di nuovo a zero", (await cl(m1.player_a)) === 0);

// Invito automatico a chi si registra dopo
const nuovo = async () => { const u = await utente("Nuovo" + codice(), true); u.reg = await post("profiles", { id: u.id, display_name: u.nome }, u.tok); return u; };
const inviti = async (u) => (await rest(`tournament_invites?invitee_id=eq.${u.id}`, {}, u.tok)).data.filter((i) => i.inviter_id === capo.id); // solo i tornei di questa prova
{ const q = (await R("torneo_crea", { nome: "Una sera", posti: 8, ore: 0, minuti: 15, fino: tra(5), inizio: tra(6), gioco: false, invita: false })).data.extra; const tt = await torneoDi(q.id); ok("torneo ufficiale in una sera: 15 minuti a turno", tt.minuti_turno === 15 && tt.ore_turno === null, tt); await R("torneo_elimina", { id: q.id }); }
const crea = async (x) => (await R("torneo_crea", { nome: "Auto", posti: 4, ore: 24, fino: tra(5), inizio: tra(6), gioco: false, invita: true, ...x })).data.extra.id;
const A1 = await crea(), AClub = await crea({ club: clubC.id }), ASenza = await crea({ invita: false });
let nu = await nuovo(), iv = await inviti(nu); ok("nuovo iscritto: invito solo al torneo ufficiale aperto a tutti", nu.reg.status === 201 && iv.length === 1 && iv[0].tournament_id === A1 && iv[0].status === "pending", [nu.reg, iv]);
ok("e può entrare", (await iscrivi({ id: A1 }, nu)).status === 201);
await R("torneo_invita", { id: ASenza }); nu = await nuovo(); ok("«Invita tutti» accende l'invito ai nuovi", (await inviti(nu)).some((i) => i.tournament_id === ASenza));
await patch("tournaments?id=eq." + ASenza, { iscrizioni_fino: tra(-1) }); nu = await nuovo(); ok("iscrizioni chiuse: nessun invito", !(await inviti(nu)).some((i) => i.tournament_id === ASenza));
for (const u of [a, c, d]) await iscrivi({ id: A1 }, u); nu = await nuovo(); ok("torneo pieno: nessun invito", nu.reg.status === 201 && !(await inviti(nu)).length);
const A2 = await crea(); await R("interruttore", { chiave: "tornei", acceso: false }); nu = await nuovo(); ok("tornei in pausa: ci si registra lo stesso, senza invito", nu.reg.status === 201 && !(await inviti(nu)).length, nu.reg); await R("interruttore", { chiave: "tornei", acceso: true });
const furbo = (await post("tournaments", { code: codice(), name: "furbo", organizer: a.id, invita_nuovi: true, ufficiale: true }, a.tok)).data[0]; await patch("tournaments?id=eq." + furbo.id, { invita_nuovi: true }, a.tok);
ok("un giocatore non può accenderlo", (await torneoDi(furbo.id)).invita_nuovi === false);
for (const id of [A1, A2, AClub, ASenza]) await R("torneo_elimina", { id });

// Premi
const vede = async (u) => (await rest("premi?select=*", {}, u.tok)).data, pz = { tipo: "pezzo", kind: "punte", nome: "Prova <b>", type: "attacco", a: 5, d: 4, s: 3, icona: "🌟", potere: "rimonta", punti: 80, stato: "bozza" };
ok("premi in anteprima: li legge chi ha l'account, non gli sconosciuti", (await vede(a)).length >= 6 && (await fetch(API + "/rest/v1/premi", { headers: { apikey: ANON } })).status >= 400);
r = await R("premio_salva", pz); const pid = r.data.extra?.id; ok("premio in bozza: nascosto ai giocatori", r.status === 200 && !(await vede(a)).some((x) => x.id === pid), r);
ok("la bozza la vede chi gestisce il gioco", (await vede(capo)).some((x) => x.id === pid && x.stato === "bozza")); ok("ma neanche lui la modifica dal gioco", (await patch("premi?id=eq." + pid, { a: 12 }, capo.tok)).status >= 400);
await R("premio_salva", { ...pz, id: pid, stato: "anteprima" }); ok("pubblicato: i giocatori lo vedono", (await vede(a)).some((x) => x.id === pid && x.potere === "rimonta"));
r = await R("premio_salva", { ...pz, id: pid, stato: "anteprima", a: 9 }); await R("annulla", { id: r.data.annulla }); ok("annulla: tornano i valori di prima", (await vede(a)).find((x) => x.id === pid).a === 5);
r = await R("premio_togli", { id: pid }); ok("premio eliminato", !(await vede(a)).some((x) => x.id === pid)); await R("annulla", { id: r.data.annulla }); ok("annulla: il premio torna", (await vede(a)).some((x) => x.id === pid)); await R("premio_togli", { id: pid });
for (const [n, x] of [["valore fuori scala", { a: 13 }], ["superpotere inventato", { potere: "toString" }], ["punti negativi", { punti: -1 }], ["lama senza immagine", { kind: "lame" }], ["immagine esterna", { immagine: "https://x.it/a.jpg" }], ["foto che non è una foto", { kind: "lame", foto: btoa("<svg onload=alert(1)>".repeat(20)) }]]) ok("premio rifiutato: " + n, (await R("premio_salva", { ...pz, ...x })).status === 400);
r = await R("prova_premio", pz); ok("prova di equilibrio del premio", r.status === 200 && r.data.vittorie > 40 && r.data.vittorie < 60, r);
ok("un giocatore non crea né modifica premi", (await post("premi", { id: "x-furbo", tipo: "skin", kind: "lame", base: "squalo", nome: "x", stato: "anteprima" }, a.tok)).status >= 400 && (await patch("premi?id=eq.x-eclissi", { a: 12 }, a.tok)).status >= 400);
ok("un giocatore non carica immagini", (await fetch(API + "/storage/v1/object/premi/furbo.jpg", { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + a.tok, "Content-Type": "image/jpeg" }, body: "x" })).status >= 400);

// Elimina giocatore: in torneo, con club e duelli
ok("elimina: serve il nome esatto", (await R("elimina_giocatore", { id: b.id, conferma: "boh" })).status === 400 && !!(await prof(b)).username);
r = await R("elimina_giocatore", { id: b.id, conferma: (await prof(b)).display_name }); let pb = await prof(b);
ok("eliminato: anonimo", r.status === 200 && pb.eliminato && /^Giocatore eliminato/.test(pb.display_name) && !pb.username && !pb.deck, [r, pb]);
ok("eliminato: account cancellato", !(await accedi(b.email)));
ok("eliminato: il nome sparisce anche dai duelli", !(await rest("duels?opponent_name=eq." + b.nome)).data.length && !JSON.stringify((await R("dati")).data.registro).includes(b.nome));
ok("eliminato: il club passa al membro più anziano", (await riga("clubs", clubC.id)).owner_id === c.id);
ok("eliminato: in torneo perde a tavolino", (await rest(`matches?tournament_id=eq.${T.id}&status=eq.finito`)).data.some((m) => m.a_tavolino && [m.player_a, m.player_b].includes(b.id)));
ok("un amministratore non si elimina", (await R("elimina_giocatore", { id: capo.id, conferma: (await prof(capo)).display_name })).status === 409);
ok("elimina torneo in corso", (await R("torneo_elimina", { id: T.id })).status === 200 && !(await torneoDi(T.id)));
ok("sciogli club", (await R("club_sciogli", { id: clubC.id })).status === 200 && !(await riga("clubs", clubC.id)));

// Bacheca
r = await R("avviso", { titolo: "Ciao", testo: "Solo per Elio", a: "id:" + e.id, push: true }); const legge = async (u) => (await rest("bacheca?select=id,titolo&titolo=eq.Ciao", {}, u.tok)).data;
ok("avviso a uno solo: lo vede solo lui", (await legge(e)).length === 1 && (await legge(c)).length === 0);
ok("segnare come letto: solo per sé", (await post("bacheca_letti", { avviso_id: (await legge(e))[0].id, profile_id: e.id }, e.tok)).status === 201 && (await post("bacheca_letti", { avviso_id: (await legge(e))[0].id, profile_id: c.id }, e.tok)).status >= 400);
ok("un giocatore non scrive in bacheca", (await post("bacheca", { titolo: "x" }, e.tok)).status >= 400);
await R("avviso_togli", { id: (await legge(e))[0].id }); ok("avviso tolto", (await legge(e)).length === 0);
ok("eliminato nessun errore interno nel registro", (await R("dati")).status === 200);
await rest("amministratori?id=eq." + capo.id, { method: "DELETE" }); ok("tolto dagli amministratori: fuori subito", (await R("dati")).status === 403);
fine();
