import type { RefObject } from "react";
import { gsap, MOTION_OK, ScrollSmoother, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Inertia scrolling for the public product pages. Must run before any
 * ScrollTrigger is created, so pages call it at the top of their motion hook.
 * Expects `#smooth-wrapper > #smooth-content` (see <SmoothScroll>).
 */
export function createSmoother() {
  return ScrollSmoother.create({
    wrapper: "#smooth-wrapper",
    content: "#smooth-content",
    smooth: 1.15,
    effects: true,
    smoothTouch: 0.12,
  });
}

/**
 * Every `[data-reveal]` block rises, un-tilts and fades in *with the scroll*
 * (scrubbed, reversible) instead of playing a one-shot "fly in" on a timer.
 * Blocks in the right-hand column trail slightly, so a row settles left to
 * right as it comes up rather than all at once.
 */
export function revealOnScroll(scope: Element) {
  const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", scope);
  for (const item of items) {
    const rect = item.getBoundingClientRect();
    const rightColumn = rect.left > window.innerWidth * 0.45 && rect.width < window.innerWidth * 0.6;
    const lag = rightColumn ? 7 : 0;
    gsap.fromTo(
      item,
      { autoAlpha: 0, y: 110, scale: 0.94, rotateX: 9, transformPerspective: 1400, transformOrigin: "50% 0%" },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        ease: "power2.out",
        scrollTrigger: { trigger: item, start: `top ${100 - lag}%`, end: `top ${66 - lag}%`, scrub: 0.8 },
      },
    );
  }
}

/**
 * Smooth scrolling + reveals, plus page-specific choreography from `extra`.
 * Everything is skipped when the visitor prefers reduced motion, so content
 * stays fully visible without animation.
 */
export function useSmoothPage(
  rootRef: RefObject<HTMLElement | null>,
  extra?: (root: HTMLElement) => void | (() => void),
) {
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        createSmoother();
        const cleanup = extra?.(root);
        revealOnScroll(root);
        // Fonts and lazy images can shift layout after first paint.
        const refresh = () => ScrollTrigger.refresh();
        void document.fonts?.ready.then(refresh);
        window.addEventListener("load", refresh);
        return () => {
          window.removeEventListener("load", refresh);
          if (typeof cleanup === "function") cleanup();
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );
}
