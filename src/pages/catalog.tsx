import { isNativeApp } from "@/lib/native";
import VIREON_LOGO from "@/assets/logo";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, BookOpen, CheckCircle2, Loader2, Search, X } from "lucide-react";
import { toast } from "sonner";
import {
  usePublicCatalog,
  useSubmitPublicBorrowRequest,
} from "@/hooks/api";
import type { PublicCatalogBook, PublicBorrowRequestInput } from "@/types";
import AppModal from "@/components/ui/app-modal";
import { GlassAmbient, GlassSurface } from "@/components/glass-surface";
import { BookCover, coverPalette } from "@/components/book-cover";
import { cn } from "@/lib/utils";

const typeOptions = [
  { value: "PERSONAL", label: "Peminjaman Pribadi" },
  { value: "CLASS_REPRESENTATIVE", label: "Perwakilan Kelas" },
] as const;

type CatalogCategory = { id: number; name: string };

const ORBS = [
  { color: "hsl(158 55% 70%)", className: "-left-32 top-10 h-[460px] w-[460px]" },
  { color: "hsl(40 92% 76%)", className: "right-[-10%] top-[28%] h-[420px] w-[420px]" },
  { color: "hsl(200 85% 80%)", className: "left-[25%] top-[60%] h-[380px] w-[380px]" },
];

const cardSpring = { type: "spring" as const, stiffness: 300, damping: 30 };

