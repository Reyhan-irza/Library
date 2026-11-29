import { Capacitor } from "@capacitor/core";

/** True when the app runs inside the Android (Capacitor) shell. */
export const isNativeApp = Capacitor.isNativePlatform();

/**
 * Native-only setup: hardware back button follows in-app history and the
 * status bar matches the light UI. Plugins are imported lazily so the web
 * bundle never pays for them.
 */
export async function initNativeShell(): Promise<void> {
  if (!isNativeApp) return;

  const [{ App }, { StatusBar, Style }] = await Promise.all([
    import("@capacitor/app"),
    import("@capacitor/status-bar"),
  ]);

  try {
    await App.addListener("backButton", ({ canGoBack }) => {
      const home = ["/", "/catalog", "/dashboard"].includes(window.location.pathname);
      if (canGoBack && !home) {
        window.history.back();
      } else {
        void App.exitApp();
      }
    });
  } catch {
    // Without the plugin the system back button keeps its default behaviour.
  }

  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: "#ffffff" });
  } catch {
    // Status bar styling is cosmetic; ignore devices that refuse it.
  }
}
