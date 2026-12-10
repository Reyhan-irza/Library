import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useLocation } from "wouter";
import { ArrowUp, BookOpen, ClipboardCheck, LayoutGrid, LogIn, Route, Smartphone } from "lucide-react";
import { isNativeApp } from "@/lib/native";
import { gsap, ScrollSmoother } from "@/lib/gsap";
import { scrollToId } from "@/components/vireon-showcase";

/*
 * macOS-style dock for the landing page.
 *
 * Desktop: a glass dock at the bottom edge. Icons grow as the pointer gets
 * close (the classic Dock magnification), with a label bubble above the one
 * under the pointer and a little bounce when an item is pressed.
 *
 * Touch screens have no hover, so magnification makes no sense there. The
 * dock folds into one round button in the bottom-right corner that springs
 * the same items up into a column.
 *
 * It only shows once the hero is out of the way, and steps aside while the
 * mobile menu is open or the footer is on screen.
 */

type DockItem = {
  key: string;
  label: string;
  icon: typeof BookOpen;
  run: (go: (to: string) => void) => void;
  accent?: boolean;
};

const ITEMS: DockItem[] = [
  {
    key: "top",
    label: "Ke atas",
    icon: ArrowUp,
    run: () => {
      const smoother = ScrollSmoother.get();
      if (smoother) smoother.scrollTo(0, true);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    },
  },
  { key: "how", label: "Cara kerja", icon: Route, run: () => scrollToId("how") },
  { key: "features", label: "Fitur", icon: LayoutGrid, run: () => scrollToId("features") },
  { key: "catalog", label: "Katalog", icon: BookOpen, run: (go) => go("/catalog") },
  { key: "status", label: "Cek status", icon: ClipboardCheck, run: (go) => go("/request-status") },
  { key: "android", label: "Aplikasi Android", icon: Smartphone, run: (go) => go("/download") },
  { key: "login", label: "Masuk", icon: LogIn, run: (go) => go("/login"), accent: true },
];

const VISIBLE_ITEMS = ITEMS.filter((item) => !(isNativeApp && item.key === "android"));

/** Shown after the hero, hidden near the footer and while the menu is open. */
function useDockVisible(blocked: boolean) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // Smooth scrolling moves the content after the native scroll event, so
    // read positions on the animation ticker (every few frames is plenty).
    let n = 0;
    const update = () => {
      if (n++ % 4) return;
      const pastHero = window.scrollY > window.innerHeight * 0.75;
      const footer = document.querySelector(".vx-footer");
      const nearFooter = footer ? footer.getBoundingClientRect().top < window.innerHeight - 40 : false;
      setVisible(pastHero && !nearFooter);
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, []);
  return visible && !blocked;
}

