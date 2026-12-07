import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Keyboard, X } from "lucide-react";
import { classifyScan, parsePublicationId, type PublicationId, type ScanResult } from "@/lib/isbn";
import { feedback } from "@/lib/feedback";

type Status = "starting" | "scanning" | "denied" | "unavailable";

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string; format?: string }[]>;
}

/**
 * Full-screen camera scanner for the barcode on a book (ISBN, 978/979) or a
 * magazine (ISSN, 977).
 * Uses the platform BarcodeDetector when it supports EAN-13 (fast, native)
 * and falls back to ZXing, loaded only when the scanner opens. A code must be
 * read twice in a row and pass the ISBN/ISSN checksum before it is accepted.
 */
/** Retail codes on the cover vs. the library's own inventory stickers. */
const PUBLICATION_FORMATS = ["ean_13", "upc_a", "ean_8"];
const STICKER_FORMATS = ["code_39", "code_128", "code_93", "itf", "codabar"];

export function IsbnScanner({
  open,
  onClose,
  onDetected,
  onScan,
  acceptCopies = false,
}: {
  open: boolean;
  onClose: () => void;
  /** Publication mode: only ISBN / ISSN are accepted. */
  onDetected?: (id: PublicationId) => void;
  /** With `acceptCopies`: ISBN, ISSN, or a library sticker barcode. */
  onScan?: (result: ScanResult) => void;
  /** Also read the library's own sticker barcodes (Code 39/128, ITF, Codabar). */
  acceptCopies?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>("starting");
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  // Keep the latest callback without restarting the camera on every render.
  const deliver = (result: ScanResult) => {
    if (acceptCopies) onScan?.(result);
    else if (result.kind !== "copy") onDetected?.(result);
  };
  const deliverRef = useRef(deliver);
  deliverRef.current = deliver;
  const read = (raw: string): ScanResult | null => (acceptCopies ? classifyScan(raw) : parsePublicationId(raw));

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let stopZxing: (() => void) | null = null;
    let timer = 0;
    let last = "";

    setStatus("starting");
    setHint(null);

    function accept(raw: string, sticker: boolean) {
      const id = acceptCopies ? classifyScan(raw, sticker) : parsePublicationId(raw);
      if (!id) {
        setHint(
          acceptCopies
            ? "Barcode belum terbaca jelas. Dekatkan dan tahan sebentar."
            : "Bukan barcode buku/majalah. Cari barcode berawalan 978/979 (buku) atau 977 (majalah).",
        );
        last = "";
        return;
      }
      if (raw !== last) {
        last = raw; // wait for a second identical read
        return;
      }
      if (cancelled) return;
      cancelled = true;
      feedback("success");
      deliverRef.current(id);
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unavailable");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (error) {
        if (!cancelled) setStatus((error as DOMException)?.name === "NotAllowedError" ? "denied" : "unavailable");
        return;
      }
      if (cancelled) return;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      setStatus("scanning");

      const Native = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): BarcodeDetectorLike; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector;
      const formats: string[] = Native ? await Native.getSupportedFormats().catch(() => []) : [];
      const nativeOk = formats.includes("ean_13") && (!acceptCopies || formats.includes("code_39"));

      if (Native && nativeOk) {
        const wanted = acceptCopies ? [...PUBLICATION_FORMATS, ...STICKER_FORMATS] : PUBLICATION_FORMATS;
        const detector = new Native({ formats: wanted.filter((f) => formats.includes(f)) });
        const tick = async () => {
          if (cancelled) return;
          try {
            const codes = await detector.detect(video);
            if (codes[0]) accept(codes[0].rawValue, STICKER_FORMATS.includes(codes[0].format ?? ""));
          } catch {
            // A frame can fail while the camera warms up; keep scanning.
          }
          timer = window.setTimeout(tick, 120);
        };
        void tick();
        return;
      }

      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
        import("@zxing/browser"),
        import("@zxing/library"),
      ]);
      if (cancelled) return;
      const stickerFormats = [
        BarcodeFormat.CODE_39,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_93,
        BarcodeFormat.ITF,
        BarcodeFormat.CODABAR,
      ];
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.UPC_A,
        BarcodeFormat.EAN_8,
        ...(acceptCopies ? stickerFormats : []),
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);
      const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
      const controls = await reader.decodeFromVideoElement(video, (result) => {
        if (result) accept(result.getText(), stickerFormats.includes(result.getBarcodeFormat()));
      });
      stopZxing = () => controls.stop();
      if (cancelled) stopZxing();
    }

    void start();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopZxing?.();
      stream?.getTracks().forEach((t) => t.stop());
    };
    // acceptCopies is fixed per scanner instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function submitManual(e: React.FormEvent) {
    e.preventDefault();
    const id = read(manual);
    if (!id) {
      setManualError(true);
      feedback("error");
      return;
    }
    feedback("success");
    deliver(id);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex flex-col bg-black text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={acceptCopies ? "Pindai barcode buku atau stiker perpustakaan" : "Pindai barcode ISBN atau ISSN"}
          data-testid="isbn-scanner"
        >
          <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted />

          {/* Viewfinder: dim everything except a wide barcode-shaped window. */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <div className="relative h-[28vh] max-h-56 w-[82vw] max-w-md rounded-3xl shadow-[0_0_0_200vmax_rgb(0_0_0/0.55)]">
              <div className="absolute inset-0 rounded-3xl border-2 border-white/90" />
              {status === "scanning" && (
                <motion.div
                  className="absolute inset-x-4 h-0.5 rounded-full bg-[#3ddc97] shadow-[0_0_12px_#3ddc97]"
                  animate={{ top: ["12%", "88%", "12%"] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
            </div>
          </div>

          <div className="relative flex items-center justify-between px-4" style={{ paddingTop: "max(env(safe-area-inset-top), 16px)" }}>
            <p className="text-[17px] font-semibold">{acceptCopies ? "Pindai Buku" : "Pindai Barcode"}</p>
            <button
              type="button"
              onClick={onClose}
              className="liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-white"
              aria-label="Tutup pemindai"
            >
              <X size={18} strokeWidth={2.4} />
            </button>
          </div>

          <div className="relative mt-auto px-4" style={{ paddingBottom: "max(env(safe-area-inset-bottom), 20px)" }}>
            <p className="mb-3 text-center text-[15px] text-white/85" aria-live="polite">
              {status === "starting" && "Menyalakan kamera…"}
              {status === "scanning" && (hint ?? (acceptCopies ? "Arahkan ke stiker perpustakaan atau barcode ISBN" : "Arahkan ke barcode di sampul buku atau majalah"))}
              {status === "denied" && "Akses kamera ditolak. Izinkan kamera di pengaturan, atau ketik ISBN/ISSN di bawah."}
              {status === "unavailable" && "Kamera tidak tersedia di perangkat ini. Ketik ISBN/ISSN di bawah."}
            </p>
            <form onSubmit={submitManual} className="liquid-glass flex items-center gap-2 rounded-2xl p-2">
              <Keyboard size={18} className="ml-2 shrink-0 text-white/70" aria-hidden="true" />
              <input
                value={manual}
                onChange={(e) => {
                  setManual(e.target.value);
                  setManualError(false);
                }}
                placeholder={acceptCopies ? "Atau ketik nomor stiker / ISBN" : "Atau ketik ISBN / ISSN"}
                aria-label={acceptCopies ? "Ketik nomor stiker atau ISBN" : "Ketik ISBN atau ISSN"}
                aria-invalid={manualError || undefined}
                className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/50 focus:outline-none"
                // Workspace styles paint inputs as cards; this one sits on glass.
                style={{ borderRadius: 0, backgroundColor: "transparent", border: 0, boxShadow: "none" }}
              />
              <button type="submit" className="h-10 shrink-0 rounded-xl bg-white px-4 text-[15px] font-semibold text-black">
                Pakai
              </button>
            </form>
            {manualError && <p className="mt-2 text-center text-[13px] text-[#ff8a80]">{acceptCopies ? "Nomor tidak valid. Pakai huruf, angka, dan - . / saja." : "ISBN/ISSN tidak valid. Periksa lagi angkanya."}</p>}
            {status === "unavailable" || status === "denied" ? null : (
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-white/50">
                <Camera size={13} aria-hidden="true" /> Gambar kamera tidak disimpan atau dikirim ke mana pun
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
