// Reazioni in partita SOLO sulla copia locale: solo le 6 faccine, solo chi gioca, limiti, chi le legge.
// Uso: node supabase/tests/reazioni.mjs
import { ok, fine, rest, post, patch, funzione, utente, sleep, DECK, API, ANON } from "./aiuto.mjs";

const R = (u, id, faccina) => funzione("gioca", { azione: "reazione", tipo: "duello", id, faccina }, u.tok);
const [a, b, e] = [await utente("Rea"), await utente("Ben"), await utente("Est")];
const d = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "in_corso", target: 4 })).data[0];

let r = await R(a, d.id, "fuoco"); ok("chi gioca manda una faccina", r.status === 200 && r.data?.ok, r);
ok("l'avversario la legge", (await rest("reazioni?duello_id=eq." + d.id, {}, b.tok)).data?.[0]?.faccina === "fuoco");
ok("estraneo NON la legge", (await rest("reazioni?duello_id=eq." + d.id, {}, e.tok)).data.length === 0);
ok("anon NON la legge", ((x) => x.status >= 400 || !x.length)(await (await fetch(API + "/rest/v1/reazioni", { headers: { apikey: ANON } })).json().catch(() => ({ status: 401 }))));
r = await R(e, d.id, "fuoco"); ok("estraneo NON manda reazioni", r.status === 403, r);
r = await R(a, d.id, "ciao a tutti"); ok("testo libero NON passa", r.status === 400, r);
r = await R(a, d.id, "wow"); ok("troppo presto: aspetta 3 secondi", r.status === 429, r);
ok("NON si scrive la tabella dal gioco", (await post("reazioni", { duello_id: d.id, da: a.id, faccina: "wow" }, a.tok)).status >= 400);
ok("NON si cancella la reazione di un altro", ((x) => x.status >= 400 || !x.data?.length)(await rest("reazioni?duello_id=eq." + d.id, { method: "DELETE" }, b.tok)));
await sleep(3200); r = await R(b, d.id, "applauso"); ok("anche l'altro risponde", r.status === 200, r);
// limite di 20 a partita
for (let i = 0; i < 19; i++) await post("reazioni", { duello_id: d.id, da: a.id, faccina: "festa", creata_il: new Date(Date.now() - 60000 - i * 1000).toISOString() });
await sleep(3200); r = await R(a, d.id, "festa"); ok("al massimo 20 a partita", r.status === 429 && /tutte/.test(r.data?.error), r);
// duello finito da più di 5 minuti
const v = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "finito", winner: a.id, score_a: 4, score_b: 0, target: 4 })).data[0];
r = await R(b, v.id, "stretta"); ok("appena finito: si può ancora dire «bella partita»", r.status === 200, r);
const w = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "finito", winner: a.id, score_a: 4, score_b: 0, target: 4, updated_at: new Date(Date.now() - 10 * 60000).toISOString() })).data[0];
r = await R(b, w.id, "stretta"); ok("finito da più di 5 minuti: niente reazioni", r.status === 409, { r, u: w.updated_at });
fine();