function useFinePointer() {
  const [fine, setFine] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const onChange = () => setFine(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return fine;
}

export function LandingDock({ menuOpen }: { menuOpen: boolean }) {
  const visible = useDockVisible(menuOpen);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const [, navigate] = useLocation();

  return (
    <AnimatePresence>
      {visible &&
        (fine ? (
          <DesktopDock key="desk" go={navigate} reduced={Boolean(reduced)} />
        ) : (
          <TouchDock key="touch" go={navigate} reduced={Boolean(reduced)} />
        ))}
    </AnimatePresence>
  );
}

// ─── Desktop ─────────────────────────────────────────────────────────────────

const BASE = 44;
const PEAK = 70;
const REACH = 150;

function DesktopDock({ go, reduced }: { go: (to: string) => void; reduced: boolean }) {
  const mouseX = useMotionValue(Infinity);

  return (
    <motion.nav
      aria-label="Pintasan"
      className="fixed inset-x-0 bottom-5 z-40 flex justify-center pointer-events-none"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 90, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 90, scale: 0.92 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
    >
      <div
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="vx-dock pointer-events-auto flex h-[64px] items-end gap-2.5 px-3 pb-[10px]"
      >
        {VISIBLE_ITEMS.map((item, i) => (
          <DockIcon key={item.key} item={item} mouseX={mouseX} go={go} reduced={reduced} separatorBefore={item.accent && i > 0} />
        ))}
      </div>
    </motion.nav>
  );
}

function DockIcon({
  item,
  mouseX,
  go,
  reduced,
  separatorBefore,
}: {
  item: DockItem;
  mouseX: MotionValue<number>;
  go: (to: string) => void;
  reduced: boolean;
  separatorBefore?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const [bounce, setBounce] = useState(0);

  // Distance from the pointer to this icon's centre drives its size, the same
  // falloff the real Dock uses: big under the pointer, tapering to the edges.
  const distance = useTransform(mouseX, (x) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(x)) return REACH;
    return x - (rect.left + rect.width / 2);
  });
  const target = useTransform(distance, [-REACH, 0, REACH], [BASE, reduced ? BASE : PEAK, BASE]);
  const size = useSpring(target, { mass: 0.1, stiffness: 170, damping: 14 });
  const glyph = useTransform(size, (s) => s * 0.44);

  const Icon = item.icon;

  return (
    <>
      {separatorBefore && <span className="mx-0.5 mb-1 h-9 w-px self-end bg-black/10" aria-hidden="true" />}
      <motion.button
        ref={ref}
        type="button"
        aria-label={item.label}
        onClick={() => {
          if (!reduced) setBounce((n) => n + 1);
          // Let the bounce start before the page moves underneath it.
          window.setTimeout(() => item.run(go), reduced ? 0 : 160);
        }}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        style={{ width: size, height: size }}
        className={`vx-dock-icon relative flex shrink-0 items-center justify-center rounded-[28%] focus-visible:outline-none ${
          item.accent ? "vx-dock-icon-accent" : ""
        }`}
      >
        <AnimatePresence>
          {hovered && (
            <motion.span
              initial={{ opacity: 0, y: 6, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: 4, x: "-50%" }}
              transition={{ duration: 0.16 }}
              className="vx-dock-label pointer-events-none absolute -top-10 left-1/2 whitespace-nowrap"
            >
              {item.label}
            </motion.span>
          )}
        </AnimatePresence>
        <motion.span
          key={bounce}
          className="flex items-center justify-center"
          initial={false}
          animate={bounce ? { y: [0, -18, 0, -7, 0] } : { y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <motion.span style={{ width: glyph, height: glyph }} className="flex">
            <Icon className="h-full w-full" strokeWidth={1.9} aria-hidden="true" />
          </motion.span>
        </motion.span>
      </motion.button>
    </>
  );
}

// ─── Touch ───────────────────────────────────────────────────────────────────

function TouchDock({ go, reduced }: { go: (to: string) => void; reduced: boolean }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on any tap outside, on Escape, and as soon as the page scrolls.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const startY = window.scrollY;
    const onScroll = () => Math.abs(window.scrollY - startY) > 40 && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  const items = [...VISIBLE_ITEMS].reverse();

  return (
    <motion.div
      ref={rootRef}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-end gap-2.5"
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: 40 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
    >
      <AnimatePresence>
        {open && (
          <motion.ul id="vx-touch-dock" className="flex flex-col items-end gap-2" aria-label="Pintasan">
            {items.map((item, i) => {
              const Icon = item.icon;
              // Nearest to the button comes out first and leaves last.
              const order = items.length - 1 - i;
              return (
                <motion.li
                  key={item.key}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 + order * 6, scale: 0.5 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16 + order * 4, scale: 0.6 }}
                  transition={{
                    type: "spring",
                    stiffness: 520,
                    damping: 30,
                    delay: reduced ? 0 : open ? order * 0.035 : (items.length - order) * 0.02,
                  }}
                  className="flex items-center gap-2.5"
                >
                  <span className="vx-dock-label">{item.label}</span>
                  <button
                    type="button"
                    aria-label={item.label}
                    onClick={() => {
                      setOpen(false);
                      window.setTimeout(() => item.run(go), 120);
                    }}
                    className={`vx-dock-icon flex h-12 w-12 items-center justify-center rounded-[28%] ${
                      item.accent ? "vx-dock-icon-accent" : ""
                    }`}
                  >
                    <Icon className="h-[22px] w-[22px]" strokeWidth={1.9} aria-hidden="true" />
                  </button>
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Tutup pintasan" : "Buka pintasan"}
        aria-expanded={open}
        aria-controls="vx-touch-dock"
        whileTap={reduced ? undefined : { scale: 0.9 }}
        className="vx-dock vx-dock-toggle flex h-14 w-14 items-center justify-center rounded-full"
      >
        <ToggleGlyph open={open} reduced={reduced} />
      </motion.button>
    </motion.div>
  );
}

/** Four dots (a mini dock) that morph into a close mark. */
function ToggleGlyph({ open, reduced }: { open: boolean; reduced: boolean }) {
  const t = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 28 };
  // Same four M/L segments in both shapes, so the path interpolates: each dot
  // stretches toward the centre and the four arms become a cross.
  const DOTS = "M6 6L6 6M18 6L18 6M6 18L6 18M18 18L18 18";
  const CROSS = "M6 6L12 12M18 6L12 12M6 18L12 12M18 18L12 12";
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <motion.path
        initial={false}
        animate={{ d: open ? CROSS : DOTS, strokeWidth: open ? 2.2 : 5, rotate: open ? 90 : 0 }}
        style={{ originX: "50%", originY: "50%" }}
        transition={t}
      />
    </svg>
  );
}
