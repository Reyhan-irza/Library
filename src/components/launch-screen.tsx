import { motion } from "framer-motion";
import VIREON_LOGO from "@/assets/logo";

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

/** Launch screen shown while the session is restored. */
export function LaunchScreen() {
  return (
    <motion.div
      className="ios-splash"
      role="status"
      aria-label="Memuat aplikasi"
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
    >
      <div className="flex flex-col items-center">
        <motion.div
          className="ios-app-icon"
          initial={{ scale: 0.82, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          <img src={VIREON_LOGO} alt="" className="h-12 w-12 object-contain" decoding="sync" />
        </motion.div>
        <motion.p
          className="mt-5 text-[17px] font-semibold tracking-[-0.02em] text-foreground"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
        >
          VIREON
        </motion.p>
        <motion.p
          className="mt-0.5 text-[13px] text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          Library
        </motion.p>
        <ActivityIndicator className="mt-10" />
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
