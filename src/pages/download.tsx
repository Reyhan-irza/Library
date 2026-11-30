import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  BookOpen,
  ChevronRight,
  Globe,
  Mail,
  MessageCircle,
  School,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  GITHUB_URL,
  GlobalNav,
  PORTFOLIO_URL,
  Phone,
  PhoneRequest,
  PhoneSearch,
  PhoneStatus,
  Reveal,
  SiteFooter,
  SmoothScroll,
  scrollToId,
  useShowcaseBooks,
  whatsappLink,
} from "@/components/vireon-showcase";
import { useSmoothPage } from "@/hooks/use-smooth-page";

const REPO = "Reyhan-irza/Library";
const RELEASES_URL = `https://github.com/${REPO}/releases`;

interface LatestApk {
  version: string;
  publishedAt: string;
  url: string;
  sizeBytes: number;
}

/**
 * Reads the newest GitHub release and picks its installable APK. Unsigned
 * release builds cannot be installed, so they are skipped.
 */
function useLatestApk() {
  return useQuery<LatestApk | null>({
    queryKey: ["latest-apk"],
    staleTime: 1000 * 60 * 10,
    retry: false,
    queryFn: async () => {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) return null;
      const release = (await res.json()) as {
        tag_name: string;
        published_at: string;
        assets: { name: string; size: number; browser_download_url: string }[];
      };
      const apk =
        release.assets.find((a) => a.name === "vireon-library.apk") ??
        release.assets.find((a) => a.name.endsWith(".apk") && !a.name.includes("unsigned"));
      if (!apk) return null;
      return {
        version: release.tag_name,
        publishedAt: release.published_at,
        url: apk.browser_download_url,
        sizeBytes: apk.size,
      };
    },
  });
}

function formatSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

const PREVIEWS = [
  { title: "Cari buku", body: "Seluruh katalog sekolah, lengkap dengan stok yang tersedia." },
  { title: "Ajukan pinjaman", body: "Isi nama, kelas, dan NIS. Tanpa antre di meja pustakawan." },
  { title: "Pantau status", body: "Satu kode untuk melihat permintaan dari awal sampai kembali." },
] as const;

const INSTALL_STEPS = [
  {
    title: "Unduh file APK",
    body: "Ketuk tombol unduh di halaman ini dari ponsel Android.",
  },
  {
    title: "Izinkan pemasangan",
    body: "Saat diminta, aktifkan “Izinkan dari sumber ini” untuk browser yang Anda pakai.",
  },
  {
    title: "Buka dan mulai",
    body: "Jelajahi katalog tanpa akun, atau masuk dengan akun pustakawan.",
  },
] as const;

const CONTACT_MESSAGE =
  "Halo Reyhan, saya tertarik dibuatkan sistem perpustakaan seperti VIREON untuk sekolah/komunitas saya.";

function DownloadHero() {
  const { data: apk, isLoading } = useLatestApk();
  const href = apk?.url ?? RELEASES_URL;

  return (
    <section className="vx-aurora bg-white pt-12">
      <div className="mx-auto max-w-[1024px] px-6 pb-20 pt-16 text-center sm:pb-28 sm:pt-24">
        <p className="vx-eyebrow inline-flex items-center gap-2">
          <Smartphone className="h-4 w-4" aria-hidden="true" /> VIREON untuk Android
        </p>
        <h1 className="vx-display mx-auto mt-3 max-w-[13ch]">
          Perpustakaan, <span className="vx-gradient-text">di saku.</span>
        </h1>
        <p className="vx-lead mx-auto mt-6 max-w-[36ch]">
          Katalog, permintaan pinjam, dan status peminjaman dalam satu aplikasi ringan untuk ponsel.
        </p>

        <div className="mt-9 flex flex-col items-center gap-3">
          <a
            href={href}
            className="vx-btn vx-btn-primary gap-2 px-7"
            data-testid="link-download-apk"
            {...(apk ? {} : { target: "_blank", rel: "noreferrer" })}
          >
            <ArrowDownToLine className="h-5 w-5" aria-hidden="true" />
            Unduh APK
          </a>
          <p className="text-[0.875rem] text-[#6e6e73]" aria-live="polite">
            {isLoading
              ? "Memeriksa versi terbaru…"
              : apk
                ? `Versi ${apk.version.replace(/^v\.?/i, "")} · ${formatSize(apk.sizeBytes)} · ${formatDate(apk.publishedAt)}`
                : "Buka halaman rilis untuk versi terbaru"}
            {" · Android 7.0 ke atas"}
          </p>
        </div>

        <div className="mx-auto mt-10 flex max-w-[640px] items-start gap-3 rounded-2xl bg-[#f5f5f7] px-5 py-4 text-left text-[0.9375rem] text-[#424245]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0a8a63]" aria-hidden="true" />
          <p>
            Aplikasi ini dibagikan langsung, tidak lewat Play Store. Android mungkin meminta izin sekali sebelum memasang
            — itu normal untuk aplikasi di luar toko.
          </p>
        </div>
      </div>
    </section>
  );
}

