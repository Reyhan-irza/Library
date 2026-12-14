import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Link } from "wouter";
import {
  BookOpen, Users, ArrowLeftRight, CheckCircle2, AlertTriangle, Wallet,
  Clock, ArrowUpRight, ClipboardCheck, PenLine, BookPlus,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  type TooltipProps,
} from "recharts";
import {
  useGetDashboardStats,
  useGetDashboardChart,
  useGetRecentActivities,
  useGetTopBooks,
  useListBorrowings,
} from "@/hooks/api";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { GlassAmbient, GlassSurface } from "@/components/glass-surface";
import { BookCover } from "@/components/book-cover";

const spring = { type: "spring" as const, stiffness: 260, damping: 26 };
const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: spring } };

const ORBS = [
  { color: "hsl(161 55% 62%)", className: "left-[14%] top-[-12%] h-[440px] w-[440px]" },
  { color: "hsl(42 90% 72%)", className: "right-[-6%] top-[22%] h-[380px] w-[380px]" },
  { color: "hsl(205 85% 74%)", className: "bottom-[-14%] left-[38%] h-[420px] w-[420px]" },
];

/* ── Count-up ───────────────────────────────────────────────────────────── */
function useCountUp(target: number) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(undefined);
  useEffect(() => {
    if (!target || reduce) { setDisplay(target); return; }
    let start: number | null = null;
    const duration = 1100;
    const tick = (ts: number) => {
      if (start === null) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      setDisplay(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [target, reduce]);
  return display;
}

function CountUp({ value, format }: { value: number; format?: (n: number) => string }) {
  const animated = useCountUp(value);
  return <>{format ? format(animated) : animated.toLocaleString("id-ID")}</>;
}

/* ── Stat tile ──────────────────────────────────────────────────────────── */
function StatTile({
  href, icon: Icon, label, value, format, tone, note, alert = false, className, children,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  value: number;
  format?: (n: number) => string;
  tone: string;
  note?: string;
  alert?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <motion.div variants={item} className={cn("min-w-0", className)}>
      <Link
        href={href}
        className="group block h-full rounded-[22px] outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <GlassSurface
          tilt={5}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.98 }}
          transition={spring}
          className={cn(
            "flex h-full flex-col p-4 sm:p-5",
            alert && "ring-1 ring-rose-400/40 dark:ring-rose-400/30",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", tone)}>
              <Icon size={17} />
            </span>
            <ArrowUpRight
              size={16}
              className="-translate-x-1 translate-y-1 text-muted-foreground opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
            />
          </div>
          <p className="mt-5 truncate font-heading text-[26px] font-bold leading-none tracking-[-0.03em] text-foreground tabular-nums sm:text-[28px]">
            <CountUp value={value} format={format} />
          </p>
          <p className="mt-1.5 text-xs font-medium text-muted-foreground">{label}</p>
          {note && (
            <p className={cn("mt-1 text-[11px]", alert ? "font-semibold text-rose-600 dark:text-rose-400" : "text-muted-foreground/80")}>
              {note}
            </p>
          )}
          {children}
        </GlassSurface>
      </Link>
    </motion.div>
  );
}

function Meter({ value }: { value: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/[0.07]">
      <motion.div
        className="h-full rounded-full bg-emerald-500"
        initial={{ width: 0 }}
        animate={{ width: inView ? `${Math.min(100, Math.max(0, value))}%` : 0 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      />
    </div>
  );
}

/* ── Quick actions ──────────────────────────────────────────────────────── */
function QuickActions({ pending }: { pending: number }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const actions = [
    { key: "review", href: "/borrowings", label: "Tinjau request", icon: ClipboardCheck, count: pending },
    { key: "input", href: "/borrowings", label: "Input peminjaman", icon: PenLine, count: 0 },
    { key: "book", href: "/books", label: "Tambah buku", icon: BookPlus, count: 0 },
  ];
  return (
    <div className="lg-scroll-x -mx-1 overflow-x-auto px-1 py-1">
      <GlassSurface
        spotlight={false}
        className="inline-flex gap-1 p-1 [--lg-radius:9999px]"
        onPointerLeave={() => setHovered(null)}
      >
        {actions.map(({ key, href, label, icon: Icon, count }) => (
          <Link
            key={key}
            href={href}
            onPointerEnter={() => setHovered(key)}
            onFocus={() => setHovered(key)}
            onBlur={() => setHovered(null)}
            className="relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-foreground outline-none"
          >
            {hovered === key && (
              <motion.span
                layoutId="dash-action-hover"
                className="absolute inset-0 rounded-full bg-primary/12 dark:bg-white/10"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <Icon size={15} className="relative text-primary" />
            <span className="relative whitespace-nowrap">{label}</span>
            {count > 0 && (
              <span className="relative rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-foreground tabular-nums">
                {count}
              </span>
            )}
          </Link>
        ))}
      </GlassSurface>
    </div>
  );
}

/* ── Chart ──────────────────────────────────────────────────────────────── */
const SERIES = [
  { key: "borrowed", label: "Dipinjam", color: "hsl(161 52% 36%)" },
  { key: "returned", label: "Dikembalikan", color: "hsl(205 70% 52%)" },
] as const;

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="lg-surface min-w-[150px] px-3 py-2.5 text-xs [--lg-radius:14px]">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} className="flex items-center justify-between gap-4 text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ background: entry.color }} />
            {entry.name}
          </span>
          <span className="font-semibold text-foreground tabular-nums">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

function TrendChart({ data }: { data: { month: string; borrowed: number; returned: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const total = data.reduce((sum, row) => sum + row.borrowed, 0);

  return (
    <GlassSurface
      variants={item}
      className="flex min-w-0 flex-col p-5 lg:col-span-2"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-sm font-bold text-foreground">Tren peminjaman</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {total.toLocaleString("id-ID")} peminjaman dalam 6 bulan terakhir
          </p>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Tampilkan data">
          {SERIES.map((series) => {
            const off = hidden[series.key];
            return (
              <button
                key={series.key}
                type="button"
                aria-pressed={!off}
                onClick={() => setHidden((current) => ({ ...current, [series.key]: !current[series.key] }))}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition",
                  off
                    ? "border-border/60 text-muted-foreground/60"
                    : "border-white/60 bg-white/50 text-foreground shadow-sm dark:border-white/10 dark:bg-white/10",
                )}
              >
                <span
                  className="h-0.5 w-3.5 rounded-full transition-opacity"
                  style={{ background: series.color, opacity: off ? 0.3 : 1 }}
                />
                {series.label}
              </button>
            );
          })}
        </div>
      </div>
      <div ref={ref} className="mt-5 h-[240px] min-h-[240px] flex-1">
        {inView && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <defs>
                {SERIES.map((series) => (
                  <linearGradient key={series.key} id={`dash-${series.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={series.color} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={series.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.6} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: "hsl(var(--muted-foreground))", strokeOpacity: 0.35, strokeDasharray: "4 4" }}
              />
              {SERIES.map((series) => (
                <Area
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.label}
                  hide={hidden[series.key]}
                  stroke={series.color}
                  strokeWidth={2.25}
                  fill={`url(#dash-${series.key})`}
                  dot={false}
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: "#fff", fill: series.color }}
                  animationDuration={1100}
                  animationEasing="ease-out"
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </GlassSurface>
  );
}

/* ── Top books ──────────────────────────────────────────────────────────── */
function TopBooks({ books }: { books: { id: number; title: string; author: string; coverUrl?: string | null; borrowCount: number }[] }) {
  const max = Math.max(1, ...books.map((book) => book.borrowCount));
  return (
    <GlassSurface variants={item} className="min-w-0 p-5">
      <h2 className="font-heading text-sm font-bold text-foreground">Buku terpopuler</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Paling sering dipinjam</p>
      <ol className="mt-4 space-y-1">
        {books.map((book, index) => (
          <motion.li
            key={book.id}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ ...spring, delay: index * 0.05 }}
            className="group -mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-white/45 dark:hover:bg-white/5"
          >
            <span className="w-4 text-right text-xs font-bold text-muted-foreground/60 tabular-nums">{index + 1}</span>
            <BookCover
              title={book.title}
              author={book.author}
              coverUrl={book.coverUrl}
              compact
              className="h-12 w-[34px] shrink-0 rounded-[5px] shadow-[0_6px_14px_-6px_rgb(15_23_42/0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:-rotate-3"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{book.title}</p>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-foreground/[0.06]">
                <motion.div
                  className="h-full rounded-full bg-primary/70"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(book.borrowCount / max) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 + index * 0.05 }}
                />
              </div>
            </div>
            <span className="text-xs font-bold text-primary tabular-nums">{book.borrowCount}×</span>
          </motion.li>
        ))}
        {!books.length && <li className="py-6 text-center text-xs text-muted-foreground">Belum ada data</li>}
      </ol>
    </GlassSurface>
  );
}

/* ── Activity ───────────────────────────────────────────────────────────── */
function Activity({ activities }: { activities: { id: number; description: string; createdAt: string }[] }) {
  return (
    <GlassSurface variants={item} className="min-w-0 p-5">
      <h2 className="font-heading text-sm font-bold text-foreground">Aktivitas terkini</h2>
      <ol className="relative mt-4 lg:columns-2 lg:gap-10">
        {activities.length > 1 && (
          <motion.span
            aria-hidden="true"
            className="absolute bottom-4 left-[13px] top-4 w-px origin-top bg-border lg:hidden"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
        {activities.map((activity, index) => (
          <motion.li
            key={activity.id}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ ...spring, delay: index * 0.04 }}
            className="relative flex break-inside-avoid items-start gap-3 py-2"
          >
            <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-primary shadow-sm ring-1 ring-border/60 dark:bg-white/10">
              <Clock size={12} />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-xs text-foreground">{activity.description}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateTime(activity.createdAt)}</p>
            </div>
          </motion.li>
        ))}
        {!activities.length && <li className="py-6 text-center text-xs text-muted-foreground">Belum ada aktivitas</li>}
      </ol>
    </GlassSurface>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const { data: stats } = useGetDashboardStats();
  const { data: chart } = useGetDashboardChart();
  const { data: activities } = useGetRecentActivities();
  const { data: topBooks } = useGetTopBooks();
  const { data: borrowings = [] } = useListBorrowings();

  const pending = borrowings.filter((borrowing) => borrowing.status === "pending").length;
  const totalBooks = stats?.totalBooks ?? 0;
  const available = stats?.totalAvailable ?? 0;
  const overdue = stats?.overdueCount ?? 0;
  const availablePct = totalBooks ? Math.round((available / totalBooks) * 100) : 0;

  return (
    <div className="app-page relative isolate space-y-6">
      <GlassAmbient orbs={ORBS} fixed />

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h1 className="vireon-page-title">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ringkasan yang membantu tim perpustakaan melihat apa yang perlu ditindaklanjuti.
          </p>
        </div>
        <QuickActions pending={pending} />
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4"
      >
        <StatTile href="/books" icon={BookOpen} label="Judul buku" value={totalBooks}
          tone="bg-primary/12 text-primary" />
        <StatTile href="/members" icon={Users} label="Anggota" value={stats?.totalMembers ?? 0}
          tone="bg-sky-500/12 text-sky-600 dark:text-sky-400" />
        <StatTile href="/borrowings" icon={ArrowLeftRight} label="Sedang dipinjam" value={stats?.totalBorrowed ?? 0}
          tone="bg-amber-500/14 text-amber-600 dark:text-amber-400" />
        <StatTile href="/books" icon={CheckCircle2} label="Ada di rak" value={available}
          tone="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
          note={totalBooks ? `${availablePct}% dari semua judul` : undefined}>
          {totalBooks > 0 && <Meter value={availablePct} />}
        </StatTile>
        <StatTile href="/borrowings" icon={AlertTriangle} label="Terlambat" value={overdue}
          tone="bg-rose-500/12 text-rose-600 dark:text-rose-400"
          alert={overdue > 0} note={overdue > 0 ? "Perlu dihubungi" : "Semua tepat waktu"} />
        <StatTile href="/borrowings" icon={ClipboardCheck} label="Menunggu persetujuan" value={pending}
          tone="bg-violet-500/12 text-violet-600 dark:text-violet-400"
          note={pending > 0 ? "Belum ditinjau" : undefined} />
        <StatTile href="/reports" icon={Wallet} label="Total denda" value={stats?.totalFine ?? 0}
          format={formatCurrency} className="col-span-2"
          tone="bg-orange-500/12 text-orange-600 dark:text-orange-400"
          note="Dari peminjaman yang terlambat" />
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-40px" }}
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <TrendChart data={chart ?? []} />
        <TopBooks books={topBooks ?? []} />
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-40px" }}
      >
        <Activity activities={activities ?? []} />
      </motion.div>
    </div>
  );
}
