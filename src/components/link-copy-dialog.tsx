import { useMemo, useState } from "react";
import { BookOpen, Loader2, Plus, Search, Tag } from "lucide-react";
import { toast } from "sonner";
import AppModal from "@/components/ui/app-modal";
import { findBookIdByBarcode, useAddBookCopy } from "@/hooks/api";
import { samePublicationId, type ScanResult } from "@/lib/isbn";
import type { Book } from "@/types";

/**
 * Turns a scan (ISBN, ISSN or library sticker) into a book we already have.
 * Returns `null` when nothing matches.
 */
export async function resolveScannedBook(result: ScanResult, books: Book[]): Promise<Book | null> {
  if (result.kind === "copy") {
    const id = await findBookIdByBarcode(result.value);
    return books.find((b) => b.id === id) ?? null;
  }
  if (result.kind === "isbn") {
    const byIsbn = books.find((b) => samePublicationId(b.isbn, result));
    if (byIsbn || !result.copyFallback) return byIsbn ?? null;
    return resolveScannedBook({ kind: "copy", value: result.copyFallback }, books);
  }
  // ISSN: same for every issue, so the newest issue is the best guess.
  return books.filter((b) => samePublicationId(b.isbn, result)).sort((a, b) => b.id - a.id)[0] ?? null;
}

/** An unknown sticker: link it to a book we have, or start a new one. */
export default function LinkCopyDialog({
  barcode,
  books,
  onClose,
  onLinked,
  onCreateNew,
}: {
  barcode: string | null;
  books: Book[];
  onClose: () => void;
  onLinked: (book: Book) => void;
  /** Start adding a new book; the caller links the sticker after it is saved. */
  onCreateNew?: (barcode: string) => void;
}) {
  const [query, setQuery] = useState("");
  const addCopy = useAddBookCopy();
  const [pendingId, setPendingId] = useState<number | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? books.filter(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q) ||
            b.isbn.toLowerCase().includes(q),
        )
      : books;
    return list.slice(0, 30);
  }, [books, query]);

  async function link(book: Book) {
    if (!barcode) return;
    setPendingId(book.id);
    try {
      await addCopy.mutateAsync({ bookId: book.id, barcode });
      toast.success(`Stiker ${barcode} ditautkan ke ${book.title}`);
      setQuery("");
      onLinked(book);
    } catch (e: any) {
      toast.error(e?.message ?? "Gagal menautkan stiker");
    } finally {
      setPendingId(null);
    }
  }

  function close() {
    setQuery("");
    onClose();
  }

  return (
    <AppModal open={!!barcode} onClose={close} title="Stiker Belum Terdaftar" scrollable>
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-3 rounded-2xl bg-muted/50 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Tag size={16} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-sm font-semibold text-foreground">{barcode}</p>
            <p className="text-xs text-muted-foreground">Pilih buku yang memakai stiker ini.</p>
          </div>
        </div>

        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, pengarang, atau ISBN"
            aria-label="Cari buku untuk stiker"
            className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="max-h-[42vh] space-y-1 overflow-y-auto" data-testid="link-copy-results">
          {results.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Buku tidak ditemukan.</p>
          )}
          {results.map((book) => (
            <button
              key={book.id}
              type="button"
              disabled={pendingId !== null}
              onClick={() => void link(book)}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted disabled:opacity-60"
            >
              <div className="flex h-11 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/10">
                {book.coverUrl ? (
                  <img src={book.coverUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <BookOpen size={13} className="text-primary/50" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{book.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {book.author}
                  {book.edition ? ` · ${book.edition}` : ""}
                </p>
              </div>
              {pendingId === book.id && <Loader2 size={15} className="animate-spin text-primary" />}
            </button>
          ))}
        </div>

        {onCreateNew && barcode && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              onCreateNew(barcode);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-2.5 text-sm font-semibold text-primary hover:bg-primary/5"
          >
            <Plus size={15} /> Tambah buku baru dengan stiker ini
          </button>
        )}
      </div>
    </AppModal>
  );
}
