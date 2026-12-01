import { Link } from "wouter";
import { useEffect, useRef } from "react";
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
        <p className="vx-eyebrow mb-6">Bukan sekadar daftar buku</p>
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
            <Reveal key={label} className="border-t border-white/15 pt-6">
              <p
                className="vx-gradient-text text-[clamp(3.5rem,9vw,6rem)] font-bold leading-none tracking-[-0.05em] tabular-nums"
                data-testid={`text-landing-stat-value-${i}`}
              >
                <CountUp value={value} loading={isLoading} />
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
    body: "Dari menunggu persetujuan sampai buku kembali ke rak — cek statusnya kapan saja dengan kode permintaan.",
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
                    0{i + 1} — {step.kicker}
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
              <div className="relative -mb-8 mt-auto flex justify-center pt-6 sm:-mb-10">
                <div className="absolute bottom-0 left-1/2 aspect-square w-40 -translate-x-1/2 translate-y-1/3 rounded-full bg-[#ff9f6e]/20" />
                <Person name="librarian" className="relative h-40 w-auto" />
              </div>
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

function FinalCTA() {
  return (
    <section data-final className="vx-aurora vx-wash-bottom py-28 text-center sm:py-40">
      <div className="mx-auto max-w-[900px] px-6">
        <div className="flex justify-center -space-x-5" aria-hidden="true">
          {(
            [
              ["student-pointing", "#d7f5e8"],
              ["librarian", "#ffe3cc"],
              ["student-phone", "#dbe7ff"],
            ] as const
          ).map(([name, tint], i) => (
            <div
              key={name}
              data-final-peep
              className="flex h-24 w-24 items-end justify-center overflow-hidden rounded-full ring-4 ring-white sm:h-28 sm:w-28"
              style={{ background: tint, zIndex: i === 1 ? 2 : 1 }}
            >
              <Person name={name} className="h-[88%] w-auto translate-y-[4%]" />
            </div>
          ))}
        </div>
        <h2 data-final-title className="vx-headline mx-auto mt-6 max-w-[14ch]">Mulai dari satu buku.</h2>
        <Reveal>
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
  // mask, the laptop lid swings most of the way open, people step in.
  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .from(q("[data-hero-line]"), { yPercent: 110, duration: 1.4, stagger: 0.12 })
    .from(q("[data-hero-intro]"), { autoAlpha: 0, y: 24, duration: 1.1, stagger: 0.08 }, "<0.15")
    .from(device, { autoAlpha: 0, y: 140, duration: 1.6 }, "<0.1")
    .fromTo(lid, { rotateX: -100 }, { rotateX: -72, duration: 1.9, ease: "power3.out" }, "<0.25")
    .from(q("[data-peep]"), { autoAlpha: 0, y: 30, duration: 1.1, stagger: 0.15 }, "-=1.2");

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
    filter: "brightness(0.75)",
    ease: "none",
    scrollTrigger: { trigger: hero, start: "55% top", end: "bottom top", scrub: true },
  });

  // Statement: pin the chapter; each word lifts and lights up in turn.
  const statementText = q("[data-statement-text]")[0];
  const split = SplitText.create(statementText, { type: "words" });
  gsap
    .timeline({
      scrollTrigger: { trigger: q("[data-statement]")[0], start: "top top", end: "+=150%", pin: true, scrub: 0.6 },
    })
    .fromTo(split.words, { opacity: 0.12, y: 14 }, { opacity: 1, y: 0, stagger: 0.1, ease: "power1.out" });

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

  // Closing: headline grows into place, the three people rise one after
  // another at the pace of the scroll.
  const final = q("[data-final]")[0];
  gsap.fromTo(
    q("[data-final-title]"),
    { scale: 0.72, autoAlpha: 0.1 },
    { scale: 1, autoAlpha: 1, ease: "none", scrollTrigger: { trigger: final, start: "top 85%", end: "center 55%", scrub: 0.8 } },
  );
  gsap.fromTo(
    q("[data-final-peep]"),
    { y: 90, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, stagger: 0.25, ease: "power2.out", scrollTrigger: { trigger: final, start: "top 80%", end: "center 60%", scrub: 0.8 } },
  );

  return () => {
    split.revert();
    journey.classList.remove("is-pinned");
  };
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
      <GlobalNav />
      <SmoothScroll>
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
      </SmoothScroll>
    </div>
  );
}
