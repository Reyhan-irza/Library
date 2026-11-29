import { Link } from "wouter";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  ChevronRight,
  Clock3,
  LayoutGrid,
  Library,
  Search,
  Smartphone,
  Users,
} from "lucide-react";
import VIREON_LOGO from "@/assets/logo";
import { useLandingStats } from "@/hooks/api";
import type { PublicCatalogBook } from "@/types";
import { isNativeApp } from "@/lib/native";
import {
  CoverArt,
  EASE,
  GlobalNav,
  Phone,
  PhoneRequest,
  PhoneSearch,
  PhoneStatus,
  Reveal,
  SiteFooter,
  fmt,
  scrollToId,
  useShowcaseBooks,
} from "@/components/vireon-showcase";
import "./landing.css";

// ─── Helpers ─────────────────────────────────────────────────────────────────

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
            <Link href="/download" className="vx-btn vx-btn-primary" data-testid="link-android-download">
              Unduh aplikasi
            </Link>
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

// ─── Page ────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  // Footer links from other pages arrive as "/#section".
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const timer = window.setTimeout(() => scrollToId(id), 120);
    return () => window.clearTimeout(timer);
  }, []);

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
      <SiteFooter note="Data pada halaman ini diambil langsung dari katalog dan statistik publik VIREON. Tampilan perangkat adalah ilustrasi antarmuka." />
    </div>
  );
}
