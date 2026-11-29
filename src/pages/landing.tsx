import { Link } from "wouter";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Github,
  Instagram,
  LayoutGrid,
  Library,
  Mail,
  MessageCircle,
  Search,
  Smartphone,
  Users,
} from "lucide-react";
import VIREON_LOGO from "@/assets/logo";
import { useLandingStats, usePublicCatalog } from "@/hooks/api";
import type { PublicCatalogBook } from "@/types";
import { LandingMobileMenu, MobileMenuMark } from "@/components/landing-mobile-menu";
import { isNativeApp } from "@/lib/native";
import "./landing.css";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const EASE = [0.25, 0.1, 0.25, 1] as const;
const NAV_HEIGHT = 48;

function fmt(n: number): string {
  return n.toLocaleString("id-ID");
}

function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const top = target.getBoundingClientRect().top + window.scrollY - NAV_HEIGHT;
  window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

/** Fade + rise once the block enters the viewport. Static when motion is reduced. */
function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Shared catalog sample used by every product visual on the page. */
function useShowcaseBooks(limit = 12) {
  const { data, isLoading, isError } = usePublicCatalog("", null, false);
  const books = useMemo(() => (data ?? []).slice(0, limit), [data, limit]);
  return { books, isLoading, isError };
}

// ─── Cover art ───────────────────────────────────────────────────────────────
// Real cover when the catalog has one, otherwise a typographic cover derived
// from the title so every book still looks intentional.

const COVER_PALETTES = [
  ["#0f3d33", "#e9d8a6"],
  ["#1d3557", "#f1faee"],
  ["#7f2b2b", "#f6e7cb"],
  ["#2f2a24", "#e7c582"],
  ["#264653", "#e9f5db"],
  ["#5b3a6b", "#f3e8ff"],
  ["#b5562b", "#fff4e6"],
  ["#1f2937", "#a7f3d0"],
] as const;

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function CoverArt({
  book,
  seed = 0,
  className = "",
  showText = true,
}: {
  book?: Pick<PublicCatalogBook, "title" | "author" | "coverUrl"> | null;
  seed?: number;
  className?: string;
  showText?: boolean;
}) {
  const [bg, fg] = COVER_PALETTES[(book ? hash(book.title) : seed) % COVER_PALETTES.length];

  if (book?.coverUrl) {
    return (
      <div className={`vx-cover ${className}`} style={{ background: bg }}>
        <img src={book.coverUrl} alt="" loading="lazy" decoding="async" />
      </div>
    );
  }

  return (
    <div
      className={`vx-cover flex flex-col justify-between p-[0.75em] ${className}`}
      style={{ background: bg, color: fg }}
      aria-hidden="true"
    >
      <div className="h-[2px] w-1/3 rounded-full opacity-70" style={{ background: fg }} />
      {showText && book ? (
        <>
          <p className="line-clamp-4 font-[Newsreader,Georgia,serif] text-[clamp(8px,1.1em,15px)] font-semibold leading-[1.1]">
            {book.title}
          </p>
          <p className="truncate text-[0.6em] uppercase tracking-[0.12em] opacity-75">{book.author}</p>
        </>
      ) : (
        <div className="space-y-[6%]">
          <div className="h-[5%] min-h-[3px] w-4/5 rounded-full opacity-80" style={{ background: fg }} />
          <div className="h-[5%] min-h-[3px] w-3/5 rounded-full opacity-50" style={{ background: fg }} />
        </div>
      )}
    </div>
  );
}

// ─── Global nav ──────────────────────────────────────────────────────────────

// Inside the Android app the download chapter is pointless, so it is omitted.
const NAV_LINKS = [
  { label: "Cara kerja", id: "how" },
  { label: "Fitur", id: "features" },
  { label: "Tentang", id: "about" },
  ...(isNativeApp ? [] : [{ label: "Android", id: "android" }]),
] as const;

