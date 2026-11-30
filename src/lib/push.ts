import { isNativeApp } from "@/lib/native";
import { supabase } from "@/lib/supabase";

/**
 * Staff push notifications (Firebase Cloud Messaging). Only active in an APK
 * built with google-services.json: without Firebase, register() crashes the
 * app, so CI sets VITE_PUSH_ENABLED only when that file is present.
 */
export const pushEnabled = isNativeApp && import.meta.env.VITE_PUSH_ENABLED === "true";

const TOKEN_KEY = "vireon_push_token";
let started = false;

/** Ask for permission once, register the device, and store its token for the signed-in staff member. */
export async function startStaffPush(navigate: (to: string) => void): Promise<void> {
  if (!pushEnabled || started) return;
  started = true;
  const { PushNotifications } = await import("@capacitor/push-notifications");

  await PushNotifications.createChannel({
    id: "peminjaman",
    name: "Peminjaman",
    description: "Permintaan pinjam baru dan buku yang jatuh tempo",
    importance: 4,
    visibility: 1,
  }).catch(() => undefined);

  await PushNotifications.addListener("registration", async ({ value }) => {
    localStorage.setItem(TOKEN_KEY, value);
    await supabase.rpc("register_push_token", { p_token: value, p_platform: "android" });
  });
  await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    const path = (notification.data as { path?: unknown } | undefined)?.path;
    if (typeof path === "string" && path.startsWith("/")) navigate(path);
  });

  let { receive } = await PushNotifications.checkPermissions();
  if (receive === "prompt" || receive === "prompt-with-rationale") {
    ({ receive } = await PushNotifications.requestPermissions());
  }
  if (receive === "granted") await PushNotifications.register();
}

/** Called before sign-out so this phone stops getting staff notifications. */
export async function stopStaffPush(): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return;
  localStorage.removeItem(TOKEN_KEY);
  await supabase.rpc("unregister_push_token", { p_token: token }).then(() => undefined, () => undefined);
}
