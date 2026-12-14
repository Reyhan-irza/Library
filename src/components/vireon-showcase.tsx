import { Link } from "wouter";
import { ScrollSmoother } from "@/lib/gsap";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import VIREON_LOGO from "@/assets/logo";
import { LandingMobileMenu, MobileMenuMark } from "@/components/landing-mobile-menu";
import { LandingDock } from "@/components/landing-dock";
import { isNativeApp } from "@/lib/native";
import "@/pages/landing.css";
import { Check, Clock3, Github, Globe, Instagram, Mail, MessageCircle, Search } from "lucide-react";
import { usePublicCatalog } from "@/hooks/api";
import type { PublicCatalogBook } from "@/types";

/*
 * Pieces shared by the public landing and the download page: motion helpers,
 * generated cover art, phone mockups, contact links and the footer.
 */

export const NAV_HEIGHT = 48;

export function fmt(n: number): string {
  return n.toLocaleString("id-ID");
}

export function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const smoother = ScrollSmoother.get();
  if (smoother) {
    smoother.scrollTo(target, true, `top ${NAV_HEIGHT}px`);
    return;
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const top = target.getBoundingClientRect().top + window.scrollY - NAV_HEIGHT;
  window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

/**
 * A block that rises into view. The animation itself is applied by the
 * page's GSAP motion hook (`useSmoothPage`), so without motion it is static.
 */
export function Reveal({ children, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <div data-reveal className={className}>
      {children}
    </div>
  );
}

/**
 * Smooth-scroll container. Fixed elements (the nav) must render outside it.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <div id="smooth-wrapper">
      <div id="smooth-content">{children}</div>
    </div>
  );
}

/** Shared catalog sample used by every product visual on the page. */
export function useShowcaseBooks(limit = 12) {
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

export function CoverArt({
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
  // A cover link that no longer loads falls back to the typographic cover
  // instead of showing the browser's broken-image icon.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (book?.coverUrl && failedUrl !== book.coverUrl) {
    const url = book.coverUrl;
    return (
      <div className={`vx-cover ${className}`} style={{ background: bg }}>
        <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} />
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


// ─── People ──────────────────────────────────────────────────────────────────
// Hand-drawn people from Open Peeps (CC0, Pablo Stanley), pre-rendered to SVG
// by scripts/render-peeps.cjs so the page ships small static files.

export type PersonName =
  | "student-hijab-standing"
  | "student-sitting"
  | "student-phone"
  | "student-reading"
  | "student-pointing"
  | "librarian";

export function Person({
  name,
  className = "",
  eager = false,
  ...rest
}: { name: PersonName; className?: string; eager?: boolean } & React.HTMLAttributes<HTMLImageElement>) {
  return (
    <img
      src={`/illustrations/${name}.svg`}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`pointer-events-none select-none ${className}`}
      {...rest}
    />
  );
}

// ─── Phone screens ───────────────────────────────────────────────────────────

export function PhoneSearch({ books }: { books: PublicCatalogBook[] }) {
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

export function PhoneRequest({ book }: { book: PublicCatalogBook | null }) {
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

export function PhoneStatus() {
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

export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`vx-phone ${className}`}>
      <div className="vx-phone-screen text-[clamp(9px,1.25vw,14px)]">
        <div className="vx-phone-notch" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}


// ─── Global nav ──────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: "Cara kerja", id: "how" },
  { label: "Fitur", id: "features" },
  { label: "Tentang", id: "about" },
] as const;

export function GlobalNav({ dock = false }: { dock?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [overDark, setOverDark] = useState(false);

  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    let travel = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      // Direction-aware: slide away while reading down, come back the moment
      // the visitor scrolls up. A little travel is needed either way so a
      // trackpad wobble doesn't make the bar flicker.
      const delta = y - lastY;
      lastY = y;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (y < 120) setHidden(false);
      else if (travel > 36) setHidden(true);
      else if (travel < -18) setHidden(false);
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
    // Section links only exist on the landing page; elsewhere, go there first.
    if (!document.getElementById(id)) {
      window.location.assign(`/#${id}`);
      return;
    }
    window.setTimeout(() => scrollToId(id), 80);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <header
        className="vx-nav fixed inset-x-0 top-0 z-50"
        data-scrolled={scrolled}
        data-hidden={hidden && !menuOpen}
        onFocusCapture={() => setHidden(false)}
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
            {!isNativeApp && <Link href="/download" className="vx-nav-link">Android</Link>}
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
      {dock && <LandingDock menuOpen={menuOpen} />}
    </>
  );
}

// ─── Contact ─────────────────────────────────────────────────────────────────

export const PORTFOLIO_URL = "https://www.vierlykirk.my.id";
export const GITHUB_URL = "https://github.com/Reyhan-irza";
export const WHATSAPP_NUMBER = "6281385242876";

/** WhatsApp deep link with an optional prefilled message. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const CONTACTS = [
  { href: whatsappLink(), label: "WhatsApp", icon: MessageCircle },
  { href: "https://instagram.com/irzalvano_", label: "Instagram @irzalvano_", icon: Instagram },
  { href: "mailto:irzanour@gmail.com", label: "Email irzanour@gmail.com", icon: Mail },
  { href: GITHUB_URL, label: "GitHub Reyhan Irza", icon: Github },
  { href: PORTFOLIO_URL, label: "Portofolio Reyhan Irza", icon: Globe },
] as const;

export function ContactIcons({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {CONTACTS.map(({ href, label, icon: Icon }) => (
        <a
          key={label}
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
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

const FOOTER_COLUMNS = [
  {
    title: "Jelajahi",
    links: [
      { label: "Katalog", href: "/catalog" },
      { label: "Cek status permintaan", href: "/request-status" },
      { label: "Unduh aplikasi Android", href: "/download" },
      { label: "Masuk", href: "/login" },
    ],
  },
  {
    title: "Produk",
    links: [
      { label: "Cara kerja", href: "/#how" },
      { label: "Fitur", href: "/#features" },
      { label: "Tentang", href: "/#about" },
      { label: "Buat untuk sekolahmu", href: "/download#contact" },
    ],
  },
];

export function SiteFooter({ note }: { note?: string }) {
  const year = new Date().getFullYear();

  return (
    <footer className="vx-footer">
      <div className="mx-auto max-w-[1024px] px-6 py-10">
        {note && <p className="border-b border-black/10 pb-4">{note}</p>}

        <div className="grid grid-cols-2 gap-8 py-8 sm:grid-cols-4">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="mb-2.5 font-semibold text-[#1d1d1f]">{col.title}</h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.includes("#") ? (
                      <a href={link.href}>{link.label}</a>
                    ) : (
                      <Link href={link.href}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-2">
            <h3 className="mb-2.5 font-semibold text-[#1d1d1f]">Kerja sama &amp; feedback</h3>
            <p className="max-w-[38ch]">
              Ingin sistem serupa untuk sekolah atau komunitasmu, atau punya ide dan pertanyaan? Hubungi saja.
            </p>
            <ContactIcons className="mt-3" />
            <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className="mt-3 inline-block">
              Lihat portofolio →
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-black/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p>Hak cipta &copy; {year} VIREON Library. Dibuat untuk ruang baca yang terus tumbuh.</p>
          <p>
            Dirancang dan dikembangkan oleh{" "}
            <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#1d1d1f]">
              Reyhan Irza
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
