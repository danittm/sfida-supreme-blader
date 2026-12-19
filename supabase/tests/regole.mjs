// Settimane a regola speciale SOLO sulla copia locale: giro delle settimane, regola salvata nella partita,
// il browser non la cambia, la battle si gioca con la regola della partita, interruttore della regia.
// Uso: node supabase/tests/regole.mjs
import { ok, fine, rest, post, patch, funzione, utente, DECK } from "./aiuto.mjs";

const rpc = (fn, args, tok) => rest("rpc/" + fn, { method: "POST", body: JSON.stringify(args) }, tok);
const reg = async (iso) => (await rpc("regola_settimana", { t: iso })).data;
ok("4 gennaio 2027 (lancio): settimana normale", await reg("2027-01-05T12:00:00+01:00") === "normale");
ok("11 gennaio: Arena stretta", await reg("2027-01-13T12:00:00+01:00") === "arena");
ok("18 gennaio: normale", await reg("2027-01-20T12:00:00+01:00") === "normale");
ok("25 gennaio: Notte lunga", await reg("2027-01-27T12:00:00+01:00") === "notte");
ok("8 febbraio: Muro", await reg("2027-02-10T12:00:00+01:00") === "muro");
ok("22 febbraio: si ricomincia con Arena stretta", await reg("2027-02-24T12:00:00+01:00") === "arena");
ok("domenica sera è ancora la stessa settimana", await reg("2027-01-17T23:30:00+01:00") === "arena");
ok("lunedì a mezzanotte cambia", await reg("2027-01-18T00:00:30+01:00") === "normale");
const anon = await rest("rpc/regola_settimana", { method: "POST", body: "{}" }, null);
ok("tutti possono leggere la regola", typeof anon.data === "string");

const lunedi = (await rpc("settimana_inizio", {})).data;
const prima = (await rest("regole_calendario?settimana=eq." + encodeURIComponent(lunedi))).data;
const reg0 = (await rest("impostazioni?chiave=eq.regole")).data[0];
try {
  await rest("regole_calendario", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ settimana: lunedi, regola: "notte" }) });
  ok("settimana decisa a mano: Notte lunga", (await rpc("regola_settimana", {})).data === "notte");
  const [a, b] = [await utente("Rega"), await utente("Regb")];
  const d = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "in_corso", target: 4, regola: "arena" })).data[0];
  ok("la partita nuova prende la regola della settimana (non quella scritta da chi la crea)", d.regola === "notte", d.regola);
  await patch("duels?id=eq." + d.id, { regola: "muro" }, b.tok);
  ok("chi gioca NON cambia la regola della partita", (await rest("duels?id=eq." + d.id)).data[0].regola === "notte");
  ok("NON si scrive il calendario delle regole", (await post("regole_calendario", { settimana: "2030-01-07T00:00:00+01:00", regola: "arena" }, a.tok)).status >= 400);
  // cambia la settimana: la partita tiene la sua regola
  await rest("regole_calendario?settimana=eq." + encodeURIComponent(lunedi), { method: "PATCH", body: JSON.stringify({ regola: "arena" }) });
  await funzione("gioca", { azione: "ordine", tipo: "duello", id: d.id, gruppo: 0, perm: [0, 1, 2] }, a.tok);
  await funzione("gioca", { azione: "ordine", tipo: "duello", id: d.id, gruppo: 0, perm: [0, 1, 2] }, b.tok);
  await funzione("gioca", { azione: "mossa", tipo: "duello", id: d.id, pos: 85 }, a.tok);
  await funzione("gioca", { azione: "mossa", tipo: "duello", id: d.id, pos: 80 }, b.tok);
  const dd = (await rest("duels?id=eq." + d.id)).data[0], bt = dd.battles?.[0];
  ok("la battle si gioca con la regola con cui è nata la partita", bt && bt.regola === "notte" && dd.regola === "notte", bt && bt.regola);
  // regia: spente ⇒ partite nuove normali
  await rest("impostazioni?chiave=eq.regole", { method: "PATCH", body: JSON.stringify({ acceso: false }) });
  ok("spente dalla regia: settimana normale", (await rpc("regola_settimana", {})).data === "normale");
  const d2 = (await post("duels", { challenger_id: a.id, opponent_id: b.id, challenger_name: a.nome, opponent_name: b.nome, challenger_username: "a", opponent_username: "b", deck_a: DECK, deck_b: DECK, status: "in_corso", target: 4 })).data[0];
  ok("spente: la partita nuova è normale", d2.regola === "normale");
  ok("spente: quella già iniziata tiene la sua", (await rest("duels?id=eq." + d.id)).data[0].regola === "notte");
} finally {
  await rest("impostazioni?chiave=eq.regole", { method: "PATCH", body: JSON.stringify({ acceso: reg0 ? reg0.acceso : true }) });
  await rest("regole_calendario?settimana=eq." + encodeURIComponent(lunedi), { method: "DELETE" });
  if (prima && prima.length) await post("regole_calendario", prima[0]);
}
fine();
