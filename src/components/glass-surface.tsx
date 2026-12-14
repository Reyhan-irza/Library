import { useRef, type PointerEvent } from "react";
import { motion, useReducedMotion, useSpring, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import "@/styles/glass.css";

const finePointer =
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

type GlassSurfaceProps = HTMLMotionProps<"div"> & {
  /** Maximum tilt in degrees while the pointer moves over the panel. 0 disables it. */
  tilt?: number;
  /** Soft light that follows the pointer. */
  spotlight?: boolean;
};

/**
 * Liquid glass panel. On a mouse or trackpad it tilts slightly toward the
 * pointer and a spotlight follows it. On touch screens and with reduced
 * motion it stays still.
 */
export function GlassSurface({
  tilt = 0,
  spotlight = true,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: GlassSurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const live = finePointer && !reduce;
  const spring = { stiffness: 200, damping: 20, mass: 0.6 };
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);
  const tilting = live && tilt > 0;

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(event);
    const el = ref.current;
    if (!live || !el || event.pointerType !== "mouse") return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    if (tilting) {
      rotateY.set((px - 0.5) * tilt * 2);
      rotateX.set(-(py - 0.5) * tilt * 2);
    }
  }

  function handleLeave(event: PointerEvent<HTMLDivElement>) {
    onPointerLeave?.(event);
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <motion.div
      ref={ref}
      data-spot={spotlight && live ? "" : undefined}
      className={cn("lg-surface", className)}
      style={tilting ? { ...style, rotateX, rotateY, transformPerspective: 900 } : style}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Slow coloured light behind a page, for the glass panels to blur. */
export function GlassAmbient({ orbs, fixed = false }: { orbs: { color: string; className: string }[]; fixed?: boolean }) {
  return (
    <div className={cn("lg-ambient", fixed && "lg-ambient-fixed")} aria-hidden="true">
      {orbs.map((orb, index) => (
        <span key={index} className={cn("lg-orb", orb.className)} style={{ background: orb.color }} />
      ))}
    </div>
  );
}
