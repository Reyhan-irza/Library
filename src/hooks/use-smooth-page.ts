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

/** Fade-and-rise for every `[data-reveal]` block inside `scope`. */
export function revealOnScroll(scope: Element) {
  const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", scope);
  if (items.length === 0) return;
  gsap.set(items, { autoAlpha: 0, y: 64 });
  ScrollTrigger.batch(items, {
    start: "top 90%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        duration: 1.15,
        ease: "power3.out",
        stagger: 0.09,
        overwrite: true,
      }),
  });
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
