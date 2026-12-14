// Invio delle notifiche push, comune alle funzioni "torneo" e "regia".
// Le chiavi stanno in push_config (le crea "notify-turn" la prima volta).
import webpush from "https://esm.sh/web-push@3.6.7";

export const SITO = "https://danittm.github.io/sfida-supreme-blader/";
export type Avviso = { title: string; body: string; url: string; tag: string };

// Restituisce chi ha ricevuto la notifica su almeno un dispositivo.
export async function inviaPush(admin: any, aChi: string[], avviso: Avviso | ((id: string) => Avviso)): Promise<string[]> {
  if (!aChi.length) return [];
  const { data: chiavi } = await admin.from("push_config").select("public_key, private_key").eq("id", 1).maybeSingle();
  if (!chiavi) return [];
  webpush.setVapidDetails(SITO, chiavi.public_key, chiavi.private_key);
  const { data: subs } = await admin.from("push_subscriptions").select("*").in("profile_id", aChi);
  const arrivate = new Set<string>();
  const lista = subs ?? [];
  for (let i = 0; i < lista.length; i += 20) { // a gruppi, per non fermarsi su un dispositivo lento
    await Promise.all(lista.slice(i, i + 20).map(async (s: any) => {
      try {
        const a = typeof avviso === "function" ? avviso(s.profile_id) : avviso;
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(a), { timeout: 8000 });
        arrivate.add(s.profile_id);
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
      }
    }));
  }
  return [...arrivate];
}
