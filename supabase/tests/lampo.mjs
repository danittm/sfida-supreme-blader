// Partita lampo SOLO sulla copia locale: coda, accoppiamento, tempo scaduto, persa a tavolino,
// avversario automatico dopo 30 secondi, senza limite al giorno (oltre il tetto niente stelle né XP). Niente browser.
// Uso: node supabase/tests/lampo.mjs
import { ok, fine, rest, post, patch, funzione, utente, sleep, DECK, API, ANON } from "./aiuto.mjs";

const L = (u, azione, extra = {}) => funzione("gioca", { azione, ...extra }, u.tok);
const G = (u, d, azione, extra = {}) => funzione("gioca", { azione, tipo: "duello", id: d, ...extra }, u.tok);
const riga = async (id) => (await rest("duels?id=eq." + id)).data[0];
const fa = (s) => new Date(Date.now() - s * 1000).toISOString();
const [a, b, c, e, f] = [await utente("Lia"), await utente("Max"), await utente("Neo"), await utente("Ugo"), await utente("Zoe")];
const bot = (await rest("bot?attivo=eq.true")).data.map((x) => x.profile_id);

// 1. Coda e accoppiamento
let r = await L(a, "lampo_entra", { deck: { combos: [{ lama: "squalo" }] } });
ok("combo non valide: rifiutato", r.status === 400, r);
r = await L(a, "lampo_entra", { deck: DECK });
ok("da solo: in attesa, mancano circa 30 secondi", r.data?.stato === "attesa" && r.data.mancano > 25 && r.data.mancano <= 30 && !!r.data.ora, r);
ok("in coda: vede la sua riga", (await rest("coda_lampo", {}, a.tok)).data?.length === 1);
r = await L(b, "lampo_entra", { deck: DECK });
ok("il secondo trova subito il primo", r.data?.stato === "pronto" && !!r.data.duello, r);
const d1 = r.data.duello;
r = await L(a, "lampo_stato");
ok("il primo riceve lo stesso duello", r.data?.stato === "pronto" && r.data.duello === d1, r);
let d = await riga(d1);
ok("duello lampo in corso, 4 punti, combo dal server", d.lampo && d.status === "in_corso" && d.target === 4 && d.challenger_id === a.id && d.opponent_id === b.id && !!d.deck_a && !!d.deck_b);
ok("30 secondi per l'ordine", Math.abs(Date.parse(d.scade_il) - Date.now() - 30000) < 6000, d.scade_il);
ok("coda svuotata", (await rest("coda_lampo?profile_id=in.(" + a.id + "," + b.id + ")")).data.length === 0);
r = await L(a, "lampo_entra", { deck: DECK });
ok("con una lampo aperta si torna a quella", r.data?.stato === "pronto" && r.data.duello === d1, r);

// 2. Sicurezza: coda e colonne nuove
await L(c, "lampo_entra", { deck: DECK });
ok("estraneo NON vede la riga di un altro in coda", (await rest("coda_lampo?profile_id=eq." + c.id, {}, e.tok)).data.length === 0);
ok("chi è in coda vede solo la sua", (await rest("coda_lampo", {}, c.tok)).data.every((x) => x.profile_id === c.id));
ok("NON si entra in coda scrivendo la tabella", (await post("coda_lampo", { profile_id: e.id, deck: DECK }, e.tok)).status >= 400);
ok("NON si cambia la riga di un altro", ((x) => x.status >= 400 || !x.data?.length)(await patch("coda_lampo?profile_id=eq." + c.id, { duello_id: d1 }, e.tok)));
ok("NON si accoppia da soli", (await rest("rpc/lampo_accoppia", { method: "POST", body: JSON.stringify({ p_io: e.id }) }, e.tok)).status >= 400);
ok("anon NON legge la coda", (await fetch(API + "/rest/v1/coda_lampo", { headers: { apikey: ANON } })).status >= 400 || (await (await fetch(API + "/rest/v1/coda_lampo", { headers: { apikey: ANON } })).json()).length === 0);
await patch("duels?id=eq." + d1, { scade_il: fa(-999), saltate_b: 5, lampo: false, a_tavolino: true, deck_a: DECK }, a.tok);
d = await riga(d1); ok("il browser NON cambia scadenza, mosse saltate, lampo, tavolino", d.lampo && !d.a_tavolino && d.saltate_b === 0 && Date.parse(d.scade_il) < Date.now() + 60000);
ok("chi partecipa vede il duello", (await rest("duels?id=eq." + d1, {}, b.tok)).data.length === 1);
r = await L(c, "lampo_esci"); ok("esce dalla coda", r.data?.stato === "fuori" && (await rest("coda_lampo?profile_id=eq." + c.id)).data.length === 0);

