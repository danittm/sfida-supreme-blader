// Negozio del cielo, SOLO copia locale: skin pagate con le stelle guadagnate; saldo = stelle − spese, la mappa non cala;
// compra solo negozio_compra; chi non è entrato, chi non ha abbastanza stelle o con il negozio spento NON compra.
// Uso: node supabase/tests/negozio.mjs
import { ok, fine, rest, post, patch, utente, API, ANON } from "./aiuto.mjs";
import { premiMeritati } from "../functions/_shared/motore.js";

const rpc = async (tok, nome, body = {}) => {
  const r = await fetch(API + "/rest/v1/rpc/" + nome, { method: "POST",
    headers: { apikey: ANON, Authorization: "Bearer " + (tok || ANON), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const compra = (u, id) => rpc(u.tok, "negozio_compra", { p_premio: id });
const errore = (r) => (r.data && r.data.message) || "";
const inizioPrima = (await rest("stagione?id=eq.1")).data[0].da;
const negozio = (acceso) => patch("impostazioni?chiave=eq.negozio", { acceso });
const [u, v] = [await utente("Neg"), await utente("Nev")];
try {
  const roba = (await rest("premi?prezzo=not.is.null&order=prezzo")).data;
  ok("3 skin in vendita, con il prezzo in stelle", roba.length === 3 && roba.every((r) => r.tipo === "skin" && r.prezzo > 0), roba.map((r) => r.id + ":" + r.prezzo));
  ok("le partite non le danno (neanche ai pionieri)", premiMeritati(roba, [], true).length === 0);
  await patch("stagione?id=eq.1", { da: new Date(Date.now() + 864e5).toISOString() });
  ok("prima della stagione il negozio è chiuso", /apre con la stagione/.test(errore(await compra(u, "x-supernova-ghiaccio"))));
  await patch("stagione?id=eq.1", { da: new Date(Date.now() - 864e5).toISOString() });
  await post("cielo", { profile_id: u.id, stelle: 30, capitolo: 0, fiamma: 0 });
  ok("saldo: 30 stelle da spendere", (await rpc(u.tok, "stelle_da_spendere")).data === 30);
  ok("chi non è entrato NON compra", (await rpc(null, "negozio_compra", { p_premio: "x-supernova-ghiaccio" })).status !== 200);
  ok("un premio della mappa non si compra", /non è in vendita/.test(errore(await compra(u, "x-eclissi"))));
  let r = await compra(u, "x-supernova-ghiaccio");
  ok("compra «Supernova Ghiaccio» per 25: restano 5", r.status === 200 && r.data.saldo === 5, r);
  ok("è nei suoi premi", (await rest("premi_presi?profile_id=eq." + u.id + "&premio_id=eq.x-supernova-ghiaccio")).data.length === 1);
  ok("la mappa non cala: cielo sempre 30", (await rest("cielo?profile_id=eq." + u.id)).data[0].stelle === 30);
  ok("non si compra due volte", /già tua/.test(errore(await compra(u, "x-supernova-ghiaccio"))));
  ok("senza abbastanza stelle NON compra (mancano 30)", /mancano 30 stelle/.test(errore(await compra(u, "x-titano-ametista"))));
  ok("chi ha 0 stelle NON compra", /mancano/.test(errore(await compra(v, "x-supernova-ghiaccio"))));
  const spese = await fetch(API + "/rest/v1/spese_stelle?select=*", { headers: { apikey: ANON, Authorization: "Bearer " + v.tok } }).then((x) => x.json());
  ok("le spese degli altri NON si vedono", Array.isArray(spese) && spese.length === 0, spese);
  const scrivi = await fetch(API + "/rest/v1/spese_stelle", { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + u.tok, "Content-Type": "application/json" }, body: JSON.stringify({ profile_id: u.id, premio_id: "x-titano-ametista", stelle: 1 }) });
  ok("dal browser NON si scrivono spese", scrivi.status >= 400);
  await patch("cielo?profile_id=eq." + u.id, { stelle: 100 });
  await negozio(false);
  ok("negozio spento in regia: NON compra", /pausa/.test(errore(await compra(u, "x-titano-ametista"))));
  await negozio(true);
  ok("riacceso: compra «Titano Ametista» per 35", (await compra(u, "x-titano-ametista")).data?.saldo === 40);
} finally {
  await patch("stagione?id=eq.1", { da: inizioPrima }); await negozio(true);
}
fine();
