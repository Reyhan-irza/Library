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

/**
 * The login mascot: an open book with a face, drawn as one SVG so it stays
 * crisp at any size.
 *
 * - idle: looks at the pointer, blinks, floats.
 * - email: reads along, eyes follow the caret.
 * - password hidden: smiles with its eyes shut (nothing to see).
 * - password visible: covers its eyes with its covers (it will not look).
 * - submitting: happy bounce. Error: sad face and a little shake.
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
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);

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

  // Follow the pointer while idle (fine pointers only).
  useEffect(() => {
    if (reduced || state !== "idle" || !window.matchMedia("(pointer: fine)").matches) {
      setPointer({ x: 0, y: 0 });
      return;
    }
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        setPointer({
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
  }, [state, reduced]);

  // Natural blinking.
  useEffect(() => {
    if (reduced) return;
    let t1 = 0;
    let t2 = 0;
    const schedule = () => {
      t1 = window.setTimeout(() => {
        setBlink(true);
        t2 = window.setTimeout(() => {
          setBlink(false);
          schedule();
        }, 120);
      }, 2600 + Math.random() * 2600);
    };
    schedule();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reduced]);

  const spring: Transition = reduced ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 22, mass: 0.6 };
  const soft: Transition = reduced ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] };

  // Gaze in [-1, 1].
  const gaze =
    expression === "curious"
      ? { x: Math.max(-1, Math.min(1, typingProgress)), y: 0.85 }
      : expression === "error"
        ? { x: 0, y: 0.5 }
        : pointer;
  const pupil = { x: gaze.x * 4.5, y: gaze.y * 3.5 };
  const eyesShut = expression === "content" || expression === "busy";
  const lid = blink && !eyesShut ? 0.1 : 1;
  const shielding = expression === "shield";

  // Brow shapes share one path structure so they morph smoothly.
  const brows =
    expression === "error"
      ? ["M56 52 Q66 47 76 45", "M124 45 Q134 47 144 52"]
      : expression === "curious"
        ? ["M56 46 Q66 40 76 44", "M124 44 Q134 40 144 46"]
        : ["M56 50 Q66 45 76 49", "M124 49 Q134 45 144 50"];

  return (
    <div ref={ref} className={`relative h-[132px] w-[176px] select-none ${className}`} aria-hidden="true">
      <motion.div
        className="h-full w-full"
        animate={
          reduced
            ? {}
            : expression === "error"
              ? { x: [0, -6, 6, -4, 4, 0], y: 0, rotate: 0 }
              : expression === "busy"
                ? { y: [0, -7, 0], x: 0, rotate: 0 }
                : { y: [0, -3, 0], x: 0, rotate: expression === "curious" ? 0 : [0, -1, 0, 1, 0] }
        }
        transition={
          reduced
            ? { duration: 0 }
            : expression === "error"
              ? { duration: 0.45 }
              : expression === "busy"
                ? { duration: 0.55, repeat: Infinity, ease: "easeInOut" }
                : { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
        }
      >
        <svg viewBox="0 0 200 150" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="pb-cover" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#14a374" />
              <stop offset="1" stopColor="#0a7a57" />
            </linearGradient>
            <linearGradient id="pb-page-l" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#efe9dc" />
              <stop offset="0.18" stopColor="#fffdf8" />
              <stop offset="1" stopColor="#fbf8f1" />
            </linearGradient>
            <linearGradient id="pb-page-r" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#efe9dc" />
              <stop offset="0.18" stopColor="#fffdf8" />
              <stop offset="1" stopColor="#fbf8f1" />
            </linearGradient>
            <radialGradient id="pb-shadow">
              <stop offset="0" stopColor="#063c2a" stopOpacity="0.28" />
              <stop offset="1" stopColor="#063c2a" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ground shadow */}
          <ellipse cx="100" cy="140" rx="70" ry="8" fill="url(#pb-shadow)" />

          {/* Covers */}
          <path d="M100 30 C80 22 46 20 16 28 Q11 29 11 34 L11 118 Q11 123 16 122 C46 116 80 118 100 128 Z" fill="url(#pb-cover)" />
          <path d="M100 30 C120 22 154 20 184 28 Q189 29 189 34 L189 118 Q189 123 184 122 C154 116 120 118 100 128 Z" fill="url(#pb-cover)" />

          {/* Page block edges */}
          <path d="M100 123 C80 114 48 112 20 117 L20 106 C48 100 80 102 100 112 Z" fill="#e6dfcf" />
          <path d="M100 123 C120 114 152 112 180 117 L180 106 C152 100 120 102 100 112 Z" fill="#e6dfcf" />

          {/* Pages */}
          <path d="M100 32 C80 24 50 22 22 29 L20 112 C48 106 80 108 100 118 Z" fill="url(#pb-page-l)" />
          <path d="M100 32 C120 24 150 22 178 29 L180 112 C152 106 120 108 100 118 Z" fill="url(#pb-page-r)" />
          <path d="M100 32 L100 118" stroke="#d9d1bf" strokeWidth="1.2" />

          {/* Faint text lines */}
          <g stroke="#e9e3d6" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M34 98 C52 95 72 96 88 100" />
            <path d="M112 100 C128 96 148 95 166 98" />
          </g>

          {/* Bookmark ribbon */}
          <motion.path
            d="M139 24 L139 52 L145 46 L151 52 L151 23"
            fill="#ff8f6b"
            style={{ originX: "145px", originY: "24px" }}
            animate={reduced ? {} : { rotate: expression === "error" ? 0 : [0, 3, 0, -2, 0] }}
            transition={reduced ? { duration: 0 } : { duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Cheeks */}
          <motion.g animate={{ opacity: expression === "shield" || expression === "content" || expression === "busy" ? 0.95 : 0.6 }} transition={soft}>
            <ellipse cx="50" cy="86" rx="9" ry="5" fill="#ffb4a8" />
            <ellipse cx="150" cy="86" rx="9" ry="5" fill="#ffb4a8" />
          </motion.g>

          {/* Brows */}
          <motion.g animate={{ opacity: eyesShut ? 0 : 1 }} transition={soft}>
            {brows.map((d, i) => (
              <motion.path
                key={i}
                initial={false}
                animate={{ d }}
                transition={spring}
                stroke="#2b2b2e"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
            ))}
          </motion.g>

          {/* Eyes */}
          {[66, 134].map((cx) => (
            <g key={cx}>
              <AnimatePresence initial={false}>
                {eyesShut ? (
                  <motion.path
                    key="shut"
                    d={`M${cx - 10} 70 Q${cx} 60 ${cx + 10} 70`}
                    stroke="#2b2b2e"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={soft}
                  />
                ) : (
                  <motion.g
                    key="open"
                    style={{ originX: `${cx}px`, originY: "68px" }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, scaleY: lid }}
                    exit={{ opacity: 0 }}
                    transition={blink ? { duration: 0.06 } : soft}
                  >
                    <ellipse cx={cx} cy="68" rx="12.5" ry="13.5" fill="#ffffff" stroke="#2b2b2e" strokeWidth="2.6" />
                    <motion.g animate={{ x: pupil.x, y: pupil.y }} transition={spring}>
                      <circle cx={cx} cy="68" r="6.8" fill="#1d1d1f" />
                      <circle cx={cx + 2.4} cy="65.2" r="2.2" fill="#ffffff" />
                    </motion.g>
                  </motion.g>
                )}
              </AnimatePresence>
            </g>
          ))}

          {/* Mouth */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.g
              key={expression}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              style={{ originX: "100px", originY: "92px" }}
              transition={soft}
            >
              {expression === "calm" && (
                <path d="M90 89 Q100 98 110 89" stroke="#2b2b2e" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              )}
              {expression === "curious" && <ellipse cx="100" cy="93" rx="4.5" ry="5.5" fill="#2b2b2e" />}
              {(expression === "content" || expression === "busy") && (
                <g>
                  <path d="M88 87 Q100 90 112 87 Q110 103 100 103 Q90 103 88 87 Z" fill="#2b2b2e" stroke="#2b2b2e" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M93 98 Q100 94 107 98 Q104 102 100 102 Q96 102 93 98 Z" fill="#ff8f8f" />
                </g>
              )}
              {expression === "shield" && (
                <path d="M92 94 Q96 90 100 94 Q104 98 108 94" stroke="#2b2b2e" strokeWidth="3" strokeLinecap="round" fill="none" />
              )}
              {expression === "error" && (
                <path d="M90 97 Q100 88 110 97" stroke="#2b2b2e" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              )}
            </motion.g>
          </AnimatePresence>

          {/* Sweat drop on error */}
          <AnimatePresence>
            {expression === "error" && (
              <motion.path
                key="sweat"
                d="M160 40 Q166 50 160 54 Q154 50 160 40 Z"
                fill="#8ecdf5"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={soft}
              />
            )}
          </AnimatePresence>

          {/* Hands: rest on the page edges, cover the eyes while the password is shown */}
          {[
            { rest: { x: 34, y: 116 }, up: { x: 66, y: 66 }, flip: 1 },
            { rest: { x: 166, y: 116 }, up: { x: 134, y: 66 }, flip: -1 },
          ].map(({ rest, up, flip }) => (
            <motion.g
              key={rest.x}
              initial={false}
              animate={{
                x: shielding ? up.x : rest.x,
                y: shielding ? up.y : rest.y,
                rotate: shielding ? flip * -8 : flip * 18,
                scale: shielding ? 1.22 : 1,
              }}
              transition={spring}
            >
              <ellipse cx="0" cy="0" rx="17" ry="13" fill="#0c8d64" stroke="#075f43" strokeWidth="2" />
              <ellipse cx={flip * -12} cy="-6" rx="6" ry="5" fill="#0c8d64" stroke="#075f43" strokeWidth="2" />
              <path d={`M${flip * -4} -6 L${flip * -4} 4 M${flip * 3} -7 L${flip * 3} 5`} stroke="#075f43" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
            </motion.g>
          ))}
        </svg>
      </motion.div>
    </div>
  );
}
