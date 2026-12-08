import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export type PrivacyBookState = "idle" | "email" | "password-hidden" | "password-visible";

export interface PrivacyBookProps {
  state: PrivacyBookState;
  className?: string;
  /** Normalized caret position from -1 (start) to 1 (end). */
  typingProgress?: number;
  /** Lets the mascot react to the result of the login attempt. */
  hasError?: boolean;
  isSubmitting?: boolean;
}

type Expression = "calm" | "curious" | "content" | "shield" | "busy" | "error";

const INK = "#26262a";

/**
 * Mouths share one path structure (two quadratic curves) so they morph into
 * each other instead of swapping.
 */
const MOUTH: Record<Expression, string> = {
  calm: "M89 89 Q100 98 111 89 Q100 94 89 89 Z",
  curious: "M95 92 Q100 84 105 92 Q100 100 95 92 Z",
  content: "M87 87 Q100 91 113 87 Q111 106 100 106 Q89 106 87 87 Z",
  busy: "M87 87 Q100 91 113 87 Q111 106 100 106 Q89 106 87 87 Z",
  shield: "M91 95 Q100 89 109 95 Q100 98 91 95 Z",
  error: "M89 98 Q100 87 111 98 Q100 92 89 98 Z",
};
// Open mouths need four curves; closed ones duplicate the last point.
const mouthPath = (e: Expression) => {
  const d = MOUTH[e];
  if (d.split("Q").length === 4) return d;
  // "M a Q b c Q d e Z" -> "M a Q b c Q d e Q e e Z"
  const end = d.replace(/ Z$/, "").split(" ").slice(-2).join(" ");
  return d.replace(/ Z$/, ` Q${end} ${end} Z`);
};

/** Printed text on both pages: lines that follow the page curve, with paragraph breaks. */
const LINE_ENDS = [1, 1, 0.92, 1, 0.55, 0, 1, 1, 1, 0.8, 1, 0.4, 0, 1, 1, 0.95, 1, 1];
const TEXT_LINES = (() => {
  const left: string[] = [];
  const right: string[] = [];
  LINE_ENDS.forEach((end, i) => {
    if (!end) return;
    const y = 40 + i * 3.9;
    const indent = LINE_ENDS[i - 1] === 0 ? 5 : 0;
    // Left page: lines dip toward the gutter.
    const lx1 = 29 + indent;
    const lx2 = lx1 + (92 - lx1) * end;
    left.push(`M${lx1} ${y - 1} Q${(lx1 + lx2) / 2} ${y - 3.2} ${lx2} ${y + 2 * end}`);
    const rx1 = 108 + indent;
    const rx2 = rx1 + (171 - rx1) * end;
    right.push(`M${rx1} ${y + 2} Q${(rx1 + rx2) / 2} ${y - 3.2} ${rx2} ${y - 1 + (1 - end) * 2}`);
  });
  return { left: left.join(" "), right: right.join(" ") };
})();

/**
 * The login mascot: an open book with a face that guards your password.
 * One SVG (crisp at any size) inside a 3D-tilting wrapper.
 *
 * - idle: turns toward the pointer (or glances around on touch screens),
 *   breathes, blinks with real lids, now and then a page flips.
 * - email: leans in and reads along with the caret.
 * - password hidden: content, eyes shut (nothing to look at).
 * - password visible: covers its eyes with both hands.
 * - submitting: happy hops with squash and stretch. Error: shakes its head,
 *   sad brows, sweat drop.
 */
