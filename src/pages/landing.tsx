import { Link } from "wouter";
import { Fragment, useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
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
  GlobalNav,
  Person,
  Phone,
  PhoneRequest,
  PhoneSearch,
  PhoneStatus,
  Reveal,
  SiteFooter,
  SmoothScroll,
  fmt,
  scrollToId,
  useShowcaseBooks,
} from "@/components/vireon-showcase";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { useSmoothPage } from "@/hooks/use-smooth-page";
import { horizontalLoop } from "@/lib/horizontal-loop";
import "./landing.css";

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
  const { books, isLoading } = useShowcaseBooks(8);

  return (
    <section data-hero className="vx-aurora bg-white pt-12">
      <div data-hero-copy className="mx-auto max-w-[1024px] px-4 pt-16 text-center sm:px-6 sm:pt-24">
        <p data-hero-intro className="vx-eyebrow">VIREON Library</p>
        <h1 className="vx-display mx-auto mt-3 max-w-[14ch]">
          <span className="block overflow-hidden pb-[0.08em]">
            <span data-hero-line className="block">Perpustakaan,</span>
          </span>
          <span className="block overflow-hidden pb-[0.08em]">
            <span data-hero-line className="vx-gradient-text block">versi terbaiknya.</span>
          </span>
        </h1>
        <p data-hero-intro className="vx-lead mx-auto mt-6 max-w-[34ch]">
          Temukan buku, ajukan pinjaman, dan pantau statusnya dari mana saja. Tanpa kartu kertas. Tanpa antre.
        </p>
        <div data-hero-intro className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <Link href="/catalog" className="vx-btn vx-btn-primary" data-testid="link-hero-catalog">
            Jelajahi koleksi
          </Link>
          <Link href="/login" className="vx-link" data-testid="link-hero-login">
            Masuk ke ruang kerja <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="relative mx-auto mt-16 max-w-[1100px] px-4 pb-24 sm:mt-20 sm:px-8 sm:pb-32 [perspective:1600px]">
        <div data-speed="0.85" className="vx-glow pointer-events-none absolute inset-x-[10%] top-[8%] h-[70%]" aria-hidden="true" />
        <div data-hero-device className="relative" style={{ transformOrigin: "50% 100%" }} role="img" aria-label="Siswa di samping laptop yang menampilkan katalog VIREON">
          <div data-laptop-lid className="relative" style={{ transformOrigin: "50% 100%" }}>
            <Person
              name="student-sitting"
              eager
              data-peep
              className="absolute bottom-[calc(100%-1%)] right-[6%] z-10 h-[33%] w-auto sm:h-[37%]"
            />
            <div className="vx-laptop-screen">
              <div className="aspect-[16/10] overflow-hidden rounded-[8px] text-[clamp(7px,1.45vw,16px)]">
                <LaptopCatalog books={books} isLoading={isLoading} />
              </div>
            </div>
          </div>
          <div className="vx-laptop-base" />
          <div data-peep className="absolute -left-[3%] bottom-[-3%] z-10 h-[58%] sm:-left-[6%] sm:h-[64%]">
            <div className="absolute bottom-[4%] left-1/2 -z-10 aspect-square w-[150%] -translate-x-1/2 rounded-full bg-[#3ddc97]/20" />
            <Person name="student-hijab-standing" eager className="h-full w-auto" />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Statement (pinned, words light up while scrolling) ──────────────────────

const STATEMENT =
  "VIREON tahu di rak mana setiap judul berada, siapa yang sedang membacanya, dan kapan ia kembali. Jadi pustakawan bisa fokus pada hal yang paling penting: pembaca.";

function Statement() {
  return (
    <section id="about" data-statement className="vx-dark flex min-h-[100svh] scroll-mt-12 items-center py-24">
      <div className="mx-auto max-w-[980px] px-6">
        <p className="vx-eyebrow mb-6">Tentang VIREON</p>
        <p data-statement-text className="vx-headline text-[clamp(1.75rem,4.6vw,3.5rem)] leading-[1.14]">
          {STATEMENT}
        </p>
      </div>
    </section>
  );
}

// ─── Numbers ─────────────────────────────────────────────────────────────────

/** Counts up the first time it scrolls into view; plain number otherwise. */
function CountUp({ value, loading }: { value: number | undefined; loading: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const played = useRef(false);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || value === undefined || played.current) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const counter = { n: 0 };
        el.textContent = fmt(0);
        gsap.to(counter, {
          n: value,
          duration: 1.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
          onStart: () => {
            played.current = true;
          },
          onUpdate: () => {
            el.textContent = fmt(Math.round(counter.n));
          },
        });
      });
      return () => mm.revert();
    },
    { dependencies: [value] },
  );

  return <span ref={ref}>{value !== undefined ? fmt(value) : loading ? "…" : "—"}</span>;
}