function Previews() {
  const { books } = useShowcaseBooks(6);
  const screens = [
    <PhoneSearch key="search" books={books} />,
    <PhoneRequest key="request" book={books[0] ?? null} />,
    <PhoneStatus key="status" />,
  ];

  return (
    <section className="vx-alt py-24 sm:py-32" aria-labelledby="preview-heading">
      <div className="mx-auto max-w-[1024px] px-6">
        <Reveal className="text-center">
          <p className="vx-eyebrow">Pratinjau</p>
          <h2 id="preview-heading" className="vx-headline mx-auto mt-2 max-w-[16ch]">
            Lihat dulu sebelum memasang.
          </h2>
        </Reveal>

        <div className="-mx-6 mt-14 flex snap-x snap-mandatory gap-8 overflow-x-auto px-6 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {PREVIEWS.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08} className="w-[72vw] max-w-[280px] shrink-0 snap-center sm:w-auto sm:max-w-none">
              <figure>
                <Phone className="mx-auto w-full max-w-[260px]">
                  <div className="absolute inset-0 bg-white" aria-hidden="true">
                    {screens[i]}
                  </div>
                </Phone>
                <figcaption className="mt-6 text-center">
                  <p className="text-[1.1875rem] font-semibold tracking-[-0.02em]">{item.title}</p>
                  <p className="vx-body mx-auto mt-1 max-w-[26ch] text-[0.9375rem]">{item.body}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-[0.8125rem] text-[#6e6e73]">
          Tampilan diisi dengan buku dari katalog publik saat ini.
        </p>
      </div>
    </section>
  );
}

function InstallSteps() {
  return (
    <section className="bg-white py-24 sm:py-32" aria-labelledby="install-heading">
      <div className="mx-auto max-w-[1024px] px-6">
        <Reveal>
          <h2 id="install-heading" className="vx-title max-w-[18ch]">Pasang dalam tiga langkah.</h2>
        </Reveal>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3">
          {INSTALL_STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.06}>
              <li className="border-t border-black/10 pt-6">
                <p className="font-mono text-[0.8125rem] text-[#0a8a63]">0{i + 1}</p>
                <p className="mt-2 text-[1.1875rem] font-semibold tracking-[-0.02em]">{step.title}</p>
                <p className="vx-body mt-2 text-[0.9375rem]">{step.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <p className="mt-12 text-[0.9375rem] text-[#6e6e73]">
          Tidak memakai Android?{" "}
          <Link href="/catalog" className="vx-link text-[0.9375rem]">
            Buka katalog di browser <ChevronRight className="h-4 w-4" />
          </Link>
        </p>
      </div>
    </section>
  );
}

function BuildForYou() {
  return (
    <section id="contact" className="vx-dark scroll-mt-12 py-24 sm:py-32" aria-labelledby="contact-heading">
      <div className="mx-auto max-w-[1024px] px-6">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <Reveal>
            <p className="vx-eyebrow inline-flex items-center gap-2">
              <School className="h-4 w-4" aria-hidden="true" /> Untuk sekolah & komunitas
            </p>
            <h2 id="contact-heading" className="vx-headline mt-3 max-w-[15ch]">
              Mau yang seperti ini untuk tempatmu?
            </h2>
            <p className="vx-lead mt-5 max-w-[40ch]">
              VIREON berawal dari proyek pribadi. Sistem serupa bisa dibuatkan untuk
              perpustakaan sekolah, taman baca, atau komunitasmu — lengkap dengan web dan aplikasi Android.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="space-y-3">
              <a
                href={whatsappLink(CONTACT_MESSAGE)}
                target="_blank"
                rel="noreferrer"
                className="vx-btn vx-btn-primary w-full gap-2"
                data-testid="link-contact-whatsapp"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Chat lewat WhatsApp
              </a>
              <a
                href={`mailto:irzanour@gmail.com?subject=${encodeURIComponent("Sistem perpustakaan seperti VIREON")}`}
                className="vx-btn vx-btn-secondary w-full gap-2"
              >
                <Mail className="h-5 w-5" aria-hidden="true" />
                Kirim email
              </a>
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3">
                <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className="vx-link">
                  <Globe className="mr-1 h-4 w-4" aria-hidden="true" /> Portofolio
                </a>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="vx-link">
                  <BookOpen className="mr-1 h-4 w-4" aria-hidden="true" /> Proyek lainnya
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function DownloadPage() {
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.remove("dark");
    const previousTitle = document.title;
    document.title = "Unduh VIREON untuk Android";
    return () => {
      if (wasDark) root.classList.add("dark");
      document.title = previousTitle;
    };
  }, []);

  const rootRef = useRef<HTMLDivElement>(null);
  useSmoothPage(rootRef);

  // Support /download#contact from other pages.
  useEffect(() => {
    if (window.location.hash !== "#contact") return;
    const timer = window.setTimeout(() => scrollToId("contact"), 300);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div ref={rootRef} className="vx min-h-screen overflow-x-clip">
      <GlobalNav />
      <SmoothScroll>
        <main>
          <DownloadHero />
          <Previews />
          <InstallSteps />
          <BuildForYou />
        </main>
        <SiteFooter />
      </SmoothScroll>
    </div>
  );
}
