import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "https://esm.sh/web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function getVapid() {
  const { data } = await admin.from("push_config").select("public_key, private_key").eq("id", 1).maybeSingle();
  if (data) return data;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const pub = b64url(rawPub);
  const priv = jwk.d as string;
  await admin.from("push_config").insert({ id: 1, public_key: pub, private_key: priv });
  return { public_key: pub, private_key: priv };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const vapid = await getVapid();
    if (body.action === "key") {
      return Response.json({ publicKey: vapid.public_key }, { headers: corsHeaders });
    }
    // Da qui in poi serve un utente con login (non basta la chiave pubblica)
    // e chi chiama deve partecipare a ciò per cui chiede la notifica.
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: authData } = await admin.auth.getUser(jwt);
    const caller = authData?.user?.id;
    if (!caller) return Response.json({ error: "login richiesto" }, { status: 401, headers: corsHeaders });
    const vietato = () => Response.json({ error: "non autorizzato" }, { status: 403, headers: corsHeaders });
        if (body.action === "notify_invite" && body.invite_id) {
      webpush.setVapidDetails("https://danittm.github.io/sfida-supreme-blader/", vapid.public_key, vapid.private_key);
      const inviteId = body.invite_id as string;
      const { data: inv } = await admin.from("tournament_invites").select("*").eq("id", inviteId).maybeSingle();
      if (inv && inv.inviter_id !== caller) return vietato();
      if (!inv || inv.status !== "pending") {
        return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
      }
      const { data: t } = await admin.from("tournaments").select("*").eq("id", inv.tournament_id).maybeSingle();
      if (!t) {
        return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
      }
      const { data: inviter } = await admin.from("profiles").select("display_name").eq("id", inv.inviter_id).maybeSingle();
      const inviterName = inviter?.display_name ?? "Un giocatore";
      const { data: already } = await admin.from("push_log_invites").select("invite_id").eq("invite_id", inviteId).eq("recipient", inv.invitee_id).maybeSingle();
      if (already) {
        return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
      }
      const { data: subs } = await admin.from("push_subscriptions").select("*").eq("profile_id", inv.invitee_id);
      if (!subs || subs.length === 0) {
        return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
      }
      const title = "Sei stato invitato a un torneo!";
      const bodyText = inviterName + ' ti invita al torneo "' + t.name + '" su Sfida Supreme Blader!';
      const payload = JSON.stringify({ title, body: bodyText, url: "https://danittm.github.io/sfida-supreme-blader/?apri=tornei", tag: "invito-" + inviteId });
      let sent = 0;
      for (const sub of subs) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
      if (sent > 0) {
        await admin.from("push_log_invites").insert({ invite_id: inviteId, recipient: inv.invitee_id });
      }

      return Response.json({ sent, recipients: sent > 0 ? [inv.invitee_id] : [] }, { headers: corsHeaders });
    }
    if (body.action === "notify_club_invite" && body.invite_id) {
      webpush.setVapidDetails("https://danittm.github.io/sfida-supreme-blader/", vapid.public_key, vapid.private_key);
      const clubInviteId = body.invite_id as string;
      const { data: clubInvite } = await admin.from("club_invites").select("*").eq("id", clubInviteId).maybeSingle();
      if (!clubInvite) return Response.json({ ok: false, error: "Invito non trovato" }, { status: 404, headers: corsHeaders });
      if (clubInvite.from_profile !== caller) return vietato();
      const { data: alreadyClub } = await admin.from("push_log_clubs").select("sent_count").eq("invite_id", clubInviteId).maybeSingle();
      if (alreadyClub && alreadyClub.sent_count > 0) return Response.json({ ok: true, sent: alreadyClub.sent_count, already_sent: true, message: "Notifica già inviata" }, { headers: corsHeaders });
      const { data: club } = await admin.from("clubs").select("name").eq("id", clubInvite.club_id).maybeSingle();
      const { data: inviterProfile } = await admin.from("profiles").select("display_name, username").eq("id", clubInvite.from_profile).maybeSingle();
      const inviterName = inviterProfile?.display_name ?? (inviterProfile?.username ? "@" + inviterProfile.username : null) ?? "Un giocatore";
      const { data: clubSubs } = await admin.from("push_subscriptions").select("*").eq("profile_id", clubInvite.to_profile);
      if (!clubSubs || clubSubs.length === 0) return Response.json({ ok: true, sent: 0, message: "Nessuna sottoscrizione push per il destinatario" }, { headers: corsHeaders });
      const clubTitle = "Sei stato invitato in un club!";
      const clubBodyText = inviterName + " ti invita nel club " + (club?.name ?? "un club");
      const clubPayload = JSON.stringify({ title: clubTitle, body: clubBodyText, url: "https://danittm.github.io/sfida-supreme-blader/?apri=club", tag: "club-invite-" + clubInviteId });
      let clubSent = 0;
      for (const sub of clubSubs) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, clubPayload);
          clubSent++;

        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", sub.id);

        }
      }
      await admin.from("push_log_clubs").upsert({ invite_id: clubInviteId, sent_count: clubSent }, { onConflict: "invite_id" });
      return Response.json({ ok: true, sent: clubSent }, { headers: corsHeaders });
    }
    if (body.action === "notify" && body.tournament_id) {
      webpush.setVapidDetails("https://danittm.github.io/sfida-supreme-blader/", vapid.public_key, vapid.private_key);
      const tid = body.tournament_id as string;
      const { data: t } = await admin.from("tournaments").select("*").eq("id", tid).single();
      if (!t) return Response.json({ sent: 0 }, { headers: corsHeaders });
      if (t.organizer !== caller) {
        const { data: iscritto } = await admin.from("tournament_players").select("id").eq("tournament_id", tid).eq("profile_id", caller).maybeSingle();
        if (!iscritto) return vietato();
      }
      if (t.status !== "svizzera" && t.status !== "finale") return Response.json({ sent: 0 }, { headers: corsHeaders });
      let q = admin.from("matches").select("*").eq("tournament_id", tid).neq("status", "finito");
      if (t.status === "svizzera") q = q.eq("phase", "svizzera").eq("round", t.current_round);
      else q = q.neq("phase", "svizzera").eq("round", t.current_round);
      const { data: matches } = await q;
      const { data: players } = await admin.from("tournament_players").select("profile_id, display_name").eq("tournament_id", tid);
      const nameOf = (id: string) => (players ?? []).find((p) => p.profile_id === id)?.display_name ?? "Avversario";
      let sent = 0;
      for (const m of matches ?? []) {
        if (!m.player_a || !m.player_b) continue;
        const battleN = (m.battles?.length ?? 0) + 1;
        const sides = [
          { me: m.player_a as string, opp: m.player_b as string, myMove: m.move_a },
          { me: m.player_b as string, opp: m.player_a as string, myMove: m.move_b },
        ];
        for (const s of sides) {
          if (s.myMove) continue;
          const { data: already } = await admin.from("push_log").select("id").eq("match_id", m.id).eq("battle_n", battleN).eq("profile_id", s.me).maybeSingle();
          if (already) continue;
          const { data: subs } = await admin.from("push_subscriptions").select("*").eq("profile_id", s.me);
          if (!subs || !subs.length) {
            await admin.from("push_log").insert({ match_id: m.id, battle_n: battleN, profile_id: s.me });
            continue;
          }
          const payload = JSON.stringify({
            title: "È il tuo turno!",
            body: `${t.name}: tocca a te contro ${nameOf(s.opp)}. Apri il gioco e fai la tua mossa.`,
            url: `https://danittm.github.io/sfida-supreme-blader/?apri=partita&t=${encodeURIComponent(tid)}&id=${encodeURIComponent(m.id)}`,
            tag: `turno-${m.id}-${battleN}`,
          });
          let delivered = false;
          for (const sub of subs) {
            try {
              await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
              delivered = true;
            } catch (e) {
              const code = (e as { statusCode?: number }).statusCode;
              if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", sub.id);
            }
          }
          if (delivered) {
                          await admin.from("push_log").insert({ match_id: m.id, battle_n: battleN, profile_id: s.me });
                                        sent++;
                                                    }
                                                              }
                                                                      }
                                                                              return Response.json({ sent }, { headers: corsHeaders });
                                                                                    }
                                                                                        if (body.action === "notify_duel" && body.duel_id) {
                                                                                              webpush.setVapidDetails("https://danittm.github.io/sfida-supreme-blader/", vapid.public_key, vapid.private_key);
                                                                                                    const did = body.duel_id as string;
                                                                                                          const { data: d } = await admin.from("duels").select("*").eq("id", did).maybeSingle();
                                                                                                                if (!d) return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
      if (d.challenger_id !== caller && d.opponent_id !== caller) return vietato();
                                                                                                                      if (d.status === "finito" || d.status === "rifiutato") return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
                                                                                                                            const battle = (d.battles?.length ?? 0);
                                                                                                                                  const targets: { recipient: string; kind: string; title: string; body: string }[] = [];
                                                                                                                                        if (d.status === "pending") {
                                                                                                                                                targets.push({ recipient: d.opponent_id, kind: "challenge", title: "Ti ha sfidato!", body: `${d.challenger_name} (@${d.challenger_username}) ti sfida a un duello 1 contro 1!` });
                                                                                                                                                      } else if (d.status === "in_corso") {
                                                                                                                                                              const hasA = !!d.move_a;
                                                                                                                                                                      const hasB = !!d.move_b;
                                                                                                                                                                              if (hasA && !hasB) {
                                                                                                                                                                                        targets.push({ recipient: d.opponent_id, kind: "turn", title: "È il tuo turno!", body: `Duello contro ${d.challenger_name}: tocca a te giocare!` });
                                                                                                                                                                                                } else if (!hasA && hasB) {
                                                                                                                                                                                                          targets.push({ recipient: d.challenger_id, kind: "turn", title: "È il tuo turno!", body: `Duello contro ${d.opponent_name}: tocca a te giocare!` });
                                                                                                                                                                                                                  } else if (!hasA && !hasB) {
                                                                                                                                                                                                                            targets.push({ recipient: d.challenger_id, kind: "turn", title: "È il tuo turno!", body: `Duello contro ${d.opponent_name}: tocca a te giocare!` });
                                                                                                                                                                                                                                      targets.push({ recipient: d.opponent_id, kind: "turn", title: "È il tuo turno!", body: `Duello contro ${d.challenger_name}: tocca a te giocare!` });
                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                    } else {
                                                                                                                                                                                                                                                            return Response.json({ sent: 0, recipients: [] }, { headers: corsHeaders });
                                                                                                                                                                                                                                                                  }
                                                                                                                                                                                                                                                                        let sent = 0;
                                                                                                                                                                                                                                                                              const recipients: string[] = [];
                                                                                                                                                                                                                                                                                    for (const tgt of targets) {
                                                                                                                                                                                                                                                                                            const { data: already } = await admin.from("push_log_duels").select("duel_id").eq("duel_id", did).eq("recipient", tgt.recipient).eq("battle", battle).eq("kind", tgt.kind).maybeSingle();
                                                                                                                                                                                                                                                                                                    if (already) continue;
                                                                                                                                                                                                                                                                                                            const { data: subs } = await admin.from("push_subscriptions").select("*").eq("profile_id", tgt.recipient);
                                                                                                                                                                                                                                                                                                                    if (!subs || !subs.length) continue;
                                                                                                                                                                                                                                                                                                                            const payload = JSON.stringify({
                                                                                                                                                                                                                                                                                                                                      title: tgt.title,
                                                                                                                                                                                                                                                                                                                                                body: tgt.body,
                                                                                                                                                                                                                                                                                                                                                          url: tgt.kind === "challenge" ? "https://danittm.github.io/sfida-supreme-blader/?apri=sfide" : `https://danittm.github.io/sfida-supreme-blader/?apri=duello&id=${encodeURIComponent(did)}`,
                                                                                                                                                                                                                                                                                                                                                                    tag: `duello-${did}-${battle}-${tgt.kind}`,
                                                                                                                                                                                                                                                                                                                                                                            });
                                                                                                                                                                                                                                                                                                                                                                                    let delivered = false;
                                                                                                                                                                                                                                                                                                                                                                                            for (const sub of subs) {
                                                                                                                                                                                                                                                                                                                                                                                                      try {
                                                                                                                                                                                                                                                                                                                                                                                                                  await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
                                                                                                                                                                                                                                                                                                                                                                                                                              delivered = true;
                                                                                                                                                                                                                                                                                                                                                                                                                                        } catch (e) {
                                                                                                                                                                                                                                                                                                                                                                                                                                                    const code = (e as { statusCode?: number }).statusCode;
                                                                                                                                                                                                                                                                                                                                                                                                                                                                if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", sub.id);
                                                                                                                                                                                                                                                                                                                                                                                                                                                                          }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          if (delivered) {
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    await admin.from("push_log_duels").insert({ duel_id: did, recipient: tgt.recipient, battle, kind: tgt.kind });
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              sent++;
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        recipients.push(tgt.recipient);
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            return Response.json({ sent, recipients, duel_id: did, status: d.status, battle }, { headers: corsHeaders });
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      return Response.json({ error: "bad request" }, { status: 400, headers: corsHeaders });
          }  catch (e) {
    console.error(e);
    return Response.json({ error: "errore interno" }, { status: 500, headers: corsHeaders });
  }
});