// Sends Firebase push notifications to library staff.
//
// Called only by the database (pg_net) with the `x-notify-secret` header:
//   { "type": "new_request", "borrowing_id": 123 }  – a student asked to borrow
//   { "type": "due_soon" }                           – daily: loans due today/tomorrow
//
// Secrets: FCM_SERVICE_ACCOUNT = the Firebase service-account JSON.
// Deploy with JWT verification off (the database sends no user JWT).
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

interface Push {
  title: string;
  body: string;
  path: string;
}

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function b64url(data: ArrayBuffer | string): string {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function accessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  )}`;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${b64url(signature)}`,
    }),
  });
  if (!res.ok) throw new Error(`Google token: HTTP ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

/** Today's date in Indonesia (WIB), as YYYY-MM-DD, offset by `days`. */
function wibDate(days = 0): string {
  return new Date(Date.now() + 7 * 3600_000 + days * 86_400_000).toISOString().slice(0, 10);
}

async function buildPush(payload: { type?: string; borrowing_id?: number }): Promise<Push | null> {
  if (payload.type === "new_request" && Number.isInteger(payload.borrowing_id)) {
    const { data } = await db
      .from("borrowings")
      .select("requester_name, requester_class, quantity, status, books(title)")
      .eq("id", payload.borrowing_id!)
      .maybeSingle();
    if (!data || data.status !== "pending") return null;
    const book = (data.books as { title?: string } | null)?.title ?? "Buku";
    const who = [data.requester_name, data.requester_class].filter(Boolean).join(", ");
    const qty = (data.quantity ?? 1) > 1 ? ` (${data.quantity} eks)` : "";
    return { title: "Permintaan pinjam baru", body: `${who} ingin meminjam “${book}”${qty}`, path: "/borrowings?tab=pending" };
  }

  if (payload.type === "due_soon") {
    const today = wibDate();
    const tomorrow = wibDate(1);
    const { data } = await db
      .from("borrowings")
      .select("due_date, requester_name, members(name), books(title)")
      .in("status", ["approved", "borrowed"])
      .is("return_date", null)
      .gte("due_date", today)
      .lte("due_date", tomorrow)
      .order("due_date");
    if (!data?.length) return null;
    const dueToday = data.filter((b) => b.due_date === today).length;
    const dueTomorrow = data.length - dueToday;
    const parts = [dueToday && `${dueToday} hari ini`, dueTomorrow && `${dueTomorrow} besok`].filter(Boolean).join(", ");
    const names = data
      .slice(0, 3)
      .map((b) => (b.members as { name?: string } | null)?.name ?? b.requester_name ?? "Anggota")
      .join(", ");
    const more = data.length > 3 ? `, +${data.length - 3} lainnya` : "";
    return { title: `${data.length} peminjaman jatuh tempo (${parts})`, body: `${names}${more}`, path: "/borrowings?tab=borrowed" };
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const secret = req.headers.get("x-notify-secret") ?? "";
  const { data: ok } = await db.rpc("push_secret_matches", { p_secret: secret });
  if (!secret || ok !== true) return new Response("Forbidden", { status: 403 });

  const raw = Deno.env.get("FCM_SERVICE_ACCOUNT");
  if (!raw) return new Response("FCM_SERVICE_ACCOUNT is not set", { status: 500 });

  const push = await buildPush(await req.json().catch(() => ({})));
  if (!push) return Response.json({ sent: 0, reason: "nothing to send" });

  const { data: rows } = await db.rpc("staff_push_tokens");
  const tokens = ((rows ?? []) as { token: string }[]).map((r) => r.token);
  if (!tokens.length) return Response.json({ sent: 0, reason: "no staff devices" });

  const sa = JSON.parse(raw) as ServiceAccount;
  const bearer = await accessToken(sa);
  let sent = 0;
  const stale: string[] = [];

  await Promise.all(
    tokens.map(async (token) => {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: push.title, body: push.body },
            data: { path: push.path },
            android: {
              priority: "high",
              notification: { channel_id: "peminjaman", icon: "ic_stat_vireon", color: "#0a8a63" },
            },
          },
        }),
      });
      if (res.ok) {
        sent++;
        return;
      }
      const text = await res.text();
      // The app was uninstalled or the token rotated: forget this device.
      if (res.status === 404 || text.includes("UNREGISTERED") || text.includes("registration token is not a valid")) {
        stale.push(token);
      } else {
        console.error("FCM", res.status, text);
      }
    }),
  );

  if (stale.length) await db.from("push_tokens").delete().in("token", stale);
  return Response.json({ sent, removed: stale.length });
});