// 3. Tempo: ordini, lancio, tempo scaduto, persa a tavolino
r = await G(a, d1, "ordine", { gruppo: 0, perm: [0, 1, 2] }); ok("ordine di Lia", r.status === 200, r);
r = await G(b, d1, "ordine", { gruppo: 0, perm: [2, 1, 0] });
d = await riga(d1); ok("ordini pronti: 20 secondi per il lancio", Math.abs(Date.parse(d.scade_il) - Date.now() - 20000) < 6000, d.scade_il);
await G(a, d1, "mossa", { pos: 80 });
await patch("duels?id=eq." + d1, { scade_il: fa(1) }); // Max non lancia in tempo
r = await G(a, d1, "risolvi");
d = await riga(d1); ok("tempo scaduto: il server lancia per Max, battle giocata", d.battles.length === 1 && d.saltate_b === 1 && d.saltate_a === 0, { n: d.battles.length, sa: d.saltate_a, sb: d.saltate_b });
ok("lancio al centro per chi non c'era", d.battles[0].launch_b.pos === 50, d.battles[0].launch_b);
ok("dopo la battle: tempo per guardarla e lanciare", Date.parse(d.scade_il) - Date.now() > 25000, d.scade_il);
await G(a, d1, "mossa", { pos: 80 });
await patch("duels?id=eq." + d1, { scade_il: fa(1) });
await G(a, d1, "risolvi");
d = await riga(d1);
ok("seconda mossa saltata di fila: Max perde a tavolino", d.status === "finito" && d.a_tavolino && d.winner === a.id && d.saltate_b === 2, { s: d.status, w: d.winner, t: d.a_tavolino });

// 4. Tornare a giocare azzera il conto delle mosse saltate
await L(a, "lampo_entra", { deck: DECK }); const d2 = (await L(b, "lampo_entra", { deck: DECK })).data.duello; await L(a, "lampo_stato");
await G(a, d2, "ordine", { gruppo: 0, perm: [0, 1, 2] }); await patch("duels?id=eq." + d2, { scade_il: fa(1) }); await G(a, d2, "risolvi");
d = await riga(d2); ok("ordine saltato: il server lo sceglie per Max", d.saltate_b === 1 && (d.orders_b || [])[0] === true, d);
await G(b, d2, "mossa", { pos: 70 });
d = await riga(d2); ok("Max torna a giocare: conto azzerato", d.saltate_b === 0, d.saltate_b);

// 5. Nessuno libero: avversario automatico dopo 30 secondi, anche dopo tante partite nello stesso giorno
r = await L(e, "lampo_entra", { deck: DECK }); ok("Ugo in attesa", r.data?.stato === "attesa", r);
await patch("coda_lampo?profile_id=eq." + e.id, { entrata: fa(31) });
r = await L(e, "lampo_stato");
ok("dopo 30 secondi: un avversario automatico", r.data?.stato === "pronto" && r.data.bot === true, r);
d = await riga(r.data.duello);
ok("duello lampo con un bot, che ha già scelto l'ordine", d.lampo && bot.includes(d.opponent_id) && (d.orders_b || [])[0] === true, d);
for (let i = 0; i < 12; i++) await post("duels", { challenger_id: f.id, opponent_id: bot[i % bot.length], challenger_name: f.nome, opponent_name: "b", challenger_username: "z", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "finito", winner: f.id, score_a: 4, score_b: 0, target: 4, created_at: fa(3600) });
await L(f, "lampo_entra", { deck: DECK }); await patch("coda_lampo?profile_id=eq." + f.id, { entrata: fa(31) });
r = await L(f, "lampo_stato");
ok("già 12 partite oggi con i bot: un avversario automatico lo stesso", r.data?.stato === "pronto" && r.data.bot === true, r);
ok("ci sono 12 avversari automatici", bot.length === 12, bot.length);
ok("e la coda è vuota", (await rest("coda_lampo?profile_id=eq." + f.id)).data.length === 0);
ok("senza login: rifiutato", (await funzione("gioca", { azione: "lampo_entra", deck: DECK })).status === 401);
fine();
