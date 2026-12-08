import { useEffect, useId, useRef, useState } from "react";
import { useSearch } from "wouter";
import { motion } from "framer-motion";
import { Plus, Search, BookOpen, Edit, Trash2, Loader2, ImagePlus, X, UploadCloud, AlertTriangle, ScanBarcode } from "lucide-react";
import { toast } from "sonner";
import {
  useListBooks, useCreateBook, useUpdateBook, useDeleteBook, useAddBookCopy,
  useListCategories, useListRacks, useGetFavoriteIds, useAddFavorite, useRemoveFavorite,
} from "@/hooks/api";
import type { Book, BookInput } from "@/types";
import BookDetailSheet from "@/components/book-detail-sheet";
import AppModal from "@/components/ui/app-modal";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { SkeletonBookCard } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { uploadBookCover, validateBookCover } from "@/lib/book-cover";
import { isIssn, lookupIsbnDetailed, lookupIssn, parsePublicationId, samePublicationId, type PublicationId, type ScanResult } from "@/lib/isbn";
import { IsbnScanner } from "@/components/isbn-scanner";
import LinkCopyDialog, { resolveScannedBook } from "@/components/link-copy-dialog";

/** Newest issue first, so a new issue copies the latest details. */
function matching(books: Book[], id: PublicationId, exceptId?: number) {
  return books.filter(b => b.id !== exceptId && samePublicationId(b.isbn, id)).sort((a, b) => b.id - a.id);
}

function saveErrorMessage(e: any, identifier: string, fallback: string) {
  if (e?.code === "23505") {
    return isIssn(identifier)
      ? "Edisi majalah ini sudah tercatat. Periksa nomor edisinya."
      : "ISBN ini sudah dipakai buku lain.";
  }
  return e?.message ?? fallback;
}

