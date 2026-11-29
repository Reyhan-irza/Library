import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { feedback } from "@/lib/feedback";

export interface SwipeTab {
  to: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

function isActive(location: string, to: string) {
  return location === to || location.startsWith(to + "/");
}

/**
 * Floating liquid-glass tab bar with iOS 26-style scrubbing: press and slide
 * along the bar, the pill follows your finger, release to switch tabs.
 * A plain tap still works as a normal link.
 */
export function SwipeTabBar({
  tabs,
  pillId,
  trailing,
  label,
  testId,
  phoneOnly = true,
}: {
  tabs: SwipeTab[];
  pillId: string;
  trailing?: ReactNode;
  label: string;
  testId?: string;
  /** Hide on md+ screens where the desktop sidebar takes over. */
  phoneOnly?: boolean;
}) {
  const [location, setLocation] = useLocation();
  const barRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; active: boolean; pointerId: number } | null>(null);
  const suppressClick = useRef(false);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const activeIndex = tabs.findIndex((tab) => isActive(location, tab.to));
  const shownIndex = scrubIndex ?? activeIndex;

  const indexAt = useCallback(
    (clientX: number) => {
      const items = barRef.current?.querySelectorAll<HTMLElement>("[data-tab-index]");
      if (!items?.length) return null;
      let best: number | null = null;
      let bestDistance = Infinity;
      items.forEach((el) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(clientX - (r.left + r.width / 2));
        if (d < bestDistance) {
          bestDistance = d;
          best = Number(el.dataset.tabIndex);
        }
      });
      return best;
    },
    [],
  );

  function onPointerDown(e: React.PointerEvent) {
    drag.current = { x: e.clientX, active: false, pointerId: e.pointerId };
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.active && Math.abs(e.clientX - d.x) > 8) {
      d.active = true;
      barRef.current?.setPointerCapture(e.pointerId);
    }
    if (d.active) {
      const next = indexAt(e.clientX);
      if (next !== null && next !== scrubIndex) {
        if (scrubIndex !== null) feedback("select");
        setScrubIndex(next);
      }
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    // Swallow the click that may follow this scrub, but only that one: if no
    // click comes (pointer capture often retargets it), forget the flag.
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 120);
    const target = indexAt(e.clientX);
    setScrubIndex(null);
    if (target !== null && target !== activeIndex) {
      feedback("select");
      setLocation(tabs[target].to);
    }
  }

  function onPointerCancel() {
    drag.current = null;
    setScrubIndex(null);
  }

  return (
    <nav
      className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4", phoneOnly && "md:hidden")}
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)" }}
      aria-label={label}
      data-testid={testId}
    >
      <div
        ref={barRef}
        className="liquid-glass pointer-events-auto mx-auto flex h-[62px] max-w-md touch-none select-none items-center gap-1 rounded-full px-1.5"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={(e) => {
          // A scrub ends with a click on whatever tab is under the finger;
          // navigation already happened, so swallow it.
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {tabs.map((tab, i) => {
          const Icon = tab.icon;
          const active = i === activeIndex;
          const shown = i === shownIndex;
          return (
            <Link
              key={tab.to}
              href={tab.to}
              data-tab-index={i}
              draggable={false}
              onClick={() => !active && feedback("select")}
              className={cn(
                "relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] font-semibold transition-colors",
                shown ? "text-primary" : "text-foreground/70",
              )}
              aria-current={active ? "page" : undefined}
              data-testid={`link-tab-${tab.to.slice(1)}`}
            >
              {shown && (
                <motion.span
                  layoutId={pillId}
                  className={cn("absolute inset-0 rounded-full", scrubIndex !== null ? "bg-foreground/[0.11] scale-105" : "bg-foreground/[0.07]")}
                  transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  aria-hidden="true"
                />
              )}
              <Icon size={20} strokeWidth={shown ? 2.2 : 1.8} className="relative" aria-hidden="true" />
              <span className="relative max-w-full truncate">{tab.label}</span>
              {tab.badge ? (
                <span className="absolute right-1/2 top-1 min-w-4 translate-x-[150%] rounded-full bg-[#ff3b30] px-1 text-[9px] font-bold leading-4 text-white">
                  {tab.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
        {trailing}
      </div>
    </nav>
  );
}

/** Elements where a horizontal swipe belongs to the element, not to tab switching. */
function swipeBelongsToElement(target: EventTarget | null): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body) {
    if (el.matches("input, textarea, select, [contenteditable], [role=dialog], [role=slider], [data-no-swipe]")) return true;
    const style = getComputedStyle(el);
    if (/(auto|scroll)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1) return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Swipe left/right on the page to move to the next/previous tab. Deliberately
 * conservative: needs a quick, mostly horizontal swipe, and ignores swipes that
 * start near the screen edge (Android back gesture), on inputs, dialogs or
 * horizontally scrollable content.
 */
export function useSwipeBetweenTabs(routes: string[], enabled = true) {
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!enabled) return;
    let start: { x: number; y: number; t: number } | null = null;

    function onStart(e: TouchEvent) {
      const touch = e.touches[0];
      if (e.touches.length !== 1 || !touch) return;
      const edge = 24;
      if (touch.clientX < edge || touch.clientX > window.innerWidth - edge) return;
      if (swipeBelongsToElement(e.target)) return;
      start = { x: touch.clientX, y: touch.clientY, t: Date.now() };
    }

    function onEnd(e: TouchEvent) {
      const s = start;
      start = null;
      const touch = e.changedTouches[0];
      if (!s || !touch) return;
      const dx = touch.clientX - s.x;
      const dy = touch.clientY - s.y;
      if (Date.now() - s.t > 800 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const current = routes.findIndex((r) => isActive(location, r));
      if (current < 0) return;
      const next = current + (dx < 0 ? 1 : -1);
      if (next < 0 || next >= routes.length) return;
      feedback("select");
      setLocation(routes[next]);
    }

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [routes, location, setLocation, enabled]);
}