function Numbers() {
  const { data: stats, isLoading, refetch, isFetching } = useLandingStats();

  const rows = [
    { value: stats?.totalBooks, label: "Judul dalam koleksi" },
    { value: stats?.availableBooks, label: "Ada di rak, siap dipinjam" },
    { value: stats?.totalMembers, label: "Pembaca terdaftar" },
    { value: stats?.totalBorrowings, label: "Peminjaman tercatat" },
  ];
  const share = stats && stats.totalBooks > 0 ? Math.min(1, stats.availableBooks / stats.totalBooks) : 0;

  return (
    <section className="vx-dark border-t border-white/10 pb-28 pt-20 sm:pb-32" aria-label="Statistik perpustakaan">
      <div className="mx-auto grid max-w-[1024px] grid-cols-1 gap-12 px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <h2 data-lines className="vx-title max-w-[14ch]">Hari ini di perpustakaan.</h2>
          <Reveal>
            <p className="vx-body mt-4 max-w-[36ch]">
              Angka ini dibaca langsung dari sistem yang dipakai pustakawan setiap hari, jadi selalu sama dengan isi rak.
            </p>

            {stats && (
              <div className="mt-10 max-w-[340px]">
                <div className="flex items-baseline justify-between text-[0.875rem]">
                  <span className="text-[#a1a1a6]">Ketersediaan</span>
                  <span className="font-medium tabular-nums text-[#f5f5f7]">
                    {fmt(stats.availableBooks)} dari {fmt(stats.totalBooks)} judul
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <span
                    data-meter
                    className="block h-full origin-left rounded-full bg-[#3ddc97]"
                    style={{ transform: `scaleX(${share})` }}
                  />
                </div>
              </div>
            )}

            {!stats && (
              <p className="mt-6 flex items-center gap-2.5 text-[0.875rem] text-[#86868b]" role="status" aria-live="polite">
                {isLoading ? (
                  "Mengambil data…"
                ) : (
                  <>
                    Data belum bisa dimuat.
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                      className="font-medium text-[#3ddc97] hover:underline disabled:opacity-50"
                    >
                      {isFetching ? "Memuat…" : "Coba lagi"}
                    </button>
                  </>
                )}
              </p>
            )}
          </Reveal>
        </div>

        <dl className="vx-ledger self-end">
          {rows.map(({ value, label }, i) => (
            <div key={label} data-ledger-row className="vx-ledger-row">
              <dt>{label}</dt>
              <span className="vx-ledger-leader" aria-hidden="true" />
              <dd data-testid={`text-landing-stat-value-${i}`}>
                <CountUp value={value} loading={isLoading} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ─── Journey (pinned phone walkthrough) ──────────────────────────────────────
// Without motion the three steps simply stack. With motion the section pins
// and a scrubbed timeline swaps steps and phone screens (see useLandingMotion).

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
    body: "Dari menunggu persetujuan sampai buku kembali ke rak. Cek statusnya kapan saja dengan kode permintaan.",
  },
] as const;

function Journey() {
  const { books } = useShowcaseBooks(6);
  const screens = [
    <PhoneSearch key="search" books={books} />,
    <PhoneRequest key="request" book={books[0] ?? null} />,
    <PhoneStatus key="status" />,
  ];

  return (
    <section id="how" data-journey className="vx-alt vx-journey scroll-mt-12">
      <div data-journey-pin className="vx-journey-pin">
        <div className="mx-auto grid w-full max-w-[1024px] grid-cols-1 items-center gap-6 px-6 lg:grid-cols-2 lg:gap-16">
          <div className="order-2 lg:order-1">
            <p className="vx-eyebrow">Cara kerja</p>
            <ol className="vx-journey-steps mt-3">
              {STEPS.map((step, i) => (
                <li key={step.kicker} data-step className="vx-journey-step">
                  <p className="font-mono text-[0.8125rem] text-[#6e6e73]">
                    0{i + 1} · {step.kicker}
                  </p>
                  <h2 className="vx-title mt-3 max-w-[18ch]">{step.title}</h2>
                  <p className="vx-body mt-4 max-w-[40ch]">{step.body}</p>
                </li>
              ))}
            </ol>
            <div className="vx-journey-progress mt-6 h-[3px] w-40 overflow-hidden rounded-full bg-black/10" aria-hidden="true">
              <span data-journey-progress className="block h-full w-full origin-left scale-x-0 rounded-full bg-[#1d1d1f]" />
            </div>
          </div>

          <div className="order-1 flex justify-center lg:order-2">
            <div data-journey-phone className="relative">
              <div className="absolute -left-[62%] bottom-[-4%] hidden h-[58%] lg:block">
                <div className="absolute bottom-0 left-1/2 -z-10 aspect-square w-[105%] -translate-x-1/2 rounded-full bg-[#0a8a63]/10" />
                <Person name="student-phone" className="h-full w-auto" />
              </div>
              <Phone className="w-[min(44vw,21vh,250px)] sm:w-[min(280px,34vh)] lg:w-[300px]">
                {screens.map((screen, i) => (
                  <div
                    key={i}
                    data-screen
                    className="absolute inset-0 bg-white"
                    style={i === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
                    aria-hidden="true"
                  >
                    {screen}
                  </div>
                ))}
              </Phone>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Running text ────────────────────────────────────────────────────────────
// Two bands that drift in opposite directions. Scrolling speeds them up and
// flips them to follow the scroll direction (see runningText below).

const RUN_ROWS = [
  ["Katalog publik", "Pinjam tanpa antre", "Scan ISBN & stiker", "Kode status"],
  ["Rak terpetakan", "Denda otomatis", "Laporan per periode", "Aplikasi Android"],
];

function RunningText() {
  return (
    <section data-running className="vx-alt overflow-hidden pb-6 pt-16 sm:pt-24" aria-label={RUN_ROWS.flat().join(", ")}>
      {RUN_ROWS.map((row, r) => (
        <div key={r} className="vx-marquee" aria-hidden="true">
          <div data-marquee-track className="vx-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} data-marquee-skew className={`vx-marquee-item ${r === 1 ? "vx-marquee-outline" : ""}`}>
                {row.map((word) => (
                  <Fragment key={word}>
                    <span>{word}</span>
                    <span className="inline-block h-[0.22em] w-[0.22em] shrink-0 rounded-full bg-[#0a8a63]" />
                  </Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

// ─── Highlights (bento) ──────────────────────────────────────────────────────

function Shelf({ books }: { books: PublicCatalogBook[] }) {
  const items = books.length > 0 ? books : Array.from({ length: 10 }, () => null);
  const doubled = [...items, ...items];
  return (
    <div data-shelf className="vx-shelf mt-10 overflow-hidden" aria-hidden="true">
      <div data-shelf-track className="vx-shelf-track">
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
    <section id="features" className="vx-alt vx-wash scroll-mt-12 pb-24 pt-4 sm:pb-32">
      <div className="mx-auto max-w-[1024px] px-4 sm:px-6">
        <div className="px-2 pb-12 pt-16 sm:pt-24">
          <h2 data-lines className="vx-headline max-w-[16ch]">Semua yang dibutuhkan ruang baca.</h2>
          <Reveal>
          <p className="vx-lead mt-4 max-w-[40ch]">
            Untuk pembaca yang ingin cepat menemukan buku, dan pustakawan yang ingin semuanya tercatat.
          </p>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-6 md:gap-5">
          {/* Catalog */}
          <Reveal className="md:col-span-6">
            <div className="vx-tile vx-tile-dark px-7 pb-10 pt-12 text-center sm:px-12">
              <p className="vx-eyebrow">Katalog publik</p>
              <h3 className="vx-title mx-auto mt-2 max-w-[20ch]">Terbuka untuk siapa saja. Tanpa akun.</h3>
              <p className="vx-body mx-auto mt-3 max-w-[48ch]">
                Sampul, pengarang, kategori, rak, dan jumlah eksemplar yang tersedia bisa dicek sebelum datang ke perpustakaan.
              </p>
              <Link href="/catalog" className="vx-link mt-5">
                Buka katalog <ChevronRight className="h-4 w-4" />
              </Link>
              <Shelf books={books} />
            </div>
          </Reveal>

        </div>

        {/* On phones these six become an endless swipeable strip. */}
        <div data-loop className="vx-loop mt-4 md:mt-5 md:grid md:grid-cols-6 md:gap-5">
          {/* Borrow request */}
          <div data-panel className="md:col-span-3">
          <Reveal className="h-full">
            <div className="vx-tile flex h-full flex-col p-8 sm:p-10">
              <ArrowLeftRight className="h-7 w-7 text-[#0a8a63]" strokeWidth={1.8} aria-hidden="true" />
              <Person name="student-reading" className="absolute -right-3 top-6 h-28 w-auto opacity-95 sm:h-32" />
              <h3 className="vx-title mt-5 pr-24 text-[1.75rem] sm:pr-28">Pinjam tanpa antre.</h3>
              <p className="vx-body mt-3 pr-16 sm:pr-24">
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
          </div>

          {/* Request code */}
          <div data-panel className="md:col-span-3">
          <Reveal className="h-full">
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
          </div>

          {/* Workspace */}
          <div data-panel className="md:col-span-4">
          <Reveal className="h-full">
            <div className="vx-tile vx-tile-paper flex h-full flex-col p-8 sm:p-10">
              <p className="vx-eyebrow text-[0.9375rem]">Ruang kerja pustakawan</p>
              <h3 className="vx-title mt-2 max-w-[20ch]">Sirkulasi yang tidak pernah kehilangan jejak.</h3>
              <div className="mt-8 divide-y divide-black/[0.08] border-y border-black/[0.08]">
                {[
                  { label: "Menunggu persetujuan", tone: "bg-amber-500" },
                  { label: "Sedang dipinjam", tone: "bg-[#0a8a63]" },
                  { label: "Terlambat, denda dihitung otomatis", tone: "bg-rose-500" },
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
          </div>

          {/* Roles */}
          <div data-panel className="md:col-span-2">
          <Reveal className="h-full">
            <div className="vx-tile flex h-full flex-col p-8 sm:p-10">
              <Users className="h-7 w-7 text-[#0a8a63]" strokeWidth={1.8} aria-hidden="true" />
              <h3 className="vx-title mt-5 text-[1.75rem]">Akses sesuai peran.</h3>
              <p className="vx-body mt-3">Admin, pustakawan, dan anggota masing-masing melihat yang mereka butuhkan.</p>
              <div className="relative -mb-8 mt-auto flex justify-center pt-6 sm:-mb-10">
                <div className="absolute bottom-0 left-1/2 aspect-square w-40 -translate-x-1/2 translate-y-1/3 rounded-full bg-[#ff9f6e]/20" />
                <Person name="librarian" className="relative h-40 w-auto" />
              </div>
            </div>
          </Reveal>
          </div>

          {/* Racks */}
          <div data-panel className="md:col-span-3">
          <Reveal className="h-full">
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
          </div>

          {/* Reports */}
          <div data-panel className="md:col-span-3">
          <Reveal className="h-full">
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
        <div data-loop-dots className="vx-loop-dots mt-5 flex justify-center gap-1.5 md:hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <button key={i} type="button" data-loop-dot className="vx-loop-dot" aria-label={`Tampilkan fitur ${i + 1}`} data-active={i === 0} />
          ))}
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
        <p className="vx-eyebrow inline-flex items-center gap-2">
          <Smartphone className="h-4 w-4" aria-hidden="true" /> VIREON untuk Android
        </p>
        <h2 data-lines className="vx-headline mx-auto mt-3 max-w-[14ch]">
          Perpustakaan, <span className="vx-gradient-text">di saku Anda.</span>
        </h2>
        <Reveal>
          <p className="vx-lead mx-auto mt-5 max-w-[38ch]">
            Katalog, permintaan pinjam, dan ruang kerja yang sama, disusun ulang untuk layar ponsel. Bisa scan ISBN dan stiker buku langsung dari kamera.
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

      <div data-phones className="relative mx-auto mt-16 flex max-w-[1024px] items-end justify-center gap-4 px-6 sm:gap-8" aria-hidden="true">
        <div data-speed="0.9" className="vx-glow pointer-events-none absolute inset-x-[15%] bottom-0 h-3/4" />
        <div data-phone-side="left" className="hidden -mb-16 sm:block">
          <Phone className="w-[220px]">
            <div className="absolute inset-0 bg-white"><PhoneRequest book={books[1] ?? null} /></div>
          </Phone>
        </div>
        <div data-phone-center className="relative z-10">
          <Phone className="w-[min(70vw,270px)]">
            <div className="absolute inset-0 bg-white"><PhoneSearch books={books} /></div>
          </Phone>
        </div>
        <div data-phone-side="right" className="hidden -mb-16 sm:block">
          <Phone className="w-[220px]">
            <div className="absolute inset-0 bg-white"><PhoneStatus /></div>
          </Phone>
        </div>
      </div>
    </section>
  );
}

// ─── Final CTA ───────────────────────────────────────────────────────────────
// A pile of real books from the catalog assembles in 3D as you scroll, and
// the last word of the headline keeps melting into the next.

const STACK = [
  { w: 300, d: 200, t: 38, dx: -6, ry: 4 },
  { w: 270, d: 186, t: 30, dx: 10, ry: -7 },
  { w: 286, d: 194, t: 26, dx: -12, ry: 9 },
  { w: 250, d: 176, t: 34, dx: 4, ry: -3 },
  { w: 264, d: 182, t: 24, dx: -4, ry: 12 },
  { w: 236, d: 168, t: 30, dx: 8, ry: -10 },
  { w: 218, d: 158, t: 22, dx: -2, ry: 5 },
];

const STACK_COLORS = [
  ["#0f3d33", "#e9d8a6"],
  ["#7f2b2b", "#f6e7cb"],
  ["#1d3557", "#f1faee"],
  ["#2f2a24", "#e7c582"],
  ["#264653", "#e9f5db"],
  ["#b5562b", "#fff4e6"],
  ["#5b3a6b", "#f3e8ff"],
] as const;

const STACK_FALLBACK = ["Sejarah Indonesia", "Biologi XI", "Kamus Bahasa", "Atlas Dunia", "Kumpulan Puisi", "Fisika Dasar", "Cerita Rakyat"];

function BookStack({ books }: { books: PublicCatalogBook[] }) {
  let bottom = 0;
  return (
    <div className="vx-stack-stage relative mx-auto h-[250px] w-full sm:h-[330px]" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-[28px] flex origin-bottom scale-[0.72] justify-center sm:bottom-[36px] sm:scale-100">
        <div className="vx-stack-shadow" />
        <div data-stack className="vx-stack h-0 w-0">
          {STACK.map((b, i) => {
            const [bg, fg] = STACK_COLORS[i % STACK_COLORS.length];
            const title = books[i]?.title ?? STACK_FALLBACK[i];
            const style = { width: b.w, height: b.t, marginLeft: -b.w / 2, bottom };
            bottom += b.t;
            const cover = { background: bg, width: b.w, height: b.d, top: (b.t - b.d) / 2 };
            return (
              <div
                key={i}
                data-book
                data-dx={b.dx}
                data-ry={b.ry}
                className="vx-book3d"
                style={{ ...style, transform: `translateX(${b.dx}px) rotateY(${b.ry}deg)` }}
              >
                <i className="f-spine" style={{ width: b.w, height: b.t, background: bg, color: fg, fontSize: b.t * 0.4, transform: `translateZ(${b.d / 2}px)` }}>
                  <span className="truncate pl-[8%]">{title}</span>
                  <span className="pr-[8%] text-[0.75em] opacity-70">VRN</span>
                </i>
                <i className="f-pages" style={{ width: b.w, height: b.t, transform: `rotateY(180deg) translateZ(${b.d / 2}px)` }} />
                <i className="f-top" style={{ ...cover, transform: `rotateX(90deg) translateZ(${b.t / 2}px)` }} />
                <i className="f-back" style={{ ...cover, transform: `rotateX(-90deg) translateZ(${b.t / 2}px)` }} />
                <i className="f-pages" style={{ width: b.d, height: b.t, left: (b.w - b.d) / 2, transform: `rotateY(90deg) translateZ(${b.w / 2}px)` }} />
                <i className="f-pages" style={{ width: b.d, height: b.t, left: (b.w - b.d) / 2, transform: `rotateY(-90deg) translateZ(${b.w / 2}px)` }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const MORPH_WORDS = ["buku.", "rak.", "kelas.", "sekolah."];

/**
 * One word blurs out while the next blurs in; an SVG alpha threshold turns
 * the overlap into a liquid morph instead of a plain crossfade. Runs only
 * while visible, and stays on the first word for reduced motion.
 */
function MorphWord() {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const aRef = useRef<HTMLSpanElement>(null);
  const bRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const wrap = wrapRef.current;
    const a = aRef.current;
    const b = bRef.current;
    if (!wrap || !a || !b || reduced) return;

    const MORPH = 1.1;
    const HOLD = 1.9;
    let index = 0;
    let morph = 0;
    let hold = HOLD;
    let last = performance.now();
    let frame = 0;
    let running = false;

    const paint = (f: number) => {
      const g = 1 - f;
      b.style.filter = `blur(${Math.min(8 / Math.max(f, 0.001) - 8, 60)}px)`;
      b.style.opacity = `${Math.pow(f, 0.4)}`;
      a.style.filter = `blur(${Math.min(8 / Math.max(g, 0.001) - 8, 60)}px)`;
      a.style.opacity = `${Math.pow(g, 0.4)}`;
    };
    const settle = () => {
      a.textContent = MORPH_WORDS[index % MORPH_WORDS.length];
      b.textContent = MORPH_WORDS[(index + 1) % MORPH_WORDS.length];
      a.style.filter = "none";
      a.style.opacity = "1";
      b.style.filter = "none";
      b.style.opacity = "0";
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      hold -= dt;
      if (hold <= 0) {
        morph += dt;
        const f = morph / MORPH;
        if (f >= 1) {
          index += 1;
          morph = 0;
          hold = HOLD;
          settle();
        } else {
          paint(f);
        }
      }
      frame = requestAnimationFrame(tick);
    };

    settle();
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    });
    io.observe(wrap);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  return (
    <span ref={wrapRef} className="vx-morph" style={{ filter: "url(#vx-threshold)" }} aria-hidden="true">
      <span className="invisible">{MORPH_WORDS.reduce((x, y) => (y.length > x.length ? y : x))}</span>
      <span ref={aRef} className="vx-gradient-text text-left">{MORPH_WORDS[0]}</span>
      <span ref={bRef} className="vx-gradient-text text-left" style={{ opacity: 0 }}>{MORPH_WORDS[1]}</span>
    </span>
  );
}

function FinalCTA() {
  const { books } = useShowcaseBooks(7);
  return (
    <section data-final className="vx-aurora vx-wash-bottom overflow-hidden pb-28 pt-16 text-center sm:pb-40 sm:pt-24">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="vx-threshold">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" />
        </filter>
      </svg>
      <div className="mx-auto max-w-[900px] px-6">
        <BookStack books={books} />
        <h2 data-final-title className="vx-headline mx-auto mt-4 max-w-[16ch]" aria-label={`Mulai dari satu ${MORPH_WORDS[0]}`}>
          <span aria-hidden="true">Mulai dari satu </span>
          <MorphWord />
        </h2>
        <Reveal>
          <p className="vx-lead mx-auto mt-5 max-w-[36ch]">
            Jelajahi koleksi sekarang, atau masuk untuk mengelola perpustakaan sekolahmu.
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
      </div>
    </section>
  );
}

// ─── Motion ──────────────────────────────────────────────────────────────────
// All scroll choreography lives here so it can be created after the smoother
// and torn down in one place. Selectors are data attributes on the sections.

function landingChoreography(root: HTMLElement) {
  const q = gsap.utils.selector(root);
  const hero = q("[data-hero]")[0];
  const device = q("[data-hero-device]")[0];
  const lid = q("[data-laptop-lid]")[0];
  gsap.set(lid, { transformPerspective: 1800 });

  // Hero intro (the only timed motion on the page): headline rises out of its
  // mask, the laptop lid swings most of the way open, people step in. Kept
  // short and overlapping so the first screen is complete in under a second.
  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .from(q("[data-hero-line]"), { yPercent: 110, duration: 0.9, stagger: 0.07 })
    .from(q("[data-hero-intro]"), { autoAlpha: 0, y: 16, duration: 0.7, stagger: 0.05 }, 0.1)
    .from(device, { y: 70, duration: 1 }, 0)
    .fromTo(lid, { rotateX: -100 }, { rotateX: -72, duration: 1.1, ease: "power3.out" }, 0.05)
    .from(q("[data-peep]"), { autoAlpha: 0, y: 20, duration: 0.7, stagger: 0.08 }, 0.3);

  // Scrolling finishes opening the lid while the laptop rises to face you…
  gsap
    .timeline({ scrollTrigger: { trigger: device, start: "top 92%", end: "center 50%", scrub: 1 } })
    .fromTo(device, { scale: 0.82, rotateX: 16 }, { scale: 1, rotateX: 0, ease: "none" }, 0)
    .fromTo(lid, { rotateX: -72 }, { rotateX: 0, ease: "power1.inOut", immediateRender: false }, 0);

  // …the copy drifts back, and as the hero leaves, the laptop keeps
  // pushing toward you and dims, so the next chapter slides over it.
  gsap.to(q("[data-hero-copy]"), {
    yPercent: -22,
    autoAlpha: 0.1,
    ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "45% top", scrub: true },
  });
  gsap.to(device, {
    scale: 1.08,
    yPercent: -6,
    ease: "none",
    scrollTrigger: { trigger: hero, start: "55% top", end: "bottom top", scrub: true },
  });

  // Everything below the hero is off screen at first, so set it up after the
  // first frames have painted. Doing it all up front blocked the main thread
  // and delayed the hero intro on slower phones.
  let restCleanup: (() => void) | undefined;
  let cancelled = false;
  const later = gsap.context(() => {});
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      if (cancelled) return;
      later.add(() => {
        restCleanup = landingBelowFold(root);
      });
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
  });

  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
    later.revert();
    restCleanup?.();
  };
}

function landingBelowFold(root: HTMLElement) {
  const q = gsap.utils.selector(root);

  // Statement: pin the chapter; each word lifts and lights up in turn.
  const statementText = q("[data-statement-text]")[0];
  const split = SplitText.create(statementText, { type: "words" });
  gsap
    .timeline({
      scrollTrigger: { trigger: q("[data-statement]")[0], start: "top top", end: "+=150%", pin: true, scrub: 0.6 },
    })
    .fromTo(split.words, { opacity: 0.12, y: 14 }, { opacity: 1, y: 0, stagger: 0.1, ease: "power1.out" });

  // Numbers: ledger rows slide in one by one, the meter fills to its value.
  const ledgerRows = q("[data-ledger-row]");
  if (ledgerRows.length) {
    gsap.from(ledgerRows, {
      autoAlpha: 0,
      x: 40,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: { trigger: ledgerRows[0], start: "top 90%", end: "top 45%", scrub: 0.8 },
    });
  }
  q("[data-meter]").forEach((meter) => {
    gsap.from(meter, { scaleX: 0, ease: "power2.out", scrollTrigger: { trigger: meter, start: "top 92%", end: "top 60%", scrub: 0.8 } });
  });

  // Journey: pinned walkthrough driven continuously by the scroll (no
  // snapping). Copy wipes up through a mask; inside the phone the screens
  // push in from the right like real app navigation.
  const journey = q("[data-journey]")[0];
  journey.classList.add("is-pinned");
  const steps = q("[data-step]");
  const screens = q("[data-screen]");
  gsap.set(steps.slice(1), { autoAlpha: 0, yPercent: 40, clipPath: "inset(100% 0% 0% 0%)" });
  gsap.set(screens.slice(1), { autoAlpha: 1, xPercent: 100 });

  const walk = gsap.timeline({
    defaults: { ease: "power2.inOut", duration: 1 },
    scrollTrigger: {
      trigger: journey,
      start: "top top",
      end: `+=${steps.length * 110}%`,
      pin: q("[data-journey-pin]")[0],
      scrub: 0.9,
    },
  });
  walk.to({}, { duration: 0.5 });
  for (let i = 1; i < steps.length; i++) {
    walk
      .to(steps[i - 1], { autoAlpha: 0, yPercent: -30, clipPath: "inset(0% 0% 100% 0%)" })
      .to(screens[i - 1], { xPercent: -28, filter: "brightness(0.82)" }, "<")
      .fromTo(steps[i], { autoAlpha: 1, yPercent: 40, clipPath: "inset(100% 0% 0% 0%)" }, { yPercent: 0, clipPath: "inset(0% 0% 0% 0%)" }, "<0.2")
      .to(screens[i], { xPercent: 0 }, "<")
      .to({}, { duration: 0.6 });
  }
  walk.fromTo(q("[data-journey-progress]"), { scaleX: 0.08 }, { scaleX: 1, ease: "none", duration: walk.duration() }, 0);

  gsap.fromTo(
    q("[data-journey-phone]"),
    { y: 160, rotate: -10, rotateY: 18, transformPerspective: 1200 },
    { y: 0, rotate: 0, rotateY: 0, ease: "none", scrollTrigger: { trigger: journey, start: "top bottom", end: "top top", scrub: 1 } },
  );

  // Shelf drifts sideways with the scroll.
  gsap.fromTo(
    q("[data-shelf-track]"),
    { xPercent: 0 },
    { xPercent: -30, ease: "none", scrollTrigger: { trigger: q("[data-shelf]")[0], start: "top bottom", end: "bottom top", scrub: true } },
  );

  // Android: the three phones rise and fan out with the scroll.
  const phones = q("[data-phones]")[0];
  if (phones) {
    const phoneScroll = { trigger: phones, start: "top 95%", end: "top 25%", scrub: 1 };
    gsap.fromTo(q("[data-phone-center]"), { y: 220, scale: 0.86 }, { y: 0, scale: 1, ease: "none", scrollTrigger: phoneScroll });
    gsap.fromTo(
      q('[data-phone-side="left"]'),
      { xPercent: 70, y: 120, rotate: 0, autoAlpha: 0 },
      { xPercent: 0, y: 0, rotate: -7, autoAlpha: 1, ease: "none", scrollTrigger: phoneScroll },
    );
    gsap.fromTo(
      q('[data-phone-side="right"]'),
      { xPercent: -70, y: 120, rotate: 0, autoAlpha: 0 },
      { xPercent: 0, y: 0, rotate: 7, autoAlpha: 1, ease: "none", scrollTrigger: phoneScroll },
    );
  }

  // Closing: the book pile assembles in 3D, bottom book first, each one
  // tumbling in from somewhere different and settling with a small bounce.
  const final = q("[data-final]")[0];
  const books = q("[data-book]");
  const stack = q("[data-stack]")[0];
  const rand = gsap.utils.random;
  books.forEach((book) => {
    gsap.set(book, { x: Number(book.dataset.dx), rotationY: Number(book.dataset.ry), y: 0, z: 0 });
  });
  const build = gsap.timeline({
    defaults: { ease: "power3.out", duration: 1 },
    scrollTrigger: { trigger: final, start: "top 85%", end: "center 55%", scrub: 0.9 },
  });
  books.forEach((book, i) => {
    const side = i % 2 ? 1 : -1;
    build.from(
      book,
      {
        x: side * rand(260, 520),
        y: -rand(320, 560),
        z: rand(-300, 260),
        rotationX: rand(-80, 80),
        rotationY: rand(-160, 160),
        rotationZ: side * rand(20, 70),
        autoAlpha: 0,
        immediateRender: true,
      },
      i * 0.32,
    );
  });
  build.fromTo(stack, { rotationY: -58 }, { rotationY: -32, ease: "none", duration: build.duration() }, 0);
  build.fromTo(
    q("[data-final-title]"),
    { y: 40, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, ease: "power2.out", duration: 0.9 },
    "-=0.6",
  );

  // Responsive line splits: section headlines rise line by line out of a
  // mask as they scroll in. autoSplit re-splits when the width changes so
  // the lines always match what is on screen.
  const lineSplits = q("[data-lines]").map((el) =>
    SplitText.create(el, {
      type: "lines",
      mask: "lines",
      linesClass: "vx-line",
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 118,
          rotate: 2.5,
          transformOrigin: "0% 100%",
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 92%", end: "top 58%", scrub: 0.7 },
        }),
    }),
  );

  const stopRunning = runningText(q);
  const stopLoop = loopPanels(root);

  return () => {
    split.revert();
    lineSplits.forEach((s) => s.revert());
    stopRunning();
    stopLoop();
    journey.classList.remove("is-pinned");
  };
}

/** Running text: steady drift, boosted and steered by the scroll. */
function runningText(q: (selector: string) => HTMLElement[]) {
  const section = q("[data-running]")[0];
  const tracks = q("[data-marquee-track]");
  if (!section || tracks.length === 0) return () => {};
  const wrap = gsap.utils.wrap(-50, 0);
  const setters = tracks.map((t) => gsap.quickSetter(t, "xPercent"));
  const skew = gsap.quickTo(q("[data-marquee-skew]"), "skewX", { duration: 0.5, ease: "power3.out" });
  const state = { dir: 1, boost: 0 };
  let pos = 0;

  const tick = (_time: number, deltaMs: number) => {
    pos += (1 + state.boost) * state.dir * 0.0016 * deltaMs;
    setters.forEach((set, i) => set(i % 2 ? wrap(pos - 50) : wrap(-pos)));
  };
  gsap.ticker.add(tick);

  const trigger = ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => {
      const v = self.getVelocity();
      state.dir = self.direction;
      gsap.timeline({ overwrite: true })
        .to(state, { boost: Math.min(Math.abs(v) / 260, 7), duration: 0.15 })
        .to(state, { boost: 0, duration: 1.4, ease: "power2.out" });
      skew(gsap.utils.clamp(-10, 10, v / -180));
    },
    onLeave: () => skew(0),
    onLeaveBack: () => skew(0),
  });

  return () => {
    gsap.ticker.remove(tick);
    trigger.kill();
  };
}

/** Phones only: the six feature tiles become an endless draggable loop. */
function loopPanels(root: HTMLElement) {
  const mm = gsap.matchMedia();
  mm.add("(max-width: 767px)", () => {
    const strip = root.querySelector<HTMLElement>("[data-loop]");
    const panels = gsap.utils.toArray<HTMLElement>("[data-panel]", root);
    const dots = gsap.utils.toArray<HTMLButtonElement>("[data-loop-dot]", root);
    if (!strip || panels.length === 0) return;
    strip.scrollLeft = 0;
    strip.classList.add("is-looping");
    const loop = horizontalLoop(panels, {
      center: true,
      draggable: true,
      paused: true,
      paddingRight: 14,
      onChange: (_el, index) => dots.forEach((d, i) => (d.dataset.active = String(i === index))),
    });
    const onDot = dots.map((dot, i) => {
      const handler = () => loop.toIndex(i, { duration: 0.8, ease: "power3.inOut" });
      dot.addEventListener("click", handler);
      return () => dot.removeEventListener("click", handler);
    });
    return () => {
      onDot.forEach((off) => off());
      loop.cleanup();
      strip.classList.remove("is-looping");
    };
  });
  return () => mm.revert();
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { books } = useShowcaseBooks(12);
  useSmoothPage(rootRef, landingChoreography);

  // Catalog data changes heights slightly; re-measure scroll positions.
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [books.length]);

  // Footer links from other pages arrive as "/#section".
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const timer = window.setTimeout(() => scrollToId(id), 300);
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
    <div ref={rootRef} className="vx min-h-screen overflow-x-clip">
      <GlobalNav dock />
      <SmoothScroll>
        <main>
          <Hero />
          <Statement />
          <Numbers />
          <Journey />
          <RunningText />
          <Highlights />
          {!isNativeApp && <AndroidSection />}
          <FinalCTA />
        </main>
        <SiteFooter note="Data pada halaman ini diambil langsung dari katalog dan statistik publik VIREON. Tampilan perangkat adalah ilustrasi antarmuka." />
      </SmoothScroll>
    </div>
  );
}
