/**
 * VIREON staff login.
 *
 * Same visual language as the public landing page (soft aurora, large
 * display type, one green accent). The book mascot sits on the sign-in card
 * and reacts to what is being typed. One layout that reflows: copy beside
 * the card on desktop, above it on phones.
 * Auth logic: Supabase signInWithPassword via useLogin().
 */
import { isNativeApp } from "@/lib/native";

import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Loader2, ArrowRight, ChevronLeft, AlertCircle, Mail, KeyRound, CheckCircle2 } from "lucide-react";
import VIREON_LOGO from "@/assets/logo";
import { useLogin, useLandingStats } from "@/hooks/api";
import { PrivacyBook, type PrivacyBookState } from "@/components/login-illustration";
import { GlassAmbient, GlassSurface } from "@/components/glass-surface";
import "./landing.css";

// Coloured light behind the sign-in card, for the glass to bend.
const LOGIN_ORBS = [
  { color: "hsl(158 62% 62%)", className: "right-[6%] top-[14%] h-[360px] w-[360px]" },
  { color: "hsl(36 95% 72%)", className: "right-[24%] top-[46%] h-[300px] w-[300px]" },
  { color: "hsl(205 90% 76%)", className: "left-[8%] bottom-[2%] h-[340px] w-[340px]" },
];

// ── Animation helpers ────────────────────────────────────────────────────────

const EASE = [0.21, 1.04, 0.58, 1] as const;

