// Obiettivo settimanale di club e sfide tra club, SOLO copia locale: conteggio, nastro, chi vede, chi sfida.
// Uso: node supabase/tests/club-settimana.mjs
import { ok, fine, rest, post, utente, DECK } from "./aiuto.mjs";

const rpc = (fn, args, u) => rest("rpc/" + fn, { method: "POST", body: JSON.stringify(args) }, u?.tok);
const [ana, bru, cri, dan, est] = [await utente("Ana"), await utente("Bru"), await utente("Cri"), await utente("Dan"), await utente("Est")];
const c1 = (await post("clubs", { name: "Orbite " + ana.id.slice(0, 4), owner_id: ana.id })).data[0];
const c2 = (await post("clubs", { name: "Stelle " + cri.id.slice(0, 4), owner_id: cri.id })).data[0];
await post("club_members", [{ club_id: c1.id, profile_id: ana.id, role: "owner" }, { club_id: c1.id, profile_id: bru.id, role: "member" }, { club_id: c2.id, profile_id: cri.id, role: "owner" }, { club_id: c2.id, profile_id: dan.id, role: "member" }]);
const vinci = (w, l, extra = {}) => post("duels", { challenger_id: w.id, opponent_id: l.id, challenger_name: w.nome, opponent_name: l.nome, challenger_username: "w", opponent_username: "l", deck_a: DECK, deck_b: DECK, status: "finito", winner: w.id, score_a: 4, score_b: 1, target: 4, ...extra });

let s = (await rpc("club_settimana", { p_club: c1.id }, ana)).data;
ok("obiettivo: 10 vittorie per un club di 2 (minimo)", s?.traguardo === 10 && s.vittorie === 0, s);
ok("estraneo NON vede l'obiettivo del club", (await rpc("club_settimana", { p_club: c1.id }, est)).data === null);
ok("chi è di un altro club NON lo vede", (await rpc("club_settimana", { p_club: c1.id }, cri)).data === null);
for (let i = 0; i < 7; i++) await vinci(bru, est);
for (let i = 0; i < 3; i++) await vinci(ana, est);
await vinci(ana, est, { a_tavolino: true });
await vinci(ana, est, { updated_at: new Date(Date.now() - 8 * 864e5).toISOString() });
s = (await rpc("club_settimana", { p_club: c1.id }, bru)).data;
ok("contate le vittorie della settimana (non a tavolino, non della settimana prima)", s.vittorie === 10, s.vittorie);
ok("traguardo raggiunto: nastro", s.raggiunto === true);
ok("vittorie a testa, in ordine", s.membri[0].vittorie === 7 && s.membri[1].vittorie === 3, s.membri);
ok("i membri non sono proprietari", s.proprietario === false);

// Sfide tra club
let r = await rpc("club_sfida_lancia", { p_da: c1.id, p_contro: c2.id }, bru);
ok("un membro NON lancia la sfida", r.status >= 400, r);
r = await rpc("club_sfida_lancia", { p_da: c2.id, p_contro: c1.id }, ana);
ok("NON si sfida a nome di un club altrui", r.status >= 400, r);
ok("NON si scrive la tabella delle sfide", (await post("club_sfide", { club_a: c1.id, club_b: c2.id, settimana: new Date().toISOString() }, ana)).status >= 400);
const lunedi = (await rest("rpc/settimana_inizio", { method: "POST", body: "{}" })).data;
const presto = Date.now() < Date.parse(lunedi) + 3 * 864e5;
r = await rpc("club_sfida_lancia", { p_da: c1.id, p_contro: c2.id }, ana);
if (!presto) {
  ok("da giovedì niente sfide nuove", r.status >= 400 && /mercoledì/.test(JSON.stringify(r.data)), r);
  await post("club_sfide", { club_a: c1.id, club_b: c2.id, settimana: lunedi });
} else ok("il proprietario sfida un altro club", r.status === 200, r);
const sf = (await rest("club_sfide?club_a=eq." + c1.id)).data[0];
r = await rpc("club_sfida_lancia", { p_da: c2.id, p_contro: c1.id }, cri);
ok("una sola sfida per club alla settimana", r.status >= 400, r);
ok("estraneo NON vede la sfida", (await rest("club_sfide?id=eq." + sf.id, {}, est.tok)).data.length === 0);
ok("chi è del club sfidato la vede", (await rest("club_sfide?id=eq." + sf.id, {}, dan.tok)).data.length === 1);
r = await rpc("club_sfida_rispondi", { p_sfida: sf.id, p_si: true }, ana);
ok("chi ha sfidato NON accetta per l'altro", r.status >= 400, r);
r = await rpc("club_sfida_rispondi", { p_sfida: sf.id, p_si: true }, dan);
ok("un membro del club sfidato NON accetta al posto del proprietario", r.status >= 400, r);
if (presto) {
  r = await rpc("club_sfida_rispondi", { p_sfida: sf.id, p_si: true }, cri);
  ok("il proprietario del club sfidato accetta", r.data === "accettata", r);
} else await rest("club_sfide?id=eq." + sf.id, { method: "PATCH", body: JSON.stringify({ stato: "accettata" }) });
for (let i = 0; i < 2; i++) await vinci(dan, est);
s = (await rpc("club_settimana", { p_club: c2.id }, dan)).data;
ok("punteggio della sfida: al massimo 5 a testa", s.sfida?.noi === 2 && s.sfida?.loro === 8 && s.sfida.stato === "accettata", s.sfida);
ok("dalla parte di chi ha sfidato", (await rpc("club_settimana", { p_club: c1.id }, ana)).data.sfida?.noi === 8);
r = await rpc("club_sfida_rispondi", { p_sfida: sf.id, p_si: false }, cri);
ok("non si risponde due volte", r.status >= 400, r);
ok("anon NON chiama le funzioni dei club", (await fetch((await import("./aiuto.mjs")).API + "/rest/v1/rpc/club_settimana", { method: "POST", headers: { apikey: (await import("./aiuto.mjs")).ANON, "Content-Type": "application/json" }, body: JSON.stringify({ p_club: c1.id }) })).status >= 400);
fine();
