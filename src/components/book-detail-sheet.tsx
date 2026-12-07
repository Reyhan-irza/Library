import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, BookOpen, Building2, Calendar, Hash, FileText,
  BookCopy, Heart, ArrowLeftRight, Star,
  CheckCircle2, Clock, Layers, ScanBarcode, Tag, Loader2, Plus,
} from "lucide-react";
import { toast } from "sonner";
import type { Book } from "@/types";
import { cn } from "@/lib/utils";
import { useAddBookCopy, useBookCopies, useRemoveBookCopy } from "@/hooks/api";
import { normalizeCopyBarcode } from "@/lib/isbn";
import { IsbnScanner } from "@/components/isbn-scanner";

interface BookDetailSheetProps {
  book: Book | null;
  open: boolean;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: (book: Book) => void;
  onBorrow?: (book: Book) => void;
  /** Staff only: list and edit the library sticker barcodes of this title. */
  manageCopies?: boolean;
}

/** Library sticker barcodes on the physical copies of one title. */
function CopiesSection({ book }: { book: Book }) {
  const { data: copies = [], isLoading } = useBookCopies(book.id);
  const addCopy = useAddBookCopy();
  const removeCopy = useRemoveBookCopy();
  const [value, setValue] = useState("");
  const [scanOpen, setScanOpen] = useState(false);

  async function add(raw: string) {
    const barcode = normalizeCopyBarcode(raw);
    if (!barcode) {
      toast.error("Nomor stiker tidak valid. Pakai huruf, angka, dan - . / saja.");
      return;
    }
    try {
      await addCopy.mutateAsync({ bookId: book.id, barcode });
      setValue("");
      toast.success(`Stiker ${barcode} ditambahkan`);
    } catch (e: any) {
      toast.error(e?.message ?? "Gagal menambahkan stiker");
    }
  }

  async function remove(id: number, barcode: string) {
    try {
      await removeCopy.mutateAsync({ id, bookId: book.id });
      toast.success(`Stiker ${barcode} dihapus`);
    } catch (e: any) {
      toast.error(e?.message ?? "Gagal menghapus stiker");
    }
  }

  return (
    <div className="px-5 pb-4 mt-3" data-testid="book-copies">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Stiker Perpustakaan</p>
        <span className="text-[11px] text-muted-foreground">{copies.length} terdaftar</span>
      </div>
      <div className="bg-muted/40 rounded-2xl p-3 space-y-3">
        {isLoading ? (
          <Loader2 size={14} className="animate-spin text-muted-foreground" />
        ) : copies.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Belum ada stiker. Pindai stiker barcode di buku supaya bisa dicari dan dipinjam lewat scan.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {copies.map((copy) => (
              <span key={copy.id} className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2 py-1 text-xs font-mono text-foreground border border-border/60">
                <Tag size={10} className="text-primary/70" />
                {copy.barcode}
                <button
                  type="button"
                  onClick={() => void remove(copy.id, copy.barcode)}
                  disabled={removeCopy.isPending}
                  className="ml-0.5 rounded text-muted-foreground hover:text-rose-500"
                  aria-label={`Hapus stiker ${copy.barcode}`}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add(value);
          }}
        >
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Nomor stiker"
            aria-label="Nomor stiker perpustakaan"
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"
            aria-label="Pindai stiker"
          >
            <ScanBarcode size={16} />
          </button>
          <button
            type="submit"
            disabled={!value.trim() || addCopy.isPending}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50"
            aria-label="Tambah stiker"
          >
            {addCopy.isPending ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} />}
          </button>
        </form>
      </div>
      <IsbnScanner
        open={scanOpen}
        acceptCopies
        onClose={() => setScanOpen(false)}
        onScan={(result) => {
          setScanOpen(false);
          if (result.kind !== "copy") {
            toast.error("Itu barcode ISBN/ISSN. Pindai stiker perpustakaan di buku.");
            return;
          }
          void add(result.value);
        }}
      />
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string | number | null | undefined }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div className="w-7 h-7 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={13} className="text-primary/70" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
        <p className="text-sm text-foreground font-medium mt-0.5">{value}</p>
      </div>
    </div>
  );
}

