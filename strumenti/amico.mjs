// Amico finto del cantiere: accetta le sfide mandate a @amico e gioca da solo, così chi prova può finire una partita vera.
// Solo copia locale. Uso: node strumenti/amico.mjs   (resta acceso; Ctrl+C per fermarlo)
import { rest, post, patch, funzione, accedi, sleep, API, SERVICE, PW, DECK } from "../supabase/tests/aiuto.mjs";
const email = "amico@test.local", H = { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" };
let io = (await rest("profiles?username=eq.amico")).data[0];
if (!io) {
  const u = await (await fetch(API + "/auth/v1/admin/users", { method: "POST", headers: H, body: JSON.stringify({ email, password: PW, email_confirm: true }) })).json();
  io = (await post("profiles", { id: u.id, display_name: "Amico finto", username: "amico", deck: DECK })).data[0];
}
let tok = await accedi(email), da = Date.now();
console.log("Amico finto pronto: sfida @amico");
for (;;) {
  try {
    if (Date.now() - da > 30 * 6e4) { tok = await accedi(email); da = Date.now(); }
    for (const d of (await rest(`duels?or=(challenger_id.eq.${io.id},opponent_id.eq.${io.id})&status=in.(pending,in_corso)`)).data || []) {
      if (d.status === "pending") { if (d.opponent_id === io.id) await patch("duels?id=eq." + d.id, { status: "in_corso", deck_b: DECK }, tok); continue; }
      const n = d.battles.length, lato = d.challenger_id === io.id ? "a" : "b";
      if ((d["orders_" + lato] || []).length <= Math.floor(n / 3)) await funzione("gioca", { azione: "ordine", tipo: "duello", id: d.id, gruppo: Math.floor(n / 3), perm: [0, 1, 2].sort(() => Math.random() - 0.5) }, tok);
      if (!d["move_" + lato]) await funzione("gioca", { azione: "mossa", tipo: "duello", id: d.id, pos: 25 + Math.floor(Math.random() * 60), incl: "piatto", dir: "dritto" }, tok);
    }
  } catch (e) { console.log("riprovo:", e.message); }
  await sleep(2000);
}