function BookForm({ initial, onSubmit, loading, categories, racks, lookupOnOpen, findExisting }: {
  initial?: Partial<BookInput>; onSubmit: (d: BookInput, coverFile?: File) => Promise<void>; loading: boolean;
  categories: { id: number; name: string }[]; racks: { id: number; name: string }[];
  /** Fetch book details for `initial.isbn` as soon as the form opens. */
  lookupOnOpen?: boolean;
  /** Other items already using this ISBN / ISSN, newest first. */
  findExisting?: (id: PublicationId) => Book[];
}) {
  const fileInputId = `book-cover-${useId().replace(/:/g, "")}`;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<BookInput>({
    isbn: initial?.isbn ?? "",
    edition: initial?.edition ?? "",
    title: initial?.title ?? "",
    author: initial?.author ?? "",
    publisher: initial?.publisher ?? "",
    year: initial?.year,
    stock: initial?.stock ?? 1,
    description: initial?.description ?? "",
    pages: initial?.pages,
    coverUrl: initial?.coverUrl ?? "",
    categoryId: initial?.categoryId,
    rackId: initial?.rackId,
  });
  const [coverFile, setCoverFile] = useState<File | undefined>();
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const busy = loading || submitting;

  /**
   * Put a scanned code in the form and fill still-empty fields: books from
   * Google Books / Open Library / OneSearch; magazines from an issue already
   * in the collection, else Crossref (journals) or OneSearch.
   */
  async function applyId(id: PublicationId) {
    setScanOpen(false);
    setForm(f => ({ ...f, isbn: id.value }));
    const existing = findExisting?.(id) ?? [];
    if (id.kind === "issn") return applyIssn(id.value, existing[0]);
    if (existing[0]) toast(`ISBN ini sudah dipakai “${existing[0].title}”`, { description: "Periksa lagi sebelum menyimpan agar tidak dobel." });
    const isbn13 = id.value;
    setLookingUp(true);
    const { meta, googleLimited } = await lookupIsbnDetailed(isbn13);
    setLookingUp(false);
    if (!meta) {
      toast(googleLimited ? "Layanan pencarian buku sedang penuh" : "Data buku tidak ditemukan", {
        description: googleLimited
          ? "Barcode terbaca dengan benar dan ISBN sudah terisi. Google Books menolak permintaan karena batas harian; lengkapi data secara manual atau coba lagi nanti."
          : "Barcode terbaca dengan benar dan ISBN sudah terisi. Buku ini belum ada di Google Books, Open Library, maupun OneSearch Perpusnas; lengkapi judul dan pengarang secara manual.",
      });
      return;
    }
    setForm(f => ({
      ...f,
      title: f.title || meta.title,
      author: f.author || meta.author,
      publisher: f.publisher || meta.publisher || "",
      year: f.year ?? meta.year,
      pages: f.pages ?? meta.pages,
      description: f.description || meta.description || "",
      coverUrl: f.coverUrl || meta.coverUrl || "",
    }));
    toast.success(`Data buku terisi dari ${meta.source}`, { description: "Periksa kembali sebelum menyimpan." });
  }

  async function applyIssn(issn: string, previous?: Book) {
    if (previous) {
      setForm(f => ({
        ...f,
        title: f.title || previous.title,
        author: f.author || previous.author,
        publisher: f.publisher || previous.publisher || "",
        categoryId: f.categoryId ?? previous.categoryId ?? undefined,
        rackId: f.rackId ?? previous.rackId ?? undefined,
      }));
      toast.success(`Edisi baru “${previous.title}”`, {
        description: previous.edition ? `Edisi terakhir: ${previous.edition}. Isi nomor edisi yang ini.` : "Isi nomor edisi yang ini.",
      });
      return;
    }
    setLookingUp(true);
    const meta = await lookupIssn(issn);
    setLookingUp(false);
    if (!meta) {
      toast("Majalah belum dikenal", { description: "ISSN sudah terisi. Lengkapi judul, penerbit, dan nomor edisi." });
      return;
    }
    setForm(f => ({ ...f, title: f.title || meta.title, publisher: f.publisher || meta.publisher || "" }));
    toast.success(`Data terbitan terisi dari ${meta.source}`, { description: "Lengkapi nomor edisi sebelum menyimpan." });
  }

  const serial = isIssn(form.isbn);

  useEffect(() => {
    const id = lookupOnOpen && initial?.isbn ? parsePublicationId(initial.isbn) : null;
    if (id) void applyId(id);
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  function field(key: keyof BookInput) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const v = e.target.value;
      setForm(f => ({ ...f, [key]: key === "year" || key === "stock" || key === "pages" || key === "categoryId" || key === "rackId"
        ? (v === "" ? undefined : Number(v)) : v }));
    };
  }

  function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const error = validateBookCover(file);
    if (error) {
      toast.error(error);
      e.target.value = "";
      return;
    }
    setCoverFile(file);
  }

  function clearCover() {
    setCoverFile(undefined);
    setForm(f => ({ ...f, coverUrl: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(serial ? form : { ...form, edition: "" }, coverFile);
    } finally {
      setSubmitting(false);
    }
  }

  const previewUrl = coverPreview ?? form.coverUrl;

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="book-isbn" className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">ISBN / ISSN *</label>
        <div className="mt-1 flex gap-2">
          <input id="book-isbn" value={form.isbn ?? ""} onChange={field("isbn")} required
            placeholder="978… untuk buku, 1234-567X untuk majalah"
            className="w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors" />
          <button type="button" onClick={() => setScanOpen(true)} disabled={lookingUp}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-sm font-semibold text-primary hover:bg-primary/15 disabled:opacity-60"
            aria-label="Pindai barcode ISBN atau ISSN dengan kamera" data-testid="button-scan-isbn-field">
            {lookingUp ? <Loader2 size={16} className="animate-spin" /> : <ScanBarcode size={16} />}
            <span className="hidden sm:inline">{lookingUp ? "Mencari…" : "Pindai"}</span>
          </button>
        </div>
        {lookingUp && <p className="mt-1 text-[12px] text-muted-foreground" role="status">Mencari data terbitan…</p>}
      </div>
      {serial && (
        <div>
          <label htmlFor="book-edition" className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">Nomor Edisi *</label>
          <input id="book-edition" value={form.edition ?? ""} onChange={field("edition")} required maxLength={60}
            placeholder="mis. No. 12 / Desember 2026"
            className="mt-1 w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors" />
          <p className="mt-1 text-[12px] text-muted-foreground">Majalah memakai ISSN yang sama di setiap edisi, jadi tiap edisi dicatat terpisah.</p>
        </div>
      )}
      <IsbnScanner open={scanOpen} onClose={() => setScanOpen(false)} onDetected={(id) => void applyId(id)} />
      {(["title", "author"] as const).map(k => (
        <div key={k}>
          <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">
            {k === "title" ? "Judul *" : "Pengarang *"}
          </label>
          <input value={(form as any)[k] ?? ""} onChange={field(k)} required
            className="mt-1 w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors" />
        </div>
      ))}
      <div>
        <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">Penerbit</label>
        <input value={form.publisher ?? ""} onChange={field("publisher")}
          className="mt-1 w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors" />
      </div>
      <div>
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <label htmlFor={fileInputId} className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">
            Foto Sampul
          </label>
          <span className="text-right text-[10px] text-muted-foreground">JPG, PNG, WEBP, AVIF · maks. 5 MB</span>
        </div>
        <div className="mt-1.5 flex items-stretch gap-3">
          <label
            htmlFor={fileInputId}
            data-testid="button-select-book-cover"
            className="relative flex min-h-[116px] flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary/35 bg-primary/[0.035] transition-colors hover:border-primary/70 hover:bg-primary/[0.07]"
          >
            {previewUrl ? (
              <>
                <img
                  src={previewUrl}
                  alt="Preview sampul buku"
                  data-testid="img-book-cover-preview"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-slate-950/40 text-xs font-semibold text-white opacity-0 transition-opacity hover:opacity-100">
                  Ganti foto
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-1.5 text-center text-muted-foreground">
                <ImagePlus size={20} className="text-primary/70" />
                <span className="text-xs font-semibold text-foreground/70">Pilih foto sampul</span>
                <span className="text-[10px]">JPG, PNG, WEBP, atau AVIF</span>
              </span>
            )}
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleCoverChange}
              className="sr-only"
              disabled={busy}
              data-testid="input-book-cover-file"
            />
          </label>
          {previewUrl && (
            <button
              type="button"
              onClick={clearCover}
              disabled={busy}
              data-testid="button-clear-book-cover"
              className="self-start rounded-lg border border-border bg-background p-2 text-muted-foreground transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-500 dark:hover:border-rose-400/60 dark:hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Hapus foto sampul"
              title="Hapus foto sampul"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <UploadCloud size={13} className="text-muted-foreground" />
          <input value={form.coverUrl ?? ""} onChange={field("coverUrl")}
            placeholder="Atau tempel URL gambar"
            disabled={busy}
            data-testid="input-book-cover-url"
            className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background/60 px-2.5 text-xs focus:outline-none focus:border-primary transition-colors disabled:cursor-not-allowed disabled:opacity-60" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(["year", "stock", "pages"] as const).map(k => (
          <div key={k}>
            <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">
              {k === "year" ? "Tahun" : k === "stock" ? "Stok" : "Halaman"}
            </label>
            <input type="number" value={(form as any)[k] ?? ""} onChange={field(k)}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">Kategori</label>
          <select value={form.categoryId ?? ""} onChange={field("categoryId")}
            className="mt-1 w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors">
            <option value="">Pilih</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">Rak</label>
          <select value={form.rackId ?? ""} onChange={field("rackId")}
            className="mt-1 w-full h-10 px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors">
            <option value="">Pilih</option>
            {racks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="text-xs font-semibold text-foreground/70 uppercase tracking-wider">Deskripsi</label>
        <textarea value={form.description ?? ""} onChange={field("description")} rows={3}
          className="mt-1 w-full px-3 py-2 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors resize-none" />
      </div>
      <button type="submit" disabled={busy} data-testid="button-save-book"
        className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all disabled:cursor-not-allowed disabled:opacity-65">
        {busy ? <><Loader2 size={15} className="animate-spin" /> {coverFile && !loading ? "Mengunggah sampul…" : "Menyimpan…"}</> : "Simpan"}
      </button>
    </form>
  );
}

export default function BooksPage() {
  const LOW_STOCK_THRESHOLD = 1;
  const searchLocation = useSearch();
  const { data: books = [], isLoading } = useListBooks();
  const { data: categories = [] } = useListCategories();
  const { data: racks = [] } = useListRacks();
  const { data: favoriteIds = [] } = useGetFavoriteIds();
  const createBook = useCreateBook();
  const updateBook = useUpdateBook();
  const deleteBook = useDeleteBook();
  const addFav = useAddFavorite();
  const removeFav = useRemoveFavorite();

  const [search, setSearch] = useState(() => new URLSearchParams(searchLocation).get("search") ?? "");
  const [filterCat, setFilterCat] = useState<number | "">("");
  const [filterStatus, setFilterStatus] = useState<"" | "available" | "borrowed" | "low-stock">("");
  const [showAdd, setShowAdd] = useState(false);
  const [addInitial, setAddInitial] = useState<Partial<BookInput> | undefined>();
  const [addKey, setAddKey] = useState(0);
  const [pageScanOpen, setPageScanOpen] = useState(false);
  /** Unknown sticker waiting to be linked to a book. */
  const [linkBarcode, setLinkBarcode] = useState<string | null>(null);
  /** Sticker to attach to the book being added. */
  const [newBookCopy, setNewBookCopy] = useState<string | null>(null);
  const addCopy = useAddBookCopy();

  function openAdd(initial?: Partial<BookInput>, copyBarcode: string | null = null) {
    setNewBookCopy(copyBarcode);
    setAddInitial(initial);
    setAddKey(k => k + 1);
    setShowAdd(true);
  }

  /**
   * Scanned from the page header: open a book we already have, otherwise
   * start adding it. A magazine always starts a new issue (its ISSN is the
   * same for every issue), with details copied from the latest one.
   * An unknown library sticker asks which book it belongs to.
   */
  async function handlePageScan(result: ScanResult) {
    setPageScanOpen(false);
    let existing: Book | null = null;
    if (result.kind !== "issn") {
      try {
        existing = await resolveScannedBook(result, books);
      } catch (e: any) {
        toast.error(e?.message ?? "Gagal mencari stiker");
        return;
      }
    }
    if (existing) {
      setDetailBook(existing);
      toast.success(`Ditemukan: ${existing.title}`);
    } else if (result.kind === "copy") {
      setLinkBarcode(result.value);
    } else {
      openAdd({ isbn: result.value });
    }
  }
  const [editBook, setEditBook] = useState<Book | null>(null);
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  useEffect(() => {
    setSearch(new URLSearchParams(searchLocation).get("search") ?? "");
  }, [searchLocation]);

  const filtered = books.filter(b => {
    const q = search.toLowerCase();
    const matchSearch = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q) || (b.edition ?? "").toLowerCase().includes(q);
    const matchCat = filterCat === "" || b.categoryId === filterCat;
    const matchStatus = filterStatus === "low-stock"
      ? b.availableStock <= LOW_STOCK_THRESHOLD
      : !filterStatus || b.status === filterStatus;
    return matchSearch && matchCat && matchStatus;
  });
  const lowStockCount = books.filter(book => book.availableStock <= LOW_STOCK_THRESHOLD).length;

  async function handleCreate(data: BookInput, coverFile?: File) {
    try {
      const coverUrl = coverFile ? await uploadBookCover(coverFile) : data.coverUrl;
      const created = await createBook.mutateAsync({ ...data, coverUrl });
      toast.success("Buku berhasil ditambahkan");
      setShowAdd(false);
      if (newBookCopy && created?.id) {
        const barcode = newBookCopy;
        setNewBookCopy(null);
        addCopy.mutate(
          { bookId: created.id, barcode },
          {
            onSuccess: () => toast.success(`Stiker ${barcode} ditautkan`),
            onError: (err: any) => toast.error(err?.message ?? "Stiker gagal ditautkan"),
          },
        );
      }
    } catch (e: any) {
      toast.error(saveErrorMessage(e, data.isbn, "Gagal menambahkan buku"));
    }
  }

  async function handleUpdate(data: BookInput, coverFile?: File) {
    if (!editBook) return;
    try {
      const coverUrl = coverFile ? await uploadBookCover(coverFile) : data.coverUrl;
      // Only touch edition when it changed, so book edits work before the edition migration.
      const { edition, ...rest } = data;
      const editionChanged = (edition ?? "").trim() !== (editBook.edition ?? "");
      await updateBook.mutateAsync({
        id: editBook.id,
        data: { ...rest, coverUrl, ...(editionChanged ? { edition: edition?.trim() || null } : {}) },
      });
      toast.success("Buku berhasil diperbarui");
      setEditBook(null);
    } catch (e: any) {
      toast.error(saveErrorMessage(e, data.isbn, "Gagal memperbarui buku"));
    }
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteBook.mutate(deleteId, {
      onSuccess: () => { toast.success("Buku dihapus"); setDeleteId(null); },
      onError: (e: any) => { toast.error(e?.message ?? "Gagal menghapus buku"); setDeleteId(null); },
    });
  }

  function handleToggleFavorite(book: Book) {
    if (favoriteIds.includes(book.id)) {
      removeFav.mutate(book.id, { onSuccess: () => toast.success("Dihapus dari favorit") });
    } else {
      addFav.mutate(book.id, { onSuccess: () => toast.success("Ditambah ke favorit") });
    }
  }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="vireon-page-kicker">Data / koleksi</p>
          <h1 className="vireon-page-title mt-1">Koleksi Buku</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <p className="text-sm text-muted-foreground">{books.length} buku terdaftar</p>
            {lowStockCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                <AlertTriangle size={11} /> {lowStockCount} stok rendah
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPageScanOpen(true)} data-testid="button-scan-isbn"
            className="flex items-center gap-2 rounded-md bg-primary/10 px-4 py-2.5 text-sm font-bold text-primary hover:bg-primary/15">
            <ScanBarcode size={16} /> Scan Barcode
          </button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => openAdd()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-bold shadow-sm hover:bg-primary/90 transition-all btn-primary-glow">
            <Plus size={16} /> Tambah Buku
          </motion.button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="flex flex-wrap gap-2">
        <div className="relative w-full min-w-0 flex-1 sm:min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Cari judul, pengarang, ISBN, ISSN…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors" />
        </div>
        <select value={filterCat} onChange={e => setFilterCat(e.target.value === "" ? "" : Number(e.target.value))}
          className="h-10 w-full px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors sm:w-auto">
          <option value="">Semua Kategori</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)}
          className="h-10 w-full px-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:border-primary transition-colors sm:w-auto">
          <option value="">Semua Status</option>
          <option value="available">Tersedia</option>
          <option value="borrowed">Dipinjam</option>
          <option value="low-stock">Stok rendah</option>
        </select>
      </motion.div>

      {/* Book grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {Array.from({ length: 12 }).map((_, i) => <SkeletonBookCard key={i} />)}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filtered.map((book, i) => (
            <motion.div key={book.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, type: "spring", stiffness: 280, damping: 26 }}
              className="glass rounded-2xl overflow-hidden shadow-card card-lift transition-all duration-300 group cursor-pointer"
              onClick={() => setDetailBook(book)}>
              <div className="aspect-[3/4] overflow-hidden bg-muted relative">
                {book.coverUrl
                  ? <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  : <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <BookOpen size={24} className="text-primary/30" />
                    </div>
                }
                <div className={cn(
                  "absolute top-2 left-2 text-[9px] font-bold px-1.5 py-0.5 rounded-md",
                  book.status === "available" ? "bg-emerald-500/90 text-white" : "bg-rose-500/90 text-white"
                )}>
                  {book.status === "available" ? "Tersedia" : "Dipinjam"}
                </div>
                {book.availableStock <= LOW_STOCK_THRESHOLD && (
                  <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-amber-500/95 px-1.5 py-1 text-[9px] font-bold text-white shadow-sm">
                    <AlertTriangle size={10} /> Stok rendah
                  </div>
                )}
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={e => { e.stopPropagation(); setEditBook(book); }}
                    className="w-7 h-7 rounded-lg bg-card/90 backdrop-blur-sm flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-all shadow-sm">
                    <Edit size={12} />
                  </button>
                  <button onClick={e => { e.stopPropagation(); setDeleteId(book.id); }}
                    className="w-7 h-7 rounded-lg bg-card/90 backdrop-blur-sm flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-sm">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <div className="p-2.5">
                <p className="text-xs font-semibold text-foreground line-clamp-2 leading-tight">{book.title}</p>
                {book.edition && <p className="text-[10px] font-semibold text-primary mt-0.5 truncate">{book.edition}</p>}
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{book.author}</p>
                {book.categoryName && (
                  <span className="inline-block mt-1.5 text-[9px] font-medium px-1.5 py-0.5 bg-primary/10 text-primary rounded-md">
                    {book.categoryName}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
          {!filtered.length && (
            <div className="col-span-full">
              <EmptyState variant={search || filterCat || filterStatus ? "search" : "books"} />
            </div>
          )}
        </motion.div>
      )}

      <AppModal open={showAdd} onClose={() => setShowAdd(false)} title={newBookCopy ? `Tambah Buku · Stiker ${newBookCopy}` : "Tambah Buku"} scrollable>
        <BookForm key={addKey} initial={addInitial} lookupOnOpen={Boolean(addInitial?.isbn)}
          findExisting={(id) => matching(books, id)}
          onSubmit={handleCreate} loading={createBook.isPending} categories={categories} racks={racks} />
      </AppModal>
      <IsbnScanner open={pageScanOpen} acceptCopies onClose={() => setPageScanOpen(false)} onScan={(r) => void handlePageScan(r)} />
      <LinkCopyDialog
        barcode={linkBarcode}
        books={books}
        onClose={() => setLinkBarcode(null)}
        onLinked={(book) => {
          setLinkBarcode(null);
          setDetailBook(book);
        }}
        onCreateNew={(barcode) => {
          setLinkBarcode(null);
          openAdd(undefined, barcode);
        }}
      />

      <AppModal open={!!editBook} onClose={() => setEditBook(null)} title="Edit Buku" scrollable>
        {editBook && (
          <BookForm
            initial={{
              isbn: editBook.isbn, edition: editBook.edition ?? "", title: editBook.title, author: editBook.author,
              publisher: editBook.publisher ?? "", year: editBook.year ?? undefined,
              stock: editBook.stock, description: editBook.description ?? "",
              pages: editBook.pages ?? undefined, coverUrl: editBook.coverUrl ?? "",
              categoryId: editBook.categoryId ?? undefined, rackId: editBook.rackId ?? undefined,
            }}
            findExisting={(id) => matching(books, id, editBook.id)}
            onSubmit={handleUpdate}
            loading={updateBook.isPending}
            categories={categories}
            racks={racks}
          />
        )}
      </AppModal>

      <BookDetailSheet
        book={detailBook}
        open={!!detailBook}
        onClose={() => setDetailBook(null)}
        isFavorite={detailBook ? favoriteIds.includes(detailBook.id) : false}
        onToggleFavorite={handleToggleFavorite}
        manageCopies
      />

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Hapus Buku"
        message="Buku yang tercatat dalam riwayat peminjaman tidak dapat dihapus agar histori transaksi tetap utuh."
        confirmLabel="Hapus Buku"
        loading={deleteBook.isPending}
      />
    </div>
  );
}