function fadeUp(delay = 0, reduced = false) {
  if (reduced) {
    return {
      initial: { opacity: 1, y: 0 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0 },
    } as const;
  }
  return {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.52, delay, ease: EASE },
  } as const;
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [formState, setFormState] = useState<PrivacyBookState>("idle");
  const [emailCaretProgress, setEmailCaretProgress] = useState(-1);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const login = useLogin();
  const { data: stats } = useLandingStats();
  const reduced = useReducedMotion() ?? true;

  // Force light mode — login page is always light
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.remove("dark");
    return () => {
      if (wasDark) root.classList.add("dark");
    };
  }, []);

  function handleFieldChange() {
    if (authError) setAuthError(null);
  }

  function syncEmailCaret(input: HTMLInputElement) {
    const styles = window.getComputedStyle(input);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;

    context.font = [
      styles.fontStyle,
      styles.fontWeight,
      styles.fontSize,
      styles.fontFamily,
    ].join(" ");

    const caretIndex = input.selectionStart ?? input.value.length;
    const textBeforeCaret = input.value.slice(0, caretIndex);
    const textWidth = context.measureText(textBeforeCaret).width;
    const paddingLeft = Number.parseFloat(styles.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(styles.paddingRight) || 0;
    const contentWidth = Math.max(1, input.clientWidth - paddingLeft - paddingRight);
    const visibleCaretX = Math.max(0, Math.min(contentWidth, textWidth - input.scrollLeft));
    const normalizedProgress = (visibleCaretX / contentWidth) * 2 - 1;

    setEmailCaretProgress(Math.max(-1, Math.min(1, normalizedProgress)));
  }

  function handleBlur(e: React.FocusEvent) {
    const form = e.currentTarget.closest("form");
    if (form && form.contains(e.relatedTarget as Node)) {
      return;
    }
    setFormState("idle");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (login.isPending) return;

    // Explicit browser validation check
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!email.trim() || !password) return;

    setAuthError(null);
    login.mutate(
      { data: { email: email.trim(), password } },
      {
        onSuccess: () => navigate("/dashboard"),
        onError: (err: unknown) => {
          const raw = err instanceof Error ? err.message : "";
          const msg = /invalid login credentials/i.test(raw) || !raw
            ? "Email atau password salah."
            : /email not confirmed/i.test(raw)
              ? "Email belum dikonfirmasi. Hubungi admin."
              : /failed to fetch|network/i.test(raw)
                ? "Tidak bisa terhubung. Periksa koneksi internet."
                : raw;
          setAuthError(msg);
        },
      }
    );
  }

  const isSubmittable = email.trim().length > 0 && password.length > 0 && !login.isPending;
  const activeTypingValue = formState === "email" ? email : password;
  const typingLimit = formState === "email" ? 28 : 16;
  const passwordTypingProgress =
    activeTypingValue.length === 0
      ? -1
      : Math.min(activeTypingValue.length / typingLimit, 1) * 2 - 1;
  const typingProgress = formState === "email" ? emailCaretProgress : passwordTypingProgress;
  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const accessStatus = authError
    ? "Periksa lagi email dan password-nya."
    : login.isPending
      ? "Memverifikasi akses…"
      : formState === "password-visible"
        ? "Password sedang ditampilkan."
        : "Masuk dengan akun staf perpustakaan.";

  const inputClass =
    "peer h-12 w-full rounded-2xl border border-white/80 bg-white/55 pl-11 text-[15px] text-[#1d1d1f] shadow-[inset_0_1px_2px_rgba(15,23,42,0.07),0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md placeholder:text-[#8e8e93] transition-[background-color,border-color,box-shadow] duration-200 focus:border-[#0a8a63]/45 focus:bg-white/90 focus:outline-none focus:ring-4 focus:ring-[#0a8a63]/10 aria-[invalid=true]:border-rose-300";
  const iconClass =
    "pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#a1a1a6] transition-colors duration-150 peer-focus:text-[#0a8a63]";
  const numberFormat = new Intl.NumberFormat("id-ID");
  const statItems = stats
    ? [
        { value: stats.totalBooks, label: "Judul koleksi" },
        { value: stats.totalMembers, label: "Anggota" },
        { value: stats.totalBorrowings, label: "Peminjaman tercatat" },
      ]
    : null;

  return (
    <main className="vx vx-aurora relative isolate flex min-h-[100dvh] flex-col overflow-x-clip bg-white">
      <GlassAmbient orbs={LOGIN_ORBS} />
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className={`${isNativeApp ? "invisible" : "inline-flex"} group items-center gap-1 rounded-full py-2 pr-2 text-[14px] text-[#424245] transition-colors hover:text-[#1d1d1f]`}
          aria-label="Kembali ke halaman beranda"
          aria-hidden={isNativeApp || undefined}
          tabIndex={isNativeApp ? -1 : undefined}
        >
          <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          Beranda
        </Link>
        <div className="flex items-center gap-2">
          <img src={VIREON_LOGO} alt="" className="h-7 w-7 rounded-[8px]" loading="eager" decoding="sync" />
          <span className="text-[15px] font-semibold tracking-[0.02em] text-[#1d1d1f]">VIREON</span>
        </div>
      </header>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <div className="mx-auto grid w-full max-w-[1120px] flex-1 items-center gap-6 px-5 pb-10 pt-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-20 lg:pb-16">
        {/* Copy */}
        <motion.div {...fadeUp(0, reduced)} className="text-center lg:text-left">
          <h1 className="text-[2.25rem] font-bold leading-[1.04] tracking-[-0.04em] text-[#1d1d1f] sm:text-[3rem] lg:text-[4.25rem]">
            Masuk ke <span className="vx-gradient-text block">ruang kerja.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-[36ch] text-[16px] leading-[1.45] text-[#6e6e73] sm:text-[18px] lg:mx-0 lg:mt-5 lg:text-[21px]">
            Kelola koleksi, anggota, dan peminjaman dari satu tempat.
          </p>
          {statItems && (
            <GlassSurface spotlight={false} className="mt-12 hidden max-w-[520px] px-6 py-5 [--lg-radius:22px] lg:block">
            <dl className="grid grid-cols-3 divide-x divide-black/[0.08]">
              {statItems.map((item) => (
                <div key={item.label} className="pl-6 first:pl-0">
                  <dd className="text-[30px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                    {numberFormat.format(item.value)}
                  </dd>
                  <dt className="mt-0.5 text-[13px] text-[#6e6e73]">{item.label}</dt>
                </div>
              ))}
            </dl>
            </GlassSurface>
          )}
        </motion.div>

        {/* Card with the mascot perched on top */}
        <motion.div {...fadeUp(0.08, reduced)} className="relative mx-auto mt-2 w-full max-w-[440px] pt-[98px] lg:mt-0">
          <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2">
            <PrivacyBook
              state={formState}
              typingProgress={typingProgress}
              hasError={Boolean(authError)}
              isSubmitting={login.isPending}
            />
          </div>

          <GlassSurface tilt={2.5} className="lg-login-card px-6 pb-7 pt-[70px] [--lg-radius:30px] sm:px-9 sm:pb-9">
            <div className="text-center">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">Selamat datang kembali</h2>
              <motion.p
                key={accessStatus}
                initial={reduced ? false : { opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-1 text-[14px] ${authError ? "text-rose-600" : "text-[#6e6e73]"}`}
                aria-live="polite"
              >
                {accessStatus}
              </motion.p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4" aria-label="Formulir masuk">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-[13px] font-medium text-[#424245]">
                  Email
                </label>
                <div className="relative">
                  <input
                    id="login-email"
                    ref={emailInputRef}
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      handleFieldChange();
                      syncEmailCaret(e.currentTarget);
                    }}
                    onFocus={(e) => {
                      setFormState("email");
                      syncEmailCaret(e.currentTarget);
                    }}
                    onSelect={(e) => syncEmailCaret(e.currentTarget)}
                    onKeyUp={(e) => syncEmailCaret(e.currentTarget)}
                    onBlur={handleBlur}
                    placeholder="nama@sekolah.sch.id"
                    autoComplete="email"
                    inputMode="email"
                    required
                    aria-required="true"
                    aria-invalid={authError ? "true" : undefined}
                    className={`${inputClass} pr-11`}
                  />
                  <Mail className={iconClass} aria-hidden="true" />
                  <AnimatePresence>
                    {emailLooksValid && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={reduced ? { duration: 0 } : { duration: 0.16 }}
                        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#0a8a63]"
                        aria-hidden="true"
                      >
                        <CheckCircle2 className="h-[18px] w-[18px]" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-[13px] font-medium text-[#424245]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      handleFieldChange();
                    }}
                    onFocus={() => setFormState(showPassword ? "password-visible" : "password-hidden")}
                    onBlur={handleBlur}
                    placeholder="Password kamu"
                    autoComplete="current-password"
                    required
                    aria-required="true"
                    aria-invalid={authError ? "true" : undefined}
                    className={`${inputClass} pr-12`}
                  />
                  <KeyRound className={iconClass} aria-hidden="true" />
                  <button
                    type="button"
                    onPointerDown={(e) => e.preventDefault()} // keep focus in the field
                    onClick={() => {
                      const next = !showPassword;
                      setShowPassword(next);
                      setFormState(next ? "password-visible" : "password-hidden");
                    }}
                    onFocus={() => setFormState(showPassword ? "password-visible" : "password-hidden")}
                    onBlur={handleBlur}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#86868b] transition-colors hover:bg-black/[0.04] hover:text-[#1d1d1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a8a63]/40"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {authError && (
                  <motion.div
                    key="auth-error"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                    role="alert"
                  >
                    <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200/70 bg-rose-50/80 px-4 py-3 backdrop-blur-md">
                      <AlertCircle className="mt-[2px] h-4 w-4 flex-shrink-0 text-rose-500" aria-hidden="true" />
                      <p className="text-[13.5px] leading-snug text-rose-700">{authError}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={!isSubmittable}
                className="lg-cta mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0a8a63] text-[16px] font-medium text-white shadow-[0_8px_20px_-8px_rgba(10,138,99,0.6)] transition-[background-color,transform,opacity] duration-150 hover:bg-[#087553] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a8a63] focus-visible:ring-offset-2"
              >
                {login.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Memproses…
                  </>
                ) : (
                  <>
                    Masuk
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] leading-relaxed text-[#86868b]">
              Akun dibuat oleh admin perpustakaan.
              <br />
              Lupa password? Hubungi admin.
            </p>
          </GlassSurface>
        </motion.div>
      </div>

      <footer className="pb-6 text-center text-[12px] text-[#86868b]">
        &copy; {new Date().getFullYear()} VIREON Library · Reyhan Irza
      </footer>
    </main>
  );
}
