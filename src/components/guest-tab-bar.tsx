import { BookOpen, ClipboardCheck, LogIn } from "lucide-react";
import { isNativeApp } from "@/lib/native";
import { SwipeTabBar, useSwipeBetweenTabs, type SwipeTab } from "@/components/swipe-tab-bar";

const TABS: SwipeTab[] = [
  { to: "/catalog", label: "Katalog", icon: BookOpen },
  { to: "/request-status", label: "Status", icon: ClipboardCheck },
  { to: "/login", label: "Masuk", icon: LogIn },
];
const ROUTES = TABS.map((tab) => tab.to);

/**
 * In the Android app, signed-out visitors live in three screens (catalog,
 * request status, sign in) connected by a floating glass tab bar instead of
 * the marketing landing page. Swipe the bar or the page to switch.
 */
export function NativeGuestShell({ children }: { children: React.ReactNode }) {
  useSwipeBetweenTabs(ROUTES, isNativeApp);
  if (!isNativeApp) return <>{children}</>;

  return (
    <div className="pb-28">
      {children}
      <SwipeTabBar tabs={TABS} pillId="guest-tab-pill" label="Navigasi aplikasi" testId="nav-guest-tabs" phoneOnly={false} />
    </div>
  );
}