function availabilityLabel(book: PublicCatalogBook) {
  return book.availabilityStatus === "AVAILABLE"
    ? `${book.availableCopies} tersedia`
    : "Stok sedang habis";
}

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/** Segmented control with a glass pill that slides to the active option. */
function Segmented<T extends string | number | null>({
  id,
  options,
  value,
  onChange,
  label,
  className,
}: {
  id: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex gap-1", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
              active ? "text-white" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {active && (
              <motion.span
                layoutId={`${id}-pill`}
                className="absolute inset-0 rounded-full bg-emerald-800 shadow-[0_6px_16px_-6px_rgb(6_78_59/0.6),inset_0_1px_0_rgb(255_255_255/0.25)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative whitespace-nowrap">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function CoverStage({ book }: { book: PublicCatalogBook }) {
  const [imageOk, setImageOk] = useState(false);
  const [bg] = coverPalette(book.title);
  return (
    <div
      className="relative flex h-44 items-center sm:h-52 justify-center overflow-hidden rounded-[16px]"
      style={{ background: `linear-gradient(160deg, ${bg}33, ${bg}14)` }}
    >
      {book.coverUrl && imageOk && (
        <img
          src={book.coverUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl saturate-150"
        />
      )}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white/50 to-transparent" />
      <BookCover
        title={book.title}
        author={book.author}
        coverUrl={book.coverUrl}
        onImageState={setImageOk}
        className="relative h-[80%] aspect-[2/3] rounded-[6px] shadow-[0_18px_30px_-14px_rgb(15_23_42/0.6),0_2px_4px_rgb(15_23_42/0.2)] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-2 group-hover:-rotate-2 group-hover:scale-[1.03]"
      />
    </div>
  );
}

function BookCard({ book, onRequest }: { book: PublicCatalogBook; onRequest: () => void }) {
  const available = book.availabilityStatus === "AVAILABLE";
  return (
    <GlassSurface tilt={4} className="group flex h-full flex-col p-2.5">
      <CoverStage book={book} />
      <div className="flex flex-1 flex-col px-2.5 pb-2 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-900">{book.title}</h2>
            <p className="mt-0.5 truncate text-sm text-slate-500">{book.author}</p>
          </div>
          <span className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
            available ? "bg-emerald-600/10 text-emerald-800" : "bg-slate-900/5 text-slate-500",
          )}>
            {availabilityLabel(book)}
          </span>
        </div>
        <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-relaxed text-slate-500">
          {book.description || "Detail koleksi tersedia setelah buku dibuka."}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="truncate text-[11px] font-medium text-slate-400">{book.categoryName || "Tanpa kategori"}</span>
          <button
            type="button"
            onClick={onRequest}
            disabled={!available}
            className="shrink-0 rounded-full bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-[0_8px_18px_-8px_rgb(6_78_59/0.7),inset_0_1px_0_rgb(255_255_255/0.2)] transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            Ajukan Peminjaman
          </button>
        </div>
      </div>
    </GlassSurface>
  );
}

export default function CatalogPage() {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const search = useDebounced(query, 250);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedBook, setSelectedBook] = useState<PublicCatalogBook | null>(null);
  const [requestResult, setRequestResult] = useState<string | null>(null);
  const { data: books = [], isLoading, isError, refetch, isFetching } = usePublicCatalog(search, categoryId, availableOnly);
  const submitRequest = useSubmitPublicBorrowRequest();

  // Categories come from the books that were loaded. Keep the ones already seen
  // so the list does not shrink to a single chip once a category is picked.
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  useEffect(() => {
    setCategories((current) => {
      const byId = new Map(current.map((category) => [category.id, category]));
      let changed = false;
      books.forEach((book) => {
        if (book.categoryId && book.categoryName && !byId.has(book.categoryId)) {
          byId.set(book.categoryId, { id: book.categoryId, name: book.categoryName });
          changed = true;
        }
      });
      return changed ? Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name)) : current;
    });
  }, [books]);

  function handleSubmit(input: PublicBorrowRequestInput) {
    submitRequest.mutate(input, {
      onSuccess: (result) => {
        setRequestResult(result.requestCode);
        setSelectedBook(null);
      },
      onError: (error: any) => toast.error(error?.message ?? "Request tidak dapat dikirim"),
    });
  }

  return (
    <main className="vireon-public-catalog relative isolate min-h-screen overflow-x-clip bg-[#fbfaf6] text-slate-900">
      <GlassAmbient orbs={ORBS} />

      <header className="sticky top-0 z-30 border-b border-white/60 bg-white/55 shadow-[0_1px_0_rgb(15_23_42/0.04)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {isNativeApp ? (
            <span className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">
              <img src={VIREON_LOGO} alt="" className="h-7 w-7 rounded-[8px]" /> VIREON
            </span>
          ) : (
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-emerald-700">
              <ArrowLeft className="h-4 w-4" /> VIREON Library
            </Link>
          )}
          {!isNativeApp && (
            <Link href="/request-status" className="rounded-full px-3 py-1.5 text-sm font-semibold text-emerald-800 transition hover:bg-white/70">
              Cek Status Peminjaman
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 max-w-2xl"
        >
          <h1 className="font-editorial text-4xl font-medium tracking-[-0.04em] text-slate-950 sm:text-5xl">
            Temukan buku untuk ruang belajarmu.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 sm:text-base">
            Jelajahi koleksi yang tersedia dan ajukan peminjaman tanpa membuat akun.
            Admin akan meninjau request sebelum buku dipinjam.
          </p>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 mb-7 md:sticky md:top-20"
        >
          <GlassSurface spotlight={false} className="p-2.5 [--lg-radius:24px]">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <label className="relative block flex-1">
                <span className="sr-only">Cari buku</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari judul, pengarang, ISBN, atau kode buku"
                  className="h-11 w-full rounded-full border border-white/70 bg-white/60 pl-10 pr-10 text-sm shadow-[inset_0_1px_2px_rgb(15_23_42/0.06)] outline-none transition placeholder:text-slate-400 focus:border-emerald-400/70 focus:bg-white/90 focus:ring-4 focus:ring-emerald-500/10"
                />
                <AnimatePresence>
                  {query && (
                    <motion.button
                      type="button"
                      aria-label="Hapus pencarian"
                      onClick={() => setQuery("")}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-900/5 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </label>
              <Segmented<"all" | "yes">
                id="catalog-availability"
                label="Status buku"
                value={availableOnly ? "yes" : "all"}
                onChange={(value) => setAvailableOnly(value === "yes")}
                options={[{ value: "all", label: "Semua status" }, { value: "yes", label: "Tersedia saja" }]}
                className="self-start rounded-full bg-slate-900/[0.04] p-1 sm:self-auto"
              />
            </div>
            {categories.length > 0 && (
              <div className="lg-scroll-x -mx-2.5 mt-2 overflow-x-auto px-2.5">
                <Segmented<number | null>
                  id="catalog-category"
                  label="Kategori"
                  value={categoryId}
                  onChange={setCategoryId}
                  options={[{ value: null, label: "Semua kategori" }, ...categories.map((category) => ({ value: category.id, label: category.name }))]}
                />
              </div>
            )}
          </GlassSurface>
        </motion.div>

        <AnimatePresence>
          {requestResult && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-7"
            >
              <GlassSurface spotlight={false} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-sm font-bold text-emerald-900">Request berhasil dikirim.</p>
                    <p className="mt-0.5 text-sm text-emerald-800">Simpan kode ini untuk memeriksa status peminjaman:</p>
                    <p className="mt-2 font-mono text-lg font-extrabold tracking-wider text-emerald-900">{requestResult}</p>
                  </div>
                </div>
                <Link href="/request-status" className="inline-flex shrink-0 items-center justify-center rounded-full bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">
                  Cek status
                </Link>
              </GlassSurface>
            </motion.div>
          )}
        </AnimatePresence>

        {isError && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-5 text-sm text-rose-700">
            <span>Katalog belum bisa dimuat. Periksa koneksi internet, lalu coba lagi.</span>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-rose-700 shadow-sm hover:bg-rose-100 disabled:opacity-50"
            >
              {isFetching ? "Memuat…" : "Coba lagi"}
            </button>
          </div>
        )}

        {!isLoading && !isError && (
          <p className="mb-4 flex items-center gap-2 text-xs font-medium text-slate-500" aria-live="polite">
            {books.length.toLocaleString("id-ID")} buku
            {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
          </p>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="lg-surface lg-shimmer h-[360px] p-2.5">
                <div className="h-52 rounded-[16px] bg-slate-900/[0.05]" />
                <div className="mt-5 h-4 w-2/3 rounded-full bg-slate-900/[0.06]" />
                <div className="mt-2 h-3 w-1/3 rounded-full bg-slate-900/[0.05]" />
              </div>
            ))}
          </div>
        ) : !books.length && !isError ? (
          <GlassSurface spotlight={false} className="p-12 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">Buku tidak ditemukan</p>
            <p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter yang digunakan.</p>
          </GlassSurface>
        ) : (
          <motion.div layout={!reduce} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={!reduce}>
              {books.map((book, index) => (
                <motion.article
                  key={book.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                  transition={{ ...cardSpring, delay: Math.min(index, 8) * 0.035 }}
                >
                  <BookCard book={book} onRequest={() => setSelectedBook(book)} />
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <AppModal
        open={!!selectedBook}
        onClose={() => { if (!submitRequest.isPending) setSelectedBook(null); }}
        title="Ajukan Peminjaman"
        scrollable
      >
        {selectedBook && (
          <PublicRequestForm
            book={selectedBook}
            loading={submitRequest.isPending}
            onCancel={() => setSelectedBook(null)}
            onSubmit={handleSubmit}
          />
        )}
      </AppModal>
    </main>
  );
}

function PublicRequestForm({
  book,
  loading,
  onCancel,
  onSubmit,
}: {
  book: PublicCatalogBook;
  loading: boolean;
  onCancel: () => void;
  onSubmit: (input: PublicBorrowRequestInput) => void;
}) {
  const [form, setForm] = useState({
    borrowingType: "PERSONAL" as PublicBorrowRequestInput["borrowingType"],
    requesterName: "",
    requesterClass: "",
    requesterStudentId: "",
    requesterContact: "",
    quantity: "1",
    notes: "",
  });

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          bookId: book.id,
          quantity: Math.max(1, Number(form.quantity)),
          borrowingType: form.borrowingType,
          requesterName: form.requesterName.trim(),
          requesterClass: form.requesterClass.trim(),
          requesterStudentId: form.requesterStudentId.trim(),
          requesterContact: form.requesterContact.trim(),
          notes: form.notes.trim(),
        });
      }}
      className="space-y-5"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary/10 p-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <BookOpen className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">{book.title}</p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {book.availableCopies} eksemplar tersedia · {book.author}
          </p>
        </div>
      </div>
      <fieldset>
        <legend className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Jenis peminjaman</legend>
        <p className="mt-1 text-xs text-foreground/60">Pilih penggunaan buku untuk request ini.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {typeOptions.map((option) => (
            <label key={option.value} className={`cursor-pointer rounded-2xl border p-3.5 text-sm transition ${
              form.borrowingType === option.value
                ? "border-primary/60 bg-primary/12 text-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]"
                : "border-border bg-background/25 text-foreground/75 hover:border-primary/35 hover:bg-primary/5"
            }`}>
              <input
                type="radio"
                name="borrowingType"
                value={option.value}
                checked={form.borrowingType === option.value}
                onChange={(event) => update("borrowingType", event.target.value)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-2 font-semibold">
                {option.label}
                <span className={`h-2 w-2 rounded-full transition ${form.borrowingType === option.value ? "bg-primary" : "bg-muted-foreground/30"}`} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama lengkap *" value={form.requesterName} onChange={(value) => update("requesterName", value)} required />
        <Field label="Kelas *" value={form.requesterClass} onChange={(value) => update("requesterClass", value)} required />
        <Field label="NIS/NISN *" value={form.requesterStudentId} onChange={(value) => update("requesterStudentId", value)} required />
        <Field label="Kontak (opsional)" value={form.requesterContact} onChange={(value) => update("requesterContact", value)} />
        <label className="block">
          <span className="text-xs font-semibold text-foreground/75">Jumlah *</span>
          <input
            type="number"
            min={1}
            max={book.availableCopies}
            value={form.quantity}
            onChange={(event) => update("quantity", event.target.value)}
            required
            inputMode="numeric"
            className="mt-1 h-11 w-full rounded-xl border border-border bg-background/25 px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>
      </div>
      <label className="block">
        <span className="text-xs font-semibold text-foreground/75">Catatan (opsional)</span>
        <textarea
          value={form.notes}
          onChange={(event) => update("notes", event.target.value)}
          rows={3}
          placeholder="Tambahkan catatan jika diperlukan"
          className="mt-1 w-full resize-none rounded-xl border border-border bg-background/25 px-3 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </label>
      <div className="sticky bottom-0 -mx-5 -mb-5 flex items-center gap-2 border-t border-border/70 bg-card/95 px-5 pb-5 pt-4 backdrop-blur-md">
        <button type="button" onClick={onCancel} disabled={loading} className="inline-flex h-11 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground sm:px-4">
          <X className="h-4 w-4" /> Batal
        </button>
        <button type="submit" disabled={loading} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-[0_8px_20px_hsl(var(--primary)/0.2)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Kirim Request
        </button>
      </div>
    </form>
  );
}

function Field({ label, value, onChange, required = false }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-foreground/75">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className="mt-1 h-11 w-full rounded-xl border border-border bg-background/25 px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}