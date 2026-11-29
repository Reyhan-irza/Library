import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { BookOpen, ClipboardCheck, LogIn } from "lucide-react";
import { cn } from "@/lib/utils";
import { feedback } from "@/lib/feedback";
import { isNativeApp } from "@/lib/native";

const TABS = [
  { to: "/catalog", label: "Katalog", icon: BookOpen },
  { to: "/request-status", label: "Status", icon: ClipboardCheck },
  { to: "/login", label: "Masuk", icon: LogIn },
] as const;

/**
 * In the Android app, signed-out visitors live in three screens (catalog,
 * request status, sign in) connected by a floating glass tab bar instead of
 * the marketing landing page.
 */
export function NativeGuestShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  if (!isNativeApp) return <>{children}</>;

  return (
    <div className="pb-28">
      {children}
      <nav
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)" }}
        aria-label="Navigasi aplikasi"
        data-testid="nav-guest-tabs"
      >
        <div className="liquid-glass pointer-events-auto mx-auto flex h-[62px] max-w-sm items-center gap-1 rounded-full px-1.5">
          {TABS.map(({ to, label, icon: Icon }) => {
            const active = location === to;
            return (
              <Link
                key={to}
                href={to}
                onClick={() => !active && feedback("select")}
                className={cn(
                  "relative flex h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold",
                  active ? "text-primary" : "text-foreground/70",
                )}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <motion.span
                    layoutId="guest-tab-pill"
                    className="absolute inset-0 rounded-full bg-foreground/[0.07]"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    aria-hidden="true"
                  />
                )}
                <Icon size={20} strokeWidth={active ? 2.2 : 1.8} className="relative" aria-hidden="true" />
                <span className="relative">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
