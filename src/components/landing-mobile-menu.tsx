import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { isNativeApp } from "@/lib/native";
import { ScrollSmoother } from "@/lib/gsap";

/*
 * Full-screen mobile menu.
 *
 * Opening: a dark sheet pours down from the top bar with a curved, liquid
 * leading edge (one SVG path morphing flat → bowed → flat), then the links
 * rise out of their masks one after another. Closing runs it backwards: the
 * links drop away and the sheet pulls back up with its middle lagging behind.
 * A swipe up anywhere on the sheet also closes it.
 */

type MenuLink = { label: string; section?: string; href?: string };

const LINKS: MenuLink[] = [
  { label: "Cara kerja", section: "how" },
  { label: "Fitur", section: "features" },
  { label: "Tentang", section: "about" },
  { label: "Katalog", href: "/catalog" },
  { label: "Cek status", href: "/request-status" },
  ...(isNativeApp ? [] : [{ label: "Aplikasi Android", href: "/download" }]),
];

const EASE = [0.76, 0, 0.24, 1] as const;
// Per-segment easing for the sheet keyframes: accelerate into the bowed
// shape, then decelerate as it flattens, so the motion reads as one pour.
const EASE_IN = [0.55, 0, 0.9, 0.45] as const;
const EASE_OUT = [0.1, 0.55, 0.3, 1] as const;
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// viewBox 0 0 100 100, stretched to the screen. All four shapes share the
// same commands so the path can interpolate between them.
const SHEET = {
  hidden: "M0 0 L100 0 L100 0 Q50 0 0 0 Z",
  pouring: "M0 0 L100 0 L100 62 Q50 104 0 62 Z",
  full: "M0 0 L100 0 L100 100 Q50 100 0 100 Z",
  lifting: "M0 0 L100 0 L100 46 Q50 78 0 46 Z",
};

/** Two strokes that morph into a cross. */
export function MobileMenuMark({ open }: { open: boolean }) {
  const reduced = useReducedMotion();
  const t = reduced ? { duration: 0 } : { duration: 0.5, ease: EASE };
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <motion.path initial={false} animate={{ d: open ? "M6 6L18 18" : "M4 9L20 9" }} transition={t} />
      <motion.path initial={false} animate={{ d: open ? "M6 18L18 6" : "M8 15L20 15" }} transition={t} />
    </svg>
  );
}

/** Which landing section is under the top bar right now. */
function useCurrentSection(open: boolean) {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    const ids = LINKS.flatMap((l) => (l.section ? [l.section] : []));
    let found: string | null = null;
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= window.innerHeight * 0.4 && r.bottom > window.innerHeight * 0.4) found = id;
    }
    setCurrent(found);
  }, [open]);
  return current;
}

interface LandingMobileMenuProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
}

export function LandingMobileMenu({ open, onClose, onNavigate, toggleRef }: LandingMobileMenuProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const current = useCurrentSection(open);

  // Freeze the page underneath, trap focus, close on Escape.
  useEffect(() => {
    if (!open) return;
    const smoother = ScrollSmoother.get();
    smoother?.paused(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(
      () => dialogRef.current?.querySelector<HTMLElement>("[data-menu-link]")?.focus({ preventScroll: true }),
      reduced ? 0 : 450,
    );

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const inside = dialogRef.current ? Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
      const focusable = [toggleRef.current, ...inside].filter((el): el is HTMLElement => Boolean(el));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      smoother?.paused(false);
      toggleRef.current?.focus({ preventScroll: true });
    };
  }, [open, onClose, reduced, toggleRef]);

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y < -70 && Math.abs(info.offset.y) > Math.abs(info.offset.x)) onClose();
  };

  const sheetTransition = reduced
    ? { duration: 0 }
    : { duration: 0.68, ease: [EASE_IN, EASE_OUT], times: [0, 0.42, 1] };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dialogRef}
          id="vireon-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="vx-menu fixed inset-0 z-40 md:hidden"
          onPanEnd={onPanEnd}
          // Keep the container mounted until the sheet has lifted away.
          exit={{ opacity: reduced ? 0 : 1, transition: { duration: reduced ? 0.15 : 0.95 } }}
        >
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="vx-menu-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0d1311" />
                <stop offset="1" stopColor="#050706" />
              </linearGradient>
            </defs>
            <motion.path
              fill="url(#vx-menu-fill)"
              initial={{ d: reduced ? SHEET.full : SHEET.hidden }}
              animate={{ d: reduced ? SHEET.full : [SHEET.hidden, SHEET.pouring, SHEET.full] }}
              exit={{
                d: reduced ? SHEET.full : [SHEET.full, SHEET.lifting, SHEET.hidden],
                transition: reduced ? { duration: 0 } : { duration: 0.62, ease: [EASE_IN, EASE_OUT], times: [0, 0.5, 1], delay: 0.2 },
              }}
              transition={sheetTransition}
            />
          </svg>

          <motion.div
            className="vx-menu-glow pointer-events-none absolute inset-0"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.6, delay: reduced ? 0 : 0.45 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          />

          <div className="relative flex h-full flex-col overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[84px]">
            <nav aria-label="Navigasi" className="flex-1">
              <ul>
                {LINKS.map((link, i) => {
                  const active = link.section !== undefined && link.section === current;
                  const enter = reduced ? 0 : 0.34 + i * 0.055;
                  const leave = reduced ? 0 : (LINKS.length - i) * 0.025;
                  const inner = (
                    <>
                      <span className="font-mono text-[11px] tabular-nums text-white/30">{String(i + 1).padStart(2, "0")}</span>
                      <span className="flex-1">{link.label}</span>
                      {active && (
                        <span className="rounded-full bg-[#3ddc97]/15 px-2.5 py-1 text-[11px] font-medium tracking-normal text-[#3ddc97]">
                          Di sini
                        </span>
                      )}
                    </>
                  );
                  return (
                    <li key={link.label} className="overflow-hidden border-b border-white/[0.08]">
                      <motion.div
                        initial={reduced ? { opacity: 0 } : { y: "110%", rotate: 4 }}
                        animate={reduced ? { opacity: 1 } : { y: "0%", rotate: 0, transition: { duration: 0.7, ease: EASE, delay: enter } }}
                        exit={reduced ? { opacity: 0 } : { y: "-110%", transition: { duration: 0.35, ease: EASE, delay: leave } }}
                        style={{ originX: 0 }}
                      >
                        {link.section ? (
                          <button
                            type="button"
                            data-menu-link
                            onClick={() => onNavigate(link.section!)}
                            className={`vx-menu-link ${active ? "text-white" : "text-white/75"}`}
                          >
                            {inner}
                          </button>
                        ) : (
                          <Link href={link.href!} data-menu-link onClick={onClose} className="vx-menu-link text-white/75">
                            {inner}
                          </Link>
                        )}
                      </motion.div>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <motion.div
              className="mt-10"
              initial={{ opacity: 0, y: reduced ? 0 : 24 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: reduced ? 0 : 0.62 } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <Link
                href="/login"
                onClick={onClose}
                data-testid="link-mobile-menu-login"
                className="vx-menu-cta flex min-h-[56px] items-center justify-between rounded-full pl-6 pr-2"
              >
                <span className="text-[17px] font-semibold">Masuk ke ruang kerja</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0b0f0d] text-[#3ddc97]">
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </Link>
              <p className="mt-5 text-center text-[12px] text-white/35">Geser ke atas untuk menutup</p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