function GlobalNav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [overDark, setOverDark] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
      // Match the bar to the chapter underneath it, like a product page.
      const below = document.elementFromPoint(window.innerWidth / 2, NAV_HEIGHT + 2);
      setOverDark(Boolean(below?.closest(".vx-dark")));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const close = (e: MediaQueryListEvent | MediaQueryList) => e.matches && setMenuOpen(false);
    close(desktop);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  const navigate = useCallback((id: string) => {
    setMenuOpen(false);
    window.setTimeout(() => scrollToId(id), 80);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <header
        className="vx-nav fixed inset-x-0 top-0 z-50"
        data-scrolled={scrolled}
        data-menu={menuOpen}
        data-theme={overDark && !menuOpen ? "dark" : "light"}
      >
        <div className="mx-auto flex h-12 max-w-[1024px] items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2" aria-label="VIREON Library — beranda">
            <img src={VIREON_LOGO} alt="" className="h-6 w-6 object-contain" loading="eager" decoding="sync" />
            <span className="vx-nav-brand text-[14px] font-semibold tracking-[0.02em]">
              VIREON
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Navigasi utama">
            {NAV_LINKS.map(({ label, id }) => (
              <button key={id} type="button" onClick={() => navigate(id)} className="vx-nav-link">
                {label}
              </button>
            ))}
            <Link href="/catalog" className="vx-nav-link">Katalog</Link>
            <Link href="/request-status" className="vx-nav-link">Cek status</Link>
          </nav>

          <div className="hidden items-center md:flex">
            <Link
              href="/login"
              className="vx-nav-cta rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors"
            >
              Masuk
            </Link>
          </div>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="vx-nav-toggle flex h-10 w-10 items-center justify-center rounded-full md:hidden"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuOpen}
            aria-controls="vireon-mobile-menu"
            data-testid="button-mobile-menu-toggle"
          >
            <MobileMenuMark open={menuOpen} />
          </button>
        </div>
      </header>

      <LandingMobileMenu open={menuOpen} onClose={closeMenu} onNavigate={navigate} toggleRef={toggleRef} />
    </>
  );
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function LaptopCatalog({ books, isLoading }: { books: PublicCatalogBook[]; isLoading: boolean }) {
  const { data: stats } = useLandingStats();
  const cells = books.length > 0 ? books.slice(0, 8) : Array.from({ length: 8 }, () => null);

  return (
    <div className="flex h-full bg-[#fbfbfd] text-left text-[#1d1d1f]">
      {/* Sidebar */}
      <aside className="hidden w-[22%] shrink-0 flex-col gap-1 border-r border-black/[0.06] bg-[#f5f5f7] p-[1.6%] sm:flex">
        <div className="mb-[8%] flex items-center gap-1.5">
          <img src={VIREON_LOGO} alt="" className="h-[1.1em] w-[1.1em]" />
          <span className="text-[0.75em] font-semibold">VIREON</span>
        </div>
        {[
          { icon: LayoutGrid, label: "Ringkasan" },
          { icon: BookOpen, label: "Koleksi", active: true },
          { icon: ArrowLeftRight, label: "Sirkulasi" },
          { icon: Users, label: "Anggota" },
          { icon: Library, label: "Rak" },
          { icon: BarChart3, label: "Laporan" },
        ].map(({ icon: Icon, label, active }) => (
          <div
            key={label}
            className={`flex items-center gap-[0.5em] rounded-md px-[0.5em] py-[0.35em] text-[0.62em] ${
              active ? "bg-white font-semibold text-[#0a8a63] shadow-sm" : "text-[#6e6e73]"
            }`}
          >
            <Icon className="h-[1.1em] w-[1.1em]" strokeWidth={1.8} />
            {label}
          </div>
        ))}
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col p-[2.2%]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[0.55em] font-medium uppercase tracking-[0.12em] text-[#6e6e73]">Koleksi</p>
            <p className="text-[1.05em] font-bold tracking-[-0.03em]">Semua buku</p>
          </div>
          <div className="flex w-[42%] items-center gap-1.5 rounded-full bg-black/[0.05] px-[0.8em] py-[0.4em] text-[0.58em] text-[#6e6e73]">
            <Search className="h-[1.1em] w-[1.1em]" />
            Cari judul, pengarang, ISBN
          </div>
        </div>

        <div className="mt-[2.5%] flex gap-[1.5%] text-[0.55em]">
          {[
            ["Judul", stats ? fmt(stats.totalBooks) : "—"],
            ["Tersedia", stats ? fmt(stats.availableBooks) : "—"],
            ["Anggota", stats ? fmt(stats.totalMembers) : "—"],
          ].map(([label, value]) => (
            <div key={label} className="flex-1 rounded-lg bg-white px-[0.9em] py-[0.6em] shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
              <p className="text-[#6e6e73]">{label}</p>
              <p className="mt-0.5 text-[1.7em] font-bold tabular-nums tracking-[-0.04em]">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-[3%] grid flex-1 grid-cols-4 gap-[2.2%]">
          {cells.map((book, i) => (
            <div key={book?.id ?? i} className="min-w-0">
              <CoverArt
                book={book}
                seed={i}
                className={`aspect-[2/3] w-full text-[0.62em] ${isLoading ? "animate-pulse" : ""}`}
                showText={Boolean(book)}
              />
              {book && (
                <div className="mt-[0.35em] min-w-0 text-[0.5em] leading-tight">
                  <p className="truncate font-semibold">{book.title}</p>
                  <p className={book.availableCopies > 0 ? "text-[#0a8a63]" : "text-[#6e6e73]"}>
                    {book.availableCopies > 0 ? `${fmt(book.availableCopies)} tersedia` : "Sedang dipinjam"}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Hero() {
  const reduced = useReducedMotion();
  const deviceRef = useRef<HTMLDivElement>(null);
  const { books, isLoading } = useShowcaseBooks(8);
  const { scrollYProgress } = useScroll({ target: deviceRef, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [14, 0]);

  const intro = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 1, delay, ease: EASE },
        };

  return (
    <section className="relative overflow-hidden bg-white pt-12">
      <div className="mx-auto max-w-[1024px] px-4 pt-16 text-center sm:px-6 sm:pt-24">
        <motion.p {...intro(0)} className="vx-eyebrow">VIREON Library</motion.p>
        <motion.h1 {...intro(0.08)} className="vx-display mx-auto mt-3 max-w-[14ch]">
          Perpustakaan, <span className="vx-gradient-text">versi terbaiknya.</span>
        </motion.h1>
        <motion.p {...intro(0.18)} className="vx-lead mx-auto mt-6 max-w-[34ch]">
          Temukan buku, ajukan pinjaman, dan pantau statusnya dari mana saja. Tanpa kartu kertas. Tanpa antre.
        </motion.p>
        <motion.div {...intro(0.28)} className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <Link href="/catalog" className="vx-btn vx-btn-primary" data-testid="link-hero-catalog">
            Jelajahi koleksi
          </Link>
          <Link href="/login" className="vx-link" data-testid="link-hero-login">
            Masuk ke ruang kerja <ChevronRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </div>

      <div className="relative mx-auto mt-16 max-w-[1100px] px-4 pb-24 sm:mt-20 sm:px-8 sm:pb-32 [perspective:1600px]">
        <div className="vx-glow pointer-events-none absolute inset-x-[10%] top-[8%] h-[70%]" aria-hidden="true" />
        <motion.div
          ref={deviceRef}
          style={reduced ? undefined : { scale, rotateX, transformOrigin: "50% 100%" }}
          className="relative"
          role="img"
          aria-label="Tampilan katalog VIREON di laptop"
        >
          <div className="vx-laptop-screen">
            <div className="aspect-[16/10] overflow-hidden rounded-[8px] text-[clamp(7px,1.45vw,16px)]">
              <LaptopCatalog books={books} isLoading={isLoading} />
            </div>
          </div>
          <div className="vx-laptop-base" />
        </motion.div>
      </div>
    </section>
  );
}

// ─── Statement (scroll-linked word reveal) ───────────────────────────────────

const STATEMENT =
  "VIREON tahu di rak mana setiap judul berada, siapa yang sedang membacanya, dan kapan ia kembali. Jadi pustakawan bisa fokus pada hal yang paling penting: pembaca.";

function StatementWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = index / total;
  const opacity = useTransform(progress, [start, start + 1 / total], [0.16, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {word}{" "}
    </motion.span>
  );
}

function Statement() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = STATEMENT.split(" ");

  return (
    <section id="about" className="vx-dark scroll-mt-12 py-28 sm:py-40">
      <div className="mx-auto max-w-[980px] px-6">
        <p className="vx-eyebrow mb-6">Bukan sekadar daftar buku</p>
        <p ref={ref} className="vx-headline text-[clamp(2rem,4.6vw,3.5rem)] leading-[1.12]">
          {reduced
            ? STATEMENT
            : words.map((word, i) => (
                <StatementWord key={i} word={word} index={i} total={words.length} progress={scrollYProgress} />
              ))}
        </p>
      </div>
    </section>
  );
}

// ─── Numbers ─────────────────────────────────────────────────────────────────

function Numbers() {
  const { data: stats, isLoading, isError, refetch, isFetching } = useLandingStats();

  const items = [
    { value: stats?.totalBooks, label: "judul dalam koleksi" },
    { value: stats?.availableBooks, label: "judul siap dipinjam sekarang" },
    { value: stats?.totalMembers, label: "pembaca terdaftar" },
    { value: stats?.totalBorrowings, label: "peminjaman tercatat" },
  ];

  return (
    <section className="vx-dark border-t border-white/10 pb-28 pt-20 sm:pb-36" aria-label="Statistik perpustakaan">
      <div className="mx-auto max-w-[980px] px-6">
        <Reveal>
          <h2 className="vx-title max-w-[18ch]">Angka yang nyata, bukan hiasan.</h2>
          <p className="vx-body mt-3 max-w-[46ch]">
            Langsung dari database perpustakaan dan diperbarui otomatis setiap 30 detik.
          </p>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2">
          {items.map(({ value, label }, i) => (
            <Reveal key={label} delay={i * 0.06} className="border-t border-white/15 pt-6">
              <p
                className="vx-gradient-text text-[clamp(3.5rem,9vw,6rem)] font-bold leading-none tracking-[-0.05em] tabular-nums"
                data-testid={`text-landing-stat-value-${i}`}
              >
                {value !== undefined ? fmt(value) : isLoading ? "…" : "—"}
              </p>
              <p className="mt-3 text-[1.1875rem] font-medium text-[#f5f5f7]">{label}</p>
            </Reveal>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 text-[0.875rem] text-[#a1a1a6]" role="status" aria-live="polite">
          <span className={`h-2 w-2 rounded-full ${isError ? "bg-amber-400" : stats ? "bg-[#3ddc97]" : "bg-white/30"}`} aria-hidden="true" />
          {isLoading
            ? "Mengambil data perpustakaan…"
            : isError
              ? stats
                ? "Menampilkan data terakhir — pembaruan belum berhasil."
                : "Data perpustakaan belum dapat dimuat."
              : "Tersambung ke data langsung"}
          {isError && (
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="vx-link text-[0.875rem] disabled:opacity-50"
            >
              {isFetching ? "Memuat…" : "Coba lagi"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Journey (sticky phone) ──────────────────────────────────────────────────

const STEPS = [
  {
    kicker: "Temukan",
    title: "Cari di seluruh koleksi dalam hitungan detik.",
    body: "Telusuri berdasarkan judul, pengarang, ISBN, atau kategori. Stok yang tersedia tampil sebelum Anda berjalan ke rak.",
  },
  {
    kicker: "Ajukan",
    title: "Pinjam tanpa harus antre di meja sirkulasi.",
    body: "Isi nama, kelas, dan NIS, lalu kirim. Permintaan langsung masuk ke daftar persetujuan pustakawan.",
  },
  {
    kicker: "Pantau",
    title: "Satu kode untuk mengikuti setiap langkah.",
    body: "Dari menunggu persetujuan sampai buku kembali ke rak — cek statusnya kapan saja dengan kode permintaan.",
  },
] as const;

function PhoneSearch({ books }: { books: PublicCatalogBook[] }) {
  const rows = books.length > 0 ? books.slice(0, 5) : Array.from({ length: 5 }, () => null);
  return (
    <div className="flex h-full flex-col px-[7%] pt-[18%] text-[#1d1d1f]">
      <p className="text-[1.5em] font-bold tracking-[-0.03em]">Katalog</p>
      <div className="mt-[5%] flex items-center gap-[0.4em] rounded-[0.8em] bg-black/[0.06] px-[0.8em] py-[0.55em] text-[0.8em] text-[#6e6e73]">
        <Search className="h-[1.1em] w-[1.1em]" />
        Judul, pengarang, ISBN
      </div>
      <div className="mt-[5%] flex gap-[0.4em] text-[0.68em]">
        {["Semua", "Tersedia", "Fiksi"].map((c, i) => (
          <span key={c} className={`rounded-full px-[0.8em] py-[0.3em] ${i === 0 ? "bg-[#1d1d1f] text-white" : "bg-black/[0.06]"}`}>
            {c}
          </span>
        ))}
      </div>
      <div className="mt-[6%] space-y-[0.9em]">
        {rows.map((book, i) => (
          <div key={book?.id ?? i} className="flex items-center gap-[0.8em]">
            <CoverArt book={book} seed={i + 2} showText={false} className="aspect-[2/3] w-[17%] shrink-0" />
            <div className="min-w-0 flex-1">
              {book ? (
                <>
                  <p className="truncate text-[0.82em] font-semibold">{book.title}</p>
                  <p className="truncate text-[0.68em] text-[#6e6e73]">{book.author}</p>
                </>
              ) : (
                <>
                  <div className="h-[0.6em] w-3/4 rounded-full bg-black/10" />
                  <div className="mt-[0.4em] h-[0.5em] w-1/2 rounded-full bg-black/[0.06]" />
                </>
              )}
            </div>
            <span className={`h-[0.5em] w-[0.5em] shrink-0 rounded-full ${book && book.availableCopies === 0 ? "bg-black/20" : "bg-[#0a8a63]"}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PhoneRequest({ book }: { book: PublicCatalogBook | null }) {
  return (
    <div className="flex h-full flex-col px-[7%] pt-[18%] text-[#1d1d1f]">
      <p className="text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[#0a8a63]">Ajukan peminjaman</p>
      <div className="mt-[5%] flex items-center gap-[0.8em]">
        <CoverArt book={book} seed={4} showText={false} className="aspect-[2/3] w-[24%] shrink-0" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-[1em] font-bold leading-tight tracking-[-0.02em]">
            {book?.title ?? "Buku pilihan Anda"}
          </p>
          <p className="mt-[0.2em] truncate text-[0.7em] text-[#6e6e73]">{book?.author ?? "Dari katalog VIREON"}</p>
        </div>
      </div>
      <div className="mt-[8%] space-y-[0.6em]">
        {["Nama lengkap", "Kelas", "NIS / NISN"].map((label) => (
          <div key={label} className="rounded-[0.7em] border border-black/10 px-[0.8em] py-[0.55em]">
            <p className="text-[0.6em] text-[#6e6e73]">{label}</p>
            <div className="mt-[0.3em] h-[0.55em] w-1/2 rounded-full bg-black/10" />
          </div>
        ))}
        <div className="flex items-center justify-between rounded-[0.7em] border border-black/10 px-[0.8em] py-[0.55em]">
          <p className="text-[0.7em]">Jumlah</p>
          <p className="text-[0.8em] font-semibold tabular-nums">− 1 +</p>
        </div>
      </div>
      <div className="mt-auto mb-[12%] rounded-[0.8em] bg-[#0a8a63] py-[0.75em] text-center text-[0.8em] font-semibold text-white">
        Kirim permintaan
      </div>
    </div>
  );
}

function PhoneStatus() {
  const steps = [
    { label: "Permintaan dikirim", done: true },
    { label: "Disetujui pustakawan", done: true },
    { label: "Sedang dipinjam", current: true },
    { label: "Dikembalikan" },
  ];
  return (
    <div className="flex h-full flex-col px-[7%] pt-[18%] text-[#1d1d1f]">
      <p className="text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[#0a8a63]">Status permintaan</p>
      <p className="mt-[4%] font-mono text-[0.95em] font-bold tracking-[0.02em]">VRN-2026-••••••••</p>
      <div className="mt-[5%] inline-flex w-fit items-center gap-[0.4em] rounded-full bg-[#0a8a63]/10 px-[0.8em] py-[0.3em] text-[0.7em] font-semibold text-[#0a8a63]">
        <Clock3 className="h-[1.1em] w-[1.1em]" />
        Sedang dipinjam
      </div>
      <div className="mt-[10%] space-y-0">
        {steps.map(({ label, done, current }, i) => (
          <div key={label} className="flex gap-[0.8em]">
            <div className="flex flex-col items-center">
              <span
                className={`flex h-[1.5em] w-[1.5em] items-center justify-center rounded-full text-white ${
                  done ? "bg-[#0a8a63]" : current ? "bg-[#1d1d1f]" : "bg-black/10"
                }`}
              >
                {done && <Check className="h-[0.9em] w-[0.9em]" strokeWidth={3} />}
              </span>
              {i < steps.length - 1 && <span className={`w-[2px] flex-1 min-h-[2.2em] ${done ? "bg-[#0a8a63]" : "bg-black/10"}`} />}
            </div>
            <p className={`pt-[0.15em] text-[0.82em] ${done || current ? "font-semibold" : "text-[#6e6e73]"}`}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`vx-phone ${className}`}>
      <div className="vx-phone-screen text-[clamp(9px,1.25vw,14px)]">
        <div className="vx-phone-notch" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

function Journey() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { books } = useShowcaseBooks(6);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length))));
  });

  const screens = [
    <PhoneSearch key="search" books={books} />,
    <PhoneRequest key="request" book={books[0] ?? null} />,
    <PhoneStatus key="status" />,
  ];

  return (
    <section id="how" ref={ref} className="vx-alt relative scroll-mt-12" style={{ height: `${STEPS.length * 100 + 40}vh` }}>
      <div className="sticky top-12 flex h-[calc(100vh-3rem)] flex-col justify-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1024px] grid-cols-1 items-center gap-4 px-6 sm:gap-6 lg:grid-cols-2 lg:gap-16">
          <div className="order-2 lg:order-1">
            <p className="vx-eyebrow">Cara kerja</p>
            <div className="relative mt-3 min-h-[16rem] sm:min-h-[17.5rem]">
              {STEPS.map((step, i) => (
                <motion.div
                  key={step.kicker}
                  className="absolute inset-0"
                  initial={false}
                  animate={{ opacity: active === i ? 1 : 0, y: reduced ? 0 : active === i ? 0 : active > i ? -24 : 24 }}
                  transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
                  aria-hidden={active !== i}
                >
                  <p className="font-mono text-[0.8125rem] text-[#6e6e73]">
                    0{i + 1} — {step.kicker}
                  </p>
                  <h2 className="vx-title mt-3 max-w-[18ch]">{step.title}</h2>
                  <p className="vx-body mt-4 max-w-[40ch]">{step.body}</p>
                </motion.div>
              ))}
            </div>
            <div className="mt-4 flex gap-2" aria-hidden="true">
              {STEPS.map((s, i) => (
                <span
                  key={s.kicker}
                  className={`h-1.5 rounded-full transition-all duration-500 ${active === i ? "w-8 bg-[#1d1d1f]" : "w-1.5 bg-black/20"}`}
                />
              ))}
            </div>
          </div>

          <div className="order-1 flex justify-center lg:order-2">
            <Phone className="w-[min(44vw,21vh,250px)] sm:w-[min(280px,34vh)] lg:w-[300px]">
              {screens.map((screen, i) => (
                <motion.div
                  key={i}
                  className="absolute inset-0 bg-white"
                  initial={false}
                  animate={{ opacity: active === i ? 1 : 0, scale: reduced ? 1 : active === i ? 1 : 0.97 }}
                  transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
                  aria-hidden="true"
                >
                  {screen}
                </motion.div>
              ))}
            </Phone>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Highlights (bento) ──────────────────────────────────────────────────────

function Shelf({ books }: { books: PublicCatalogBook[] }) {
  const items = books.length > 0 ? books : Array.from({ length: 10 }, () => null);
  const doubled = [...items, ...items];
  return (
    <div className="vx-shelf mt-10 overflow-hidden" aria-hidden="true">
      <div className="vx-shelf-track">
        {doubled.map((book, i) => (
          <CoverArt
            key={i}
            book={book}
            seed={i}
            showText={Boolean(book)}
            className="aspect-[2/3] w-[104px] shrink-0 text-[13px] sm:w-[128px]"
          />
        ))}
      </div>
    </div>
  );
}

function Highlights() {
  const { books } = useShowcaseBooks(12);

  return (
    <section id="features" className="vx-alt scroll-mt-12 pb-24 pt-4 sm:pb-32">
      <div className="mx-auto max-w-[1024px] px-4 sm:px-6">
        <Reveal className="px-2 pb-12 pt-16 sm:pt-24">
          <h2 className="vx-headline max-w-[16ch]">Semua yang dibutuhkan ruang baca.</h2>
          <p className="vx-lead mt-4 max-w-[40ch]">
            Untuk pembaca yang ingin cepat menemukan buku, dan pustakawan yang ingin semuanya tercatat.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-6 md:gap-5">
          {/* Catalog */}
          <Reveal className="md:col-span-6">
            <div className="vx-tile vx-tile-dark px-7 pb-10 pt-12 text-center sm:px-12">
              <p className="vx-eyebrow">Katalog publik</p>
              <h3 className="vx-title mx-auto mt-2 max-w-[20ch]">Terbuka untuk siapa saja. Tanpa akun.</h3>
              <p className="vx-body mx-auto mt-3 max-w-[48ch]">
                Sampul, pengarang, kategori, rak, dan jumlah eksemplar yang tersedia — semuanya bisa dilihat sebelum datang.
              </p>
              <Link href="/catalog" className="vx-link mt-5">
                Buka katalog <ChevronRight className="h-4 w-4" />
              </Link>
              <Shelf books={books} />
            </div>
          </Reveal>

          {/* Borrow request */}
          <Reveal className="md:col-span-3">
            <div className="vx-tile flex h-full flex-col p-8 sm:p-10">
              <ArrowLeftRight className="h-7 w-7 text-[#0a8a63]" strokeWidth={1.8} aria-hidden="true" />
              <h3 className="vx-title mt-5 text-[1.75rem]">Pinjam tanpa antre.</h3>
              <p className="vx-body mt-3">
                Siswa mengajukan pinjaman dari katalog. Pustakawan menyetujui dengan satu ketukan.
              </p>
              <div className="mt-auto pt-10">
                <div className="rounded-2xl border border-black/[0.08] bg-[#fbfbfd] p-4">
                  <div className="flex items-center justify-between text-[0.8125rem]">
                    <span className="font-semibold">Permintaan baru</span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.75rem] font-medium text-amber-800">
                      Menunggu persetujuan
                    </span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <span className="flex-1 rounded-full bg-[#0a8a63] py-2 text-center text-[0.8125rem] font-semibold text-white">Setujui</span>
                    <span className="flex-1 rounded-full bg-black/[0.06] py-2 text-center text-[0.8125rem] font-medium">Tolak</span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Request code */}
          <Reveal className="md:col-span-3" delay={0.05}>
            <div className="vx-tile flex h-full flex-col p-8 sm:p-10">
              <Clock3 className="h-7 w-7 text-[#0a8a63]" strokeWidth={1.8} aria-hidden="true" />
              <h3 className="vx-title mt-5 text-[1.75rem]">Satu kode. Semua jawaban.</h3>
              <p className="vx-body mt-3">
                Kode permintaan dan NIS dipakai bersama, jadi status siswa lain tidak bisa ditebak.
              </p>
              <div className="mt-auto pt-10">
                <p className="font-mono text-[clamp(1.4rem,3.4vw,2rem)] font-bold tracking-[0.02em] text-[#1d1d1f]">
                  VRN-2026-<span className="text-[#0a8a63]">••••</span>
                </p>
                <Link href="/request-status" className="vx-link mt-3">
                  Cek status <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </Reveal>

          {/* Workspace */}
          <Reveal className="md:col-span-4">
            <div className="vx-tile vx-tile-paper flex h-full flex-col p-8 sm:p-10">
              <p className="vx-eyebrow text-[0.9375rem]">Ruang kerja pustakawan</p>
              <h3 className="vx-title mt-2 max-w-[20ch]">Sirkulasi yang tidak pernah kehilangan jejak.</h3>
              <div className="mt-8 divide-y divide-black/[0.08] border-y border-black/[0.08]">
                {[
                  { label: "Menunggu persetujuan", tone: "bg-amber-500" },
                  { label: "Sedang dipinjam", tone: "bg-[#0a8a63]" },
                  { label: "Terlambat — denda dihitung otomatis", tone: "bg-rose-500" },
                  { label: "Dikembalikan ke rak", tone: "bg-[#6e6e73]" },
                ].map(({ label, tone }) => (
                  <div key={label} className="flex items-center gap-3 py-3.5 text-[0.9375rem] font-medium">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${tone}`} aria-hidden="true" />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Roles */}
          <Reveal className="md:col-span-2" delay={0.05}>
            <div className="vx-tile flex h-full flex-col p-8 sm:p-10">
              <Users className="h-7 w-7 text-[#0a8a63]" strokeWidth={1.8} aria-hidden="true" />
              <h3 className="vx-title mt-5 text-[1.75rem]">Akses sesuai peran.</h3>
              <p className="vx-body mt-3">Admin, pustakawan, dan anggota masing-masing melihat yang mereka butuhkan.</p>
            </div>
          </Reveal>

          {/* Racks */}
          <Reveal className="md:col-span-3">
            <div className="vx-tile flex h-full flex-col p-8 sm:p-10">
              <Library className="h-7 w-7 text-[#0a8a63]" strokeWidth={1.8} aria-hidden="true" />
              <h3 className="vx-title mt-5 text-[1.75rem]">Setiap rak, terpetakan.</h3>
              <p className="vx-body mt-3">Kategori dan lokasi rak melekat pada setiap judul, jadi buku selalu bisa ditemukan.</p>
              <div className="mt-8 grid grid-cols-6 gap-1.5" aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-6 rounded-[5px] ${i === 8 ? "bg-[#0a8a63]" : i % 5 === 0 ? "bg-black/[0.12]" : "bg-black/[0.05]"}`}
                  />
                ))}
              </div>
            </div>
          </Reveal>

          {/* Reports */}
          <Reveal className="md:col-span-3" delay={0.05}>
            <div className="vx-tile vx-tile-dark flex h-full flex-col p-8 sm:p-10">
              <BarChart3 className="h-7 w-7 text-[#3ddc97]" strokeWidth={1.8} aria-hidden="true" />
              <h3 className="vx-title mt-5 text-[1.75rem]">Laporan siap dibaca.</h3>
              <p className="vx-body mt-3">Ringkasan peminjaman, pengembalian, keterlambatan, dan koleksi per periode.</p>
              <div className="mt-8 flex h-16 items-end gap-1.5" aria-hidden="true">
                {[38, 52, 44, 70, 58, 84, 66, 92, 74, 100].map((h, i) => (
                  <span key={i} className="flex-1 rounded-t-[4px] bg-gradient-to-t from-[#0a8a63] to-[#3ddc97]" style={{ height: `${h}%`, opacity: 0.45 + i * 0.055 }} />
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ─── Android ─────────────────────────────────────────────────────────────────

function AndroidSection() {
  const { books } = useShowcaseBooks(6);
  return (
    <section id="android" className="vx-dark scroll-mt-12 overflow-hidden pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1024px] px-6 text-center">
        <Reveal>
          <p className="vx-eyebrow inline-flex items-center gap-2">
            <Smartphone className="h-4 w-4" aria-hidden="true" /> VIREON untuk Android
          </p>
          <h2 className="vx-headline mx-auto mt-3 max-w-[14ch]">
            Perpustakaan, <span className="vx-gradient-text">di saku Anda.</span>
          </h2>
          <p className="vx-lead mx-auto mt-5 max-w-[38ch]">
            Katalog, permintaan pinjam, dan ruang kerja yang sama — dibuat ulang untuk layar ponsel.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
            <a
              href="https://github.com/Reyhan-irza/Library/releases"
              className="vx-btn vx-btn-primary"
              target="_blank"
              rel="noreferrer"
            >
              Unduh APK
            </a>
            <Link href="/catalog" className="vx-link">
              Atau buka di browser <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </div>

      <div className="relative mx-auto mt-16 flex max-w-[1024px] items-end justify-center gap-4 px-6 sm:gap-8" aria-hidden="true">
        <div className="vx-glow pointer-events-none absolute inset-x-[15%] bottom-0 h-3/4" />
        <Reveal delay={0.1} className="hidden -mb-16 sm:block">
          <Phone className="w-[220px]">
            <div className="absolute inset-0 bg-white"><PhoneRequest book={books[1] ?? null} /></div>
          </Phone>
        </Reveal>
        <Reveal className="relative z-10">
          <Phone className="w-[min(70vw,270px)]">
            <div className="absolute inset-0 bg-white"><PhoneSearch books={books} /></div>
          </Phone>
        </Reveal>
        <Reveal delay={0.1} className="hidden -mb-16 sm:block">
          <Phone className="w-[220px]">
            <div className="absolute inset-0 bg-white"><PhoneStatus /></div>
          </Phone>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Final CTA ───────────────────────────────────────────────────────────────

function FinalCTA() {
  return (
    <section className="bg-white py-28 text-center sm:py-40">
      <Reveal className="mx-auto max-w-[900px] px-6">
        <BookOpen className="mx-auto h-10 w-10 text-[#0a8a63]" strokeWidth={1.5} aria-hidden="true" />
        <h2 className="vx-headline mx-auto mt-6 max-w-[14ch]">Mulai dari satu buku.</h2>
        <p className="vx-lead mx-auto mt-5 max-w-[36ch]">
          Jelajahi koleksi sekarang, atau masuk untuk mengelola perpustakaan Anda.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/catalog" className="vx-btn vx-btn-primary" data-testid="link-cta-catalog">
            Jelajahi koleksi
          </Link>
          <Link href="/login" className="vx-btn vx-btn-secondary" data-testid="link-cta-login">
            Masuk ke ruang kerja
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer() {
  const year = new Date().getFullYear();
  const columns = [
    {
      title: "Jelajahi",
      links: [
        { label: "Katalog", href: "/catalog" },
        { label: "Cek status permintaan", href: "/request-status" },
        { label: "Masuk", href: "/login" },
      ],
    },
    {
      title: "Produk",
      links: NAV_LINKS.map(({ label, id }) => ({ label, id })),
    },
  ];

  return (
    <footer className="vx-footer">
      <div className="mx-auto max-w-[1024px] px-6 py-10">
        <p className="border-b border-black/10 pb-4">
          Data pada halaman ini diambil langsung dari katalog dan statistik publik VIREON. Tampilan perangkat adalah ilustrasi antarmuka.
        </p>

        <div className="grid grid-cols-2 gap-8 py-8 sm:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-2.5 font-semibold text-[#1d1d1f]">{col.title}</h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {"href" in link ? (
                      <Link href={link.href}>{link.label}</Link>
                    ) : (
                      <button type="button" onClick={() => scrollToId(link.id)}>{link.label}</button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-2">
            <h3 className="mb-2.5 font-semibold text-[#1d1d1f]">Kerja sama &amp; feedback</h3>
            <p className="max-w-[34ch]">Punya ide, pertanyaan, atau ingin berkolaborasi? Hubungi kami.</p>
            <div className="mt-3 flex items-center gap-2">
              {[
                { href: "https://wa.me/6281385242876", label: "WhatsApp", icon: MessageCircle },
                { href: "https://instagram.com/irzalvano_", label: "Instagram @irzalvano_", icon: Instagram },
                { href: "mailto:irzanour@gmail.com", label: "Email irzanour@gmail.com", icon: Mail },
                { href: "https://github.com/Reyhan-irza", label: "GitHub Reyhan Irza", icon: Github },
              ].map(({ href, label, icon: Icon }) => (
                <a
                  key={href}
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  aria-label={label}
                  title={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#424245] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:!no-underline hover:bg-[#1d1d1f] hover:text-white"
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-black/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p>Hak cipta &copy; {year} VIREON Library. Dibuat untuk ruang baca yang terus tumbuh.</p>
          <p>
            Dirancang dan dikembangkan oleh <span className="font-semibold text-[#1d1d1f]">Reyhan Irza</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.remove("dark");
    return () => {
      if (wasDark) root.classList.add("dark");
    };
  }, []);

  return (
    <div className="vx min-h-screen overflow-x-clip">
      <GlobalNav />
      <main>
        <Hero />
        <Statement />
        <Numbers />
        <Journey />
        <Highlights />
        {!isNativeApp && <AndroidSection />}
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
