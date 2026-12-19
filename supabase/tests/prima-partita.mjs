// Prima partita guidata, parte del server, SOLO copia locale: la skin «Prima Scintilla» la dà premio_benvenuto() a chi ha
// l'account, una volta sola; le partite non la danno (neanche ai pionieri); chi non è entrato non la chiede.
// Uso: node supabase/tests/prima-partita.mjs
import { ok, fine, rest, utente, API, ANON } from "./aiuto.mjs";
import { premiMeritati } from "../functions/_shared/motore.js";

const rpc = async (tok) => {
  const r = await fetch(API + "/rest/v1/rpc/premio_benvenuto", { method: "POST",
    headers: { apikey: ANON, Authorization: "Bearer " + (tok || ANON), "Content-Type": "application/json" }, body: "{}" });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const p = (await rest("premi?id=eq.x-prima-scintilla")).data[0];
ok("premio «Prima Scintilla»: skin della Lama Meteora, di benvenuto", p && p.tipo === "skin" && p.base === "hells" && p.benvenuto === true && p.stato === "anteprima", p);
ok("le partite non la danno, neanche ai pionieri della beta", premiMeritati([p], [], true).length === 0 && premiMeritati([{ ...p, id: "x-altro", benvenuto: false }], [], true).length === 1);
const [u, v] = [await utente("Pp"), await utente("Pq")];
ok("chi non è entrato NON la chiede", (await rpc(null)).status !== 200);
let r = await rpc(u.tok);
ok("con l'account: è sua", r.status === 200 && r.data === true, r);
ok("scritta nei premi presi di chi la chiede", (await rest("premi_presi?profile_id=eq." + u.id + "&premio_id=eq.x-prima-scintilla")).data.length === 1);
r = await rpc(u.tok);
ok("una volta sola: la seconda richiesta non ne aggiunge", r.data === true && (await rest("premi_presi?profile_id=eq." + u.id)).data.filter((x) => x.premio_id === "x-prima-scintilla").length === 1);
ok("non la dà a un altro", (await rest("premi_presi?profile_id=eq." + v.id)).data.length === 0);
const mia = await fetch(API + "/rest/v1/premi_presi?select=premio_id", { headers: { apikey: ANON, Authorization: "Bearer " + u.tok } }).then((x) => x.json());
ok("la vede tra i suoi premi", mia.some((x) => x.premio_id === "x-prima-scintilla"), mia);
const scrivi = await fetch(API + "/rest/v1/premi_presi", { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + v.tok, "Content-Type": "application/json" }, body: JSON.stringify({ profile_id: v.id, premio_id: "x-eclissi" }) });
ok("dal browser NON si scrivono premi a mano", scrivi.status >= 400);
fine();
