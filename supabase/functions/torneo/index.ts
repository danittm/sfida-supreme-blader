// Funzione "torneo": avvio, turni, date e inviti in blocco dei tornei.
//   { azione: "sveglia" }            dal database, con il segreto x-sveglia (gira anche i bot in "gioca")
//   { azione: "avanza", id }         chiunque partecipi: controlla se c'è da andare avanti
//   { azione: "avvia", id }          organizzatore, tornei senza data
//   { azione: "invita_club", id }    proprietario del club, torneo del club
//   { azione: "date", id, fino, inizio }   organizzatore, prima del via
//   { azione: "elimina", id }        organizzatore, prima del via
import { createClient } from "npm:@supabase/supabase-js@2";
import { avvia, controllaDate, elimina, giro, giroTutti, invitaInBlocco, leggi, spostaDate } from "../_shared/tornei-server.ts";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const risposta = (dati: unknown, status = 200) => Response.json(dati, { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    if (body.azione === "sveglia") {
      const { data } = await admin.from("sveglia").select("segreto").eq("id", 1).maybeSingle();
      const dato = req.headers.get("x-sveglia") ?? "";
      if (!data?.segreto || dato !== data.segreto) return risposta({ error: "non autorizzato" }, 403);
      // Stesso giro anche per gli avversari automatici (funzione "gioca")
      const bot = fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/gioca", {
        method: "POST", body: JSON.stringify({ azione: "sveglia", subito: body.solo_bot === true }),
        headers: { "Content-Type": "application/json", "x-sveglia": dato, Authorization: "Bearer " + Deno.env.get("SUPABASE_ANON_KEY") },
      }).then((r) => r.json()).catch((e) => ({ errore: String(e) }));
      if (body.solo_bot === true) return risposta({ bot: await bot }); // sfida appena mandata a un bot
      const [tornei, avversari] = await Promise.all([giroTutti(admin), bot]);
      return risposta({ ...tornei, bot: avversari });
    }
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await admin.auth.getUser(jwt);
    const io = auth?.user?.id;
    if (!io) return risposta({ error: "login richiesto" }, 401);
    if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) return risposta({ error: "id mancante" }, 400);
    const t = await leggi(admin, body.id);
    if (!t) return risposta({ error: "torneo non trovato" }, 404);
    const organizzatore = t.organizer === io;

    if (body.azione === "avanza") {
      if (!organizzatore) {
        const { data } = await admin.from("tournament_players").select("id").eq("tournament_id", t.id).eq("profile_id", io).maybeSingle();
        if (!data) return risposta({ error: "non autorizzato" }, 403);
      }
      await giro(admin, t.id);
      return risposta({ torneo: await leggi(admin, t.id) });
    }
    if (!organizzatore) return risposta({ error: "non autorizzato" }, 403);
    if (t.status !== "iscrizione") return risposta({ error: "Il torneo è già partito." }, 409);

    if (body.azione === "avvia") {
      if (t.inizio_il) return risposta({ error: "Questo torneo parte da solo nella data scelta." }, 409);
      if (!await avvia(admin, t)) return risposta({ error: "Servono almeno 4 giocatori." }, 409);
      return risposta({ torneo: await leggi(admin, t.id) });
    }
    if (body.azione === "invita_club") {
      const { data: c } = t.club_id ? await admin.from("clubs").select("id").eq("id", t.club_id).eq("owner_id", io).maybeSingle() : { data: null };
      if (!c) return risposta({ error: "Puoi invitare in blocco solo i membri del tuo club." }, 403);
      return risposta(await invitaInBlocco(admin, t, io, t.club_id));
    }
    if (body.azione === "date") {
      const no = controllaDate(body.fino, body.inizio);
      if (no) return risposta({ error: no }, 400);
      await spostaDate(admin, t, body.fino, body.inizio);
      return risposta({ torneo: await leggi(admin, t.id) });
    }
    if (body.azione === "elimina") { await elimina(admin, t); return risposta({ ok: true }); }
    return risposta({ error: "azione non valida" }, 400);
  } catch (e) {
    console.error(e);
    return risposta({ error: "errore interno" }, 500);
  }
});