export default function BookDetailSheet({ book, open, onClose, isFavorite, onToggleFavorite, onBorrow, manageCopies }: BookDetailSheetProps) {
  if (!book) return null;

  const isAvailable = book.status === "available";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="relative bg-card border border-border/50 rounded-t-[28px] md:rounded-[28px] shadow-2xl w-full md:max-w-lg max-h-[92vh] overflow-hidden flex flex-col"
          >
            <div className="flex justify-center pt-3 pb-1 md:hidden">
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            <div className="flex items-center justify-between px-5 py-3 border-b border-border/50">
              <h2 className="font-heading text-sm font-semibold text-foreground">
                Detail Buku
              </h2>
              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onToggleFavorite(book)}
                  className={cn(
                    "w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200",
                    isFavorite ? "bg-rose-500/15 text-rose-500" : "bg-muted text-muted-foreground hover:bg-rose-500/10 hover:text-rose-500",
                  )}
                  aria-label={isFavorite ? "Hapus dari favorit" : "Tambah ke favorit"}
                >
                  <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onClose}
                  className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center hover:bg-accent transition-colors"
                >
                  <X size={14} className="text-muted-foreground" />
                </motion.button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1">
              <div className="p-5">
                <div className="flex gap-4">
                  <div className="w-24 h-36 rounded-2xl overflow-hidden flex-shrink-0 shadow-md">
                    {book.coverUrl ? (
                      <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                        <BookOpen size={28} className="text-primary/40" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pt-1">
                    <h3 className="font-heading text-base font-bold text-foreground leading-tight line-clamp-3">
                      {book.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">{book.author}</p>

                    {book.categoryName && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary rounded-lg text-[11px] font-medium">
                        <Layers size={10} />
                        {book.categoryName}
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-2">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold",
                        isAvailable
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                      )}>
                        {isAvailable ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                        {isAvailable ? "Tersedia" : "Dipinjam"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {book.stock} eks.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-2">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Informasi Buku</p>
                <div className="bg-muted/40 rounded-2xl px-4 py-1">
                  <InfoRow icon={Hash} label="ISBN" value={book.isbn} />
                  <InfoRow icon={Building2} label="Penerbit" value={book.publisher} />
                  <InfoRow icon={Calendar} label="Tahun Terbit" value={book.year} />
                  <InfoRow icon={FileText} label="Jumlah Halaman" value={book.pages ? `${book.pages} halaman` : null} />
                  <InfoRow icon={BookCopy} label="Rak" value={book.rackName} />
                  <InfoRow icon={Star} label="Kategori" value={book.categoryName} />
                </div>
              </div>

              {manageCopies && <CopiesSection key={book.id} book={book} />}

              {book.description && (
                <div className="px-5 pb-4 mt-3">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Sinopsis</p>
                  <p className="text-sm text-foreground leading-relaxed bg-muted/40 rounded-2xl p-4">
                    {book.description}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-border/50 flex gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onToggleFavorite(book)}
                className={cn(
                  "flex-1 py-3 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200",
                  isFavorite
                    ? "bg-rose-500/15 text-rose-500 hover:bg-rose-500/20"
                    : "bg-muted text-muted-foreground hover:bg-rose-500/10 hover:text-rose-500",
                )}
              >
                <Heart size={15} fill={isFavorite ? "currentColor" : "none"} />
                Favorit
              </motion.button>

              {onBorrow && (
                <motion.button
                  whileHover={{ scale: isAvailable ? 1.02 : 1 }}
                  whileTap={{ scale: isAvailable ? 0.97 : 1 }}
                  onClick={() => { if (isAvailable) { onBorrow(book); onClose(); } }}
                  disabled={!isAvailable}
                  className={cn(
                    "flex-[2] py-3 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200",
                    isAvailable
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20"
                      : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed",
                  )}
                >
                  <ArrowLeftRight size={15} />
                  {isAvailable ? "Pinjam Buku" : "Tidak Tersedia"}
                </motion.button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
