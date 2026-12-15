import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import VIREON_LOGO from "@/assets/logo";
import "@/styles/loader.css";

const SPOKES = 8;

/** iOS-style activity indicator. */
export function ActivityIndicator({ className = "" }: { className?: string }) {
  return (
    <span className={`ios-spinner ${className}`} aria-hidden="true">
      {Array.from({ length: SPOKES }, (_, i) => (
        <span
          key={i}
          style={{
            transform: `rotate(${i * (360 / SPOKES)}deg)`,
            animationDelay: `${-((SPOKES - i) / SPOKES) * 0.8}s`,
          }}
        />
      ))}
    </span>
  );
}

/** VIREON loader: an open book whose pages turn one after another. */
export function BookLoader({ size = "md", className = "" }: { size?: "md" | "sm"; className?: string }) {
  return (
    <div className={`vl-loader ${className}`} data-size={size} aria-hidden="true">
      <div className="vl-book">
        <div className="vl-cover" />
        <div className="vl-page vl-page-left"><div className="vl-lines" /></div>
        <div className="vl-page vl-page-right"><div className="vl-lines" /></div>
        {[0, 0.16, 0.32].map((delay, index) => (
          <div
            key={delay}
            className="vl-turn"
            data-extra={index > 0 ? "" : undefined}
            style={{ "--vl-d": delay } as CSSProperties}
          >
            <div className="vl-face"><div className="vl-lines" /></div>
            <div className="vl-face vl-face-back"><div className="vl-lines" /></div>
          </div>
        ))}
        <div className="vl-spine" />
      </div>
      <div className="vl-shadow" />
    </div>
  );
}

const WORD = "VIREON";

/**
 * Full-screen loader for app start and for pages that are still downloading.
 * `still` skips the entrance so it can take over from the launch screen
 * without a visible jump.
 */
export function LaunchScreen({ still = false, label = "Memuat aplikasi" }: { still?: boolean; label?: string }) {
  return (
    <motion.div
      className="ios-splash"
      role="status"
      aria-label={label}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
    >
      <div className="flex flex-col items-center">
        <motion.div
          initial={still ? false : { scale: 0.86, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 240, damping: 22 }}
        >
          <BookLoader />
        </motion.div>
        <p className="vl-word mt-4" aria-hidden="true">
          {WORD.split("").map((letter, index) => (
            <span key={index} style={still ? { animation: "none", opacity: 1, transform: "none" } : { animationDelay: `${0.18 + index * 0.05}s` }}>
              {letter}
            </span>
          ))}
        </p>
        <div className="vl-progress mt-5" />
      </div>
    </motion.div>
  );
}

/** Shown by app builds that were made without Supabase credentials. */
export function MissingConfigScreen() {
  return (
    <div className="ios-splash px-8 text-center" role="alert">
      <div className="flex max-w-sm flex-col items-center">
        <div className="ios-app-icon">
          <img src={VIREON_LOGO} alt="" className="h-12 w-12 object-contain" />
        </div>
        <p className="mt-6 text-[20px] font-bold tracking-[-0.02em] text-foreground">Aplikasi belum tersambung</p>
        <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
          Versi aplikasi ini dibuat tanpa alamat server perpustakaan. Unduh versi terbaru dari halaman
          unduhan, atau hubungi pengelola perpustakaan.
        </p>
      </div>
    </div>
  );
}