export function PrivacyBook({
  state,
  className = "",
  typingProgress = 0,
  hasError = false,
  isSubmitting = false,
}: PrivacyBookProps) {
  const reduced = useReducedMotion() ?? true;
  const ref = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [flip, setFlip] = useState(0);

  const expression: Expression = hasError
    ? "error"
    : isSubmitting
      ? "busy"
      : state === "email"
        ? "curious"
        : state === "password-hidden"
          ? "content"
          : state === "password-visible"
            ? "shield"
            : "calm";

  // Idle gaze: follow a fine pointer, otherwise glance around now and then.
  useEffect(() => {
    if (reduced || state !== "idle") {
      setLook({ x: 0, y: 0 });
      return;
    }
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    if (window.matchMedia("(pointer: fine)").matches) {
      let raf = 0;
      const onMove = (e: MouseEvent) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const rect = ref.current?.getBoundingClientRect();
          if (!rect) return;
          setLook({
            x: clamp((e.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 3)),
            y: clamp((e.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 3)),
          });
        });
      };
      window.addEventListener("mousemove", onMove);
      return () => {
        window.removeEventListener("mousemove", onMove);
        if (raf) cancelAnimationFrame(raf);
      };
    }
    let timer = 0;
    const glance = () => {
      const targets = [
        { x: 0, y: 0 },
        { x: -0.7, y: -0.2 },
        { x: 0.7, y: -0.1 },
        { x: 0.2, y: 0.6 },
        { x: 0, y: 0 },
      ];
      setLook(targets[Math.floor(Math.random() * targets.length)]);
      timer = window.setTimeout(glance, 1400 + Math.random() * 2200);
    };
    timer = window.setTimeout(glance, 1200);
    return () => window.clearTimeout(timer);
  }, [state, reduced]);

  // Blinking, sometimes a double blink.
  useEffect(() => {
    if (reduced) return;
    let t = 0;
    const once = (then: () => void) => {
      setBlink(true);
      t = window.setTimeout(() => {
        setBlink(false);
        then();
      }, 110);
    };
    const schedule = () => {
      t = window.setTimeout(() => {
        once(() => {
          if (Math.random() < 0.25) t = window.setTimeout(() => once(schedule), 140);
          else schedule();
        });
      }, 2200 + Math.random() * 2800);
    };
    schedule();
    return () => window.clearTimeout(t);
  }, [reduced]);

  // A page turns by itself every so often while idle.
  useEffect(() => {
    if (reduced || state !== "idle") return;
    const id = window.setInterval(() => setFlip((n) => n + 1), 7000 + Math.random() * 3000);
    return () => window.clearInterval(id);
  }, [state, reduced]);

  const spring: Transition = reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 20, mass: 0.7 };
  const bouncy: Transition = reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 14, mass: 0.6 };
  const soft: Transition = reduced ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] };

  // Where the mascot looks, [-1, 1].
  const gaze =
    expression === "curious"
      ? { x: Math.max(-1, Math.min(1, typingProgress)), y: 0.9 }
      : expression === "error"
        ? { x: 0, y: 0.6 }
        : expression === "shield" || expression === "content" || expression === "busy"
          ? { x: 0, y: 0 }
          : look;

  // Whole-body 3D turn toward the gaze.
  const turnY = gaze.x * 14;
  const turnX = expression === "curious" ? 12 : -gaze.y * 8;
  // Face features drift further than the pages (parallax = a head turning).
  const face = { x: gaze.x * 4, y: gaze.y * 2.5 };
  const pupil = { x: gaze.x * 3.6, y: gaze.y * 3 };

  const eyesShut = expression === "content" || expression === "busy";
  // Upper lid position: 0 open … 1 closed.
  const lid = blink && !eyesShut ? 1 : expression === "error" ? 0.28 : expression === "curious" ? 0.05 : 0.16;
  const shielding = expression === "shield";

  const brows =
    expression === "error"
      ? ["M54 51 Q65 46 76 43", "M124 43 Q135 46 146 51"]
      : expression === "curious"
        ? ["M54 44 Q65 37 76 41", "M124 41 Q135 37 146 44"]
        : eyesShut
          ? ["M55 47 Q65 43 75 46", "M125 46 Q135 43 145 47"]
          : ["M54 48 Q65 43 76 47", "M124 47 Q135 43 146 48"];

  const bodyAnimate = reduced
    ? {}
    : expression === "busy"
      ? { y: [0, -10, 0, 0], scaleY: [1, 1.05, 0.9, 1], scaleX: [1, 0.97, 1.06, 1] }
      : expression === "error"
        ? { y: 0, scaleY: 1, scaleX: 1, rotate: [0, -5, 5, -3, 3, 0] }
        : { y: [0, -2.5, 0], scaleY: [1, 1.018, 1], scaleX: [1, 0.995, 1], rotate: 0 };
  const bodyTransition: Transition = reduced
    ? { duration: 0 }
    : expression === "busy"
      ? { duration: 0.62, repeat: Infinity, ease: "easeInOut", times: [0, 0.4, 0.75, 1] }
      : expression === "error"
        ? { duration: 0.55, ease: "easeInOut" }
        : { duration: 3.4, repeat: Infinity, ease: "easeInOut" };

  return (
    <div ref={ref} className={`relative h-[156px] w-[208px] select-none ${className}`} aria-hidden="true">
      {/* Ground shadow reacts to height */}
      <motion.div
        className="absolute bottom-[2px] left-1/2 h-[16px] w-[162px] -translate-x-1/2 rounded-[50%]"
        style={{ background: "radial-gradient(closest-side, rgba(6,60,42,0.32), rgba(6,60,42,0))" }}
        animate={
          reduced ? {} : expression === "busy" ? { scaleX: [1, 0.78, 1.05, 1], opacity: [1, 0.6, 1, 1] } : { scaleX: [1, 0.96, 1] }
        }
        transition={bodyTransition}
      />

      <motion.div
        className="h-full w-full"
        style={{ transformPerspective: 520, originY: 1 }}
        animate={{ rotateY: turnY, rotateX: turnX }}
        transition={spring}
      >
        <motion.div className="h-full w-full" style={{ originY: 1 }} animate={bodyAnimate} transition={bodyTransition}>
          <svg viewBox="0 0 200 150" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id="pb-cover" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#19b07f" />
                <stop offset="0.55" stopColor="#0e8f66" />
                <stop offset="1" stopColor="#086b4c" />
              </linearGradient>
              <linearGradient id="pb-page-l" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0" stopColor="#d9d0bc" />
                <stop offset="0.12" stopColor="#f4efe3" />
                <stop offset="0.45" stopColor="#fffdf8" />
                <stop offset="1" stopColor="#f6f1e6" />
              </linearGradient>
              <linearGradient id="pb-page-r" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#d9d0bc" />
                <stop offset="0.12" stopColor="#f4efe3" />
                <stop offset="0.45" stopColor="#fffdf8" />
                <stop offset="1" stopColor="#f6f1e6" />
              </linearGradient>
              <linearGradient id="pb-flip" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#e9e2d2" />
                <stop offset="1" stopColor="#fffdf8" />
              </linearGradient>
              <radialGradient id="pb-sclera" cx="0.5" cy="0.62" r="0.62">
                <stop offset="0.6" stopColor="#ffffff" />
                <stop offset="1" stopColor="#e4e6ea" />
              </radialGradient>
              <radialGradient id="pb-iris" cx="0.45" cy="0.4" r="0.6">
                <stop offset="0" stopColor="#4d7a5f" />
                <stop offset="1" stopColor="#1d3a2b" />
              </radialGradient>
              <linearGradient id="pb-hand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#1cb684" />
                <stop offset="1" stopColor="#0a7a57" />
              </linearGradient>
              <linearGradient id="pb-brass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f7dc8f" />
                <stop offset="0.5" stopColor="#c99a3c" />
                <stop offset="1" stopColor="#8a6420" />
              </linearGradient>
              <linearGradient id="pb-ribbon" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#e8623f" />
                <stop offset="0.45" stopColor="#ff9a76" />
                <stop offset="1" stopColor="#e5603c" />
              </linearGradient>
              <radialGradient id="pb-light" cx="0.3" cy="0.2" r="0.7">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <filter id="pb-noise" x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" stitchTiles="stitch" />
                <feColorMatrix type="saturate" values="0" />
              </filter>
              <filter id="pb-blur" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>
              <filter id="pb-blur-sm" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.2" />
              </filter>
              <clipPath id="pb-pages">
                <path d="M100 32 C80 24 50 22 21 29 L19 108 C48 102 80 104 100 114 Z" />
                <path d="M100 32 C120 24 150 22 179 29 L181 108 C152 102 120 104 100 114 Z" />
              </clipPath>
              <clipPath id="pb-covers">
                <path d="M100 29 C80 21 46 19 15 27 Q10 28 10 33 L10 116 Q10 121 15 120 C46 114 80 116 100 126 Z" />
                <path d="M100 29 C120 21 154 19 185 27 Q190 28 190 33 L190 116 Q190 121 185 120 C154 114 120 116 100 126 Z" />
              </clipPath>
              <clipPath id="pb-eye-l">
                <ellipse cx="65" cy="68" rx="12.5" ry="13.5" />
              </clipPath>
              <clipPath id="pb-eye-r">
                <ellipse cx="135" cy="68" rx="12.5" ry="13.5" />
              </clipPath>
            </defs>

            {/* Back covers with thickness */}
            <path d="M100 31 C80 23 46 21 15 29 Q9 30 9 36 L9 119 Q9 125 15 124 C46 118 80 120 100 130 Z" fill="#075f43" />
            <path d="M100 31 C120 23 154 21 185 29 Q191 30 191 36 L191 119 Q191 125 185 124 C154 118 120 120 100 130 Z" fill="#075f43" />
            <path d="M100 29 C80 21 46 19 15 27 Q10 28 10 33 L10 116 Q10 121 15 120 C46 114 80 116 100 126 Z" fill="url(#pb-cover)" />
            <path d="M100 29 C120 21 154 19 185 27 Q190 28 190 33 L190 116 Q190 121 185 120 C154 114 120 116 100 126 Z" fill="url(#pb-cover)" />
            {/* Cloth grain on the covers */}
            <g clipPath="url(#pb-covers)" opacity="0.22" style={{ mixBlendMode: "multiply" }}>
              <rect x="0" y="0" width="200" height="150" filter="url(#pb-noise)" />
            </g>
            {/* Cover sheen and blind-stamped border */}
            <path d="M16 32 C44 25 74 26 96 32" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M13 34 L13 114 M187 34 L187 114" stroke="#7fe0b8" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="2 1.6" />
            {/* Brass corners */}
            <g fill="url(#pb-brass)" stroke="#7a571a" strokeWidth="0.6">
              <path d="M10 43 L10 33 Q10 28 15.5 27 L27 25 Q15 30 10 43 Z" />
              <path d="M190 43 L190 33 Q190 28 184.5 27 L173 25 Q185 30 190 43 Z" />
              <path d="M10 104 L10 116 Q10 121 15 120 L27 118 Q15 113 10 104 Z" />
              <path d="M190 104 L190 116 Q190 121 185 120 L173 118 Q185 113 190 104 Z" />
            </g>
            <g fill="#fff6d6" opacity="0.7">
              <circle cx="13" cy="31" r="0.9" />
              <circle cx="187" cy="31" r="0.9" />
            </g>
            {/* Headband at the spine */}
            <rect x="97" y="25.5" width="6" height="6" rx="2" fill="#f3e7c8" stroke="#b9442c" strokeWidth="0.6" />
            <path d="M98 26.5 L98 30.5 M100 26 L100 31 M102 26.5 L102 30.5" stroke="#c9472d" strokeWidth="0.9" />

            {/* Page stack (thickness) */}
            <g fill="#ece5d5" stroke="#d6ccb6" strokeWidth="0.8">
              <path d="M100 122 C80 113 48 111 19 116 L19 104 C48 99 80 101 100 111 Z" />
              <path d="M100 122 C120 113 152 111 181 116 L181 104 C152 99 120 101 100 111 Z" />
            </g>
            <g stroke="#d9cfba" strokeWidth="0.7" fill="none">
              <path d="M22 113 C50 108 80 110 98 118" />
              <path d="M22 110 C50 105 80 107 98 115" />
              <path d="M178 113 C150 108 120 110 102 118" />
              <path d="M178 110 C150 105 120 107 102 115" />
            </g>

            {/* Pages underneath (visible along the top edge) */}
            <g fill="#f1eadb" stroke="#d8cdb6" strokeWidth="0.6">
              <path d="M100 32 C80 24 50 22 21 29 L19 108 C48 102 80 104 100 114 Z" transform="translate(-1.6 -2.6)" />
              <path d="M100 32 C120 24 150 22 179 29 L181 108 C152 102 120 104 100 114 Z" transform="translate(1.6 -2.6)" />
              <path d="M100 32 C80 24 50 22 21 29 L19 108 C48 102 80 104 100 114 Z" transform="translate(-0.8 -1.3)" />
              <path d="M100 32 C120 24 150 22 179 29 L181 108 C152 102 120 104 100 114 Z" transform="translate(0.8 -1.3)" />
            </g>

            {/* Pages */}
            <path d="M100 32 C80 24 50 22 21 29 L19 108 C48 102 80 104 100 114 Z" fill="url(#pb-page-l)" />
            <path d="M100 32 C120 24 150 22 179 29 L181 108 C152 102 120 104 100 114 Z" fill="url(#pb-page-r)" />
            {/* Paper grain and light from the top left */}
            <g clipPath="url(#pb-pages)">
              <g opacity="0.09" style={{ mixBlendMode: "multiply" }}>
                <rect x="0" y="0" width="200" height="150" filter="url(#pb-noise)" />
              </g>
              <rect x="0" y="20" width="200" height="100" fill="url(#pb-light)" />
              <path d={TEXT_LINES.left} stroke="#bfb5a0" strokeOpacity="0.42" strokeWidth="1.05" strokeLinecap="round" fill="none" />
              <path d={TEXT_LINES.right} stroke="#bfb5a0" strokeOpacity="0.42" strokeWidth="1.05" strokeLinecap="round" fill="none" />
              {/* Drop cap and chapter number */}
              <rect x="29" y="35.5" width="5.5" height="6.5" rx="0.8" fill="#0e8f66" opacity="0.55" />
              <text x="157" y="113" fontSize="4.2" fill="#a99f8a" fontFamily="Georgia, serif">117</text>
              <text x="39" y="113" fontSize="4.2" fill="#a99f8a" fontFamily="Georgia, serif">116</text>
            </g>
            {/* Curled top corner */}
            <path d="M171 28.3 L179 29 L179.5 37.5 Q174.5 31.5 171 28.3 Z" fill="#e9e1cf" stroke="#d2c7af" strokeWidth="0.5" />
            <path d="M171.5 28.6 Q175 33 179.3 37" stroke="#000" strokeOpacity="0.08" strokeWidth="1.4" fill="none" filter="url(#pb-blur-sm)" />
            {/* Gutter */}
            <path d="M100 32 L100 114" stroke="#c9bea6" strokeWidth="1.3" />
            <path d="M100 34 C97 60 97 90 100 112" stroke="#000" strokeOpacity="0.05" strokeWidth="6" fill="none" />

            {/* Faint text */}
            <g stroke="#ebe5d8" strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M32 96 C50 93 70 94 87 97" />
              <path d="M113 97 C130 94 150 93 168 96" />
              <path d="M34 102 C52 99 70 100 86 103" />
              <path d="M114 103 C130 100 148 99 166 102" />
            </g>

            {/* A page that turns by itself */}
            {!reduced && (
              <motion.path
                key={flip}
                fill="url(#pb-flip)"
                stroke="#d6ccb6"
                strokeWidth="0.8"
                initial={{ d: "M100 32 C120 24 150 22 179 29 L181 108 C152 102 120 104 100 114 Z", opacity: 0 }}
                animate={
                  flip === 0
                    ? { opacity: 0 }
                    : {
                        d: [
                          "M100 32 C120 24 150 22 179 29 L181 108 C152 102 120 104 100 114 Z",
                          "M100 32 C112 18 132 12 150 14 L152 96 C136 92 116 100 100 114 Z",
                          "M100 32 C100 14 100 10 100 10 L100 100 C100 104 100 110 100 114 Z",
                          "M100 32 C88 18 68 12 50 14 L48 96 C64 92 84 100 100 114 Z",
                          "M100 32 C80 24 50 22 21 29 L19 108 C48 102 80 104 100 114 Z",
                        ],
                        opacity: [0, 1, 1, 1, 0],
                      }
                }
                transition={{ duration: 1.1, ease: "easeInOut" }}
              />
            )}

            {/* Bookmark ribbon */}
            <motion.g
              style={{ originX: "145px", originY: "22px" }}
              animate={reduced ? {} : { rotate: expression === "busy" ? [0, 8, -6, 0] : [0, 3, 0, -2, 0] }}
              transition={reduced ? { duration: 0 } : { duration: expression === "busy" ? 0.62 : 3.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <path d="M139.5 30 L139.5 57 L145 51 L150.5 57 L150.5 30 Z" fill="#000" fillOpacity="0.1" filter="url(#pb-blur-sm)" transform="translate(1.5 1)" />
              <path d="M139 22 L139 54 L145 48 L151 54 L151 21 Z" fill="url(#pb-ribbon)" />
              <path d="M142 23 L142 50" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.8" />
              <path d="M139 54 L140 55.5 M151 54 L150 55.5" stroke="#d6522f" strokeWidth="0.6" />
            </motion.g>

            {/* Face (moves a bit further than the pages) */}
            <motion.g animate={{ x: face.x, y: face.y }} transition={spring}>
              {/* Cheeks */}
              <motion.g
                animate={{ opacity: expression === "shield" || eyesShut ? 0.95 : expression === "error" ? 0.35 : 0.6 }}
                transition={soft}
              >
                <ellipse cx="49" cy="85" rx="10" ry="6" fill="#ff9c8c" opacity="0.8" filter="url(#pb-blur)" />
                <ellipse cx="151" cy="85" rx="10" ry="6" fill="#ff9c8c" opacity="0.8" filter="url(#pb-blur)" />
                <circle cx="45" cy="83" r="1" fill="#ffffff" opacity="0.6" />
                <circle cx="147" cy="83" r="1" fill="#ffffff" opacity="0.6" />
              </motion.g>

              {/* Brows */}
              {brows.map((d, i) => (
                <motion.path
                  key={i}
                  initial={false}
                  animate={{ d, opacity: eyesShut ? 0 : 1 }}
                  transition={spring}
                  stroke={INK}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  fill="none"
                />
              ))}

              {/* Eyes */}
              {[
                { cx: 65, clip: "url(#pb-eye-l)" },
                { cx: 135, clip: "url(#pb-eye-r)" },
              ].map(({ cx, clip }) => (
                <g key={cx}>
                  <AnimatePresence initial={false}>
                    {eyesShut ? (
                      <motion.path
                        key="shut"
                        d={`M${cx - 11} 70 Q${cx} 59 ${cx + 11} 70`}
                        stroke={INK}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        fill="none"
                        initial={{ opacity: 0, pathLength: 0.4 }}
                        animate={{ opacity: 1, pathLength: 1 }}
                        exit={{ opacity: 0 }}
                        transition={soft}
                      />
                    ) : (
                      <motion.g key="open" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={soft}>
                        <ellipse cx={cx} cy="69.5" rx="13" ry="13.5" fill="#000" opacity="0.08" filter="url(#pb-blur-sm)" />
                        <ellipse cx={cx} cy="68" rx="12.5" ry="13.5" fill="url(#pb-sclera)" />
                        <g clipPath={clip}>
                          <motion.g animate={{ x: pupil.x, y: pupil.y }} transition={spring}>
                            <circle cx={cx} cy="69" r="7.6" fill="url(#pb-iris)" stroke="#10251a" strokeWidth="0.8" />
                            <g stroke="#9cc9ad" strokeOpacity="0.35" strokeWidth="0.45">
                              {Array.from({ length: 12 }, (_, k) => {
                                const a = (k / 12) * Math.PI * 2;
                                return (
                                  <line
                                    key={k}
                                    x1={cx + Math.cos(a) * 4.6}
                                    y1={69 + Math.sin(a) * 4.6}
                                    x2={cx + Math.cos(a) * 7}
                                    y2={69 + Math.sin(a) * 7}
                                  />
                                );
                              })}
                            </g>
                            <circle cx={cx} cy="69" r="4.1" fill="#0b0b0d" />
                            <circle cx={cx + 2.7} cy="65.8" r="2.4" fill="#ffffff" />
                            <circle cx={cx - 2.4} cy="72.2" r="1.05" fill="#ffffff" opacity="0.75" />
                          </motion.g>
                          {/* Wet shine on the eyeball */}
                          <path d={`M${cx - 8.5} 64 Q${cx - 6.5} 58.5 ${cx - 1.5} 57.5`} stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                          {/* Upper lid */}
                          <motion.rect
                            x={cx - 14}
                            width="28"
                            height="30"
                            fill="#f6f0e3"
                            initial={false}
                            animate={{ y: 54.5 - 30 + lid * 27.5 }}
                            transition={blink ? { duration: 0.05 } : spring}
                          />
                          <motion.path
                            d={`M${cx - 14} 0 Q${cx} 4 ${cx + 14} 0`}
                            stroke={INK}
                            strokeWidth="2.4"
                            fill="none"
                            initial={false}
                            animate={{ y: 54.5 + lid * 27.5 }}
                            transition={blink ? { duration: 0.05 } : spring}
                          />
                        </g>
                        <ellipse cx={cx} cy="68" rx="12.5" ry="13.5" fill="none" stroke={INK} strokeWidth="2.6" />
                        {/* Lashes ride on the upper lid */}
                        <motion.path
                          d={
                            cx < 100
                              ? `M${cx - 10.5} 4 L${cx - 14.5} 0.5 M${cx - 8} 1.6 L${cx - 11} -2.6`
                              : `M${cx + 10.5} 4 L${cx + 14.5} 0.5 M${cx + 8} 1.6 L${cx + 11} -2.6`
                          }
                          stroke={INK}
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          initial={false}
                          animate={{ y: 54.5 + lid * 27.5 }}
                          transition={blink ? { duration: 0.05 } : spring}
                        />
                        {/* Lower lid crease */}
                        <path d={`M${cx - 8} 84.5 Q${cx} 87.5 ${cx + 8} 84.5`} stroke="#c9bb9f" strokeWidth="1.1" fill="none" strokeLinecap="round" />
                      </motion.g>
                    )}
                  </AnimatePresence>
                </g>
              ))}

              {/* Mouth */}
              <motion.path
                initial={false}
                animate={{ d: mouthPath(expression) }}
                transition={bouncy}
                fill={INK}
                stroke={INK}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <AnimatePresence>
                {eyesShut && (
                  <motion.path
                    key="tongue"
                    d="M92 100 Q100 95 108 100 Q105 104.5 100 104.5 Q95 104.5 92 100 Z"
                    fill="#ff8f8f"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    style={{ originX: "100px", originY: "100px" }}
                    transition={soft}
                  />
                )}
              </AnimatePresence>

              {/* Sweat drop */}
              <AnimatePresence>
                {expression === "error" && (
                  <motion.g
                    key="sweat"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: [0, 3, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <path d="M162 38 Q169 49 162 54 Q155 49 162 38 Z" fill="#8fd0f7" />
                    <path d="M160 46 Q160 50 162 51" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
                  </motion.g>
                )}
              </AnimatePresence>
            </motion.g>

            {/* Hands: hold the book, cover the eyes while the password is shown */}
            {[
              { rest: { x: 33, y: 115 }, up: { x: 66, y: 64 }, side: 1, delay: 0 },
              { rest: { x: 167, y: 115 }, up: { x: 134, y: 64 }, side: -1, delay: 0.06 },
            ].map(({ rest, up, side, delay }) => (
              <motion.g
                key={side}
                initial={false}
                animate={{
                  x: shielding ? up.x : rest.x,
                  y: shielding ? up.y : rest.y,
                  rotate: shielding ? side * -10 : side * 16,
                  scale: shielding ? 1.25 : 1,
                }}
                transition={reduced ? { duration: 0 } : { ...bouncy, delay }}
              >
                <motion.ellipse
                  cx="0"
                  cy="11"
                  rx="17"
                  ry="4.5"
                  fill="#3b2f1a"
                  filter="url(#pb-blur)"
                  initial={false}
                  animate={{ opacity: shielding ? 0 : 0.28 }}
                  transition={soft}
                />
                <motion.g
                  animate={reduced || shielding ? { y: 0 } : { y: [0, -1.5, 0] }}
                  transition={reduced ? { duration: 0 } : { duration: 1.7, repeat: Infinity, ease: "easeInOut", delay: side > 0 ? 0 : 0.85 }}
                >
                  <path
                    d="M-17 2 C-18 -9 -8 -14 2 -13 C12 -12 18 -6 17 3 C16 11 8 14 -1 14 C-10 14 -16 10 -17 2 Z"
                    transform={side < 0 ? "scale(-1 1)" : undefined}
                    fill="url(#pb-hand)"
                    stroke="#06573d"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M-13 2 C-14 -6 -6 -10 2 -9.5 C10 -9 14 -4 13 3 C12 9 6 11 -1 11 C-8 11 -12 8 -13 2 Z"
                    transform={side < 0 ? "scale(-1 1)" : undefined}
                    fill="none"
                    stroke="#d9fff0"
                    strokeOpacity="0.4"
                    strokeWidth="0.8"
                    strokeDasharray="1.6 1.8"
                  />
                  <ellipse cx={side * -13} cy="-5" rx="6" ry="5" fill="#16a678" stroke="#06573d" strokeWidth="1.8" />
                  <ellipse cx={side * -14} cy="-7" rx="2.4" ry="1.4" fill="#ffffff" opacity="0.3" />
                  <g stroke="#06573d" strokeWidth="1.4" strokeLinecap="round" opacity="0.55">
                    <path d={`M${side * -2} -9 C${side * -3} -4 ${side * -3} 1 ${side * -2} 5`} fill="none" />
                    <path d={`M${side * 5} -9 C${side * 4} -4 ${side * 4} 1 ${side * 5} 5`} fill="none" />
                  </g>
                  <path d={`M${side * -6} -10 Q${side * 2} -13 ${side * 10} -9`} stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                </motion.g>
              </motion.g>
            ))}
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}
