import { useState } from "react";
import { cn } from "@/lib/utils";

const PALETTES: [string, string][] = [
  ["#1f4d3a", "#f3ead2"],
  ["#7a2e2a", "#f6e7d8"],
  ["#23395b", "#e8eef7"],
  ["#c9a227", "#24180a"],
  ["#4b3b6b", "#efe8f7"],
  ["#2f5d62", "#e6f2ef"],
  ["#a4552f", "#fbeee2"],
];

function hash(text: string) {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
}

export function coverPalette(title: string) {
  return PALETTES[hash(title) % PALETTES.length];
}

/**
 * Book cover. Without an image, or when the image link is dead, it shows a
 * typographic cover in a colour picked from the title.
 */
export function BookCover({
  title,
  author,
  coverUrl,
  className,
  compact = false,
  onImageState,
}: {
  title: string;
  author?: string | null;
  coverUrl?: string | null;
  className?: string;
  /** Small thumbnails: colour and a rule only, no text. */
  compact?: boolean;
  onImageState?: (ok: boolean) => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [bg, fg] = coverPalette(title);

  if (coverUrl && failedUrl !== coverUrl) {
    return (
      <div className={cn("overflow-hidden", className)} style={{ background: bg }}>
        <img
          src={coverUrl}
          alt={`Sampul ${title}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          onLoad={() => onImageState?.(true)}
          onError={() => {
            setFailedUrl(coverUrl);
            onImageState?.(false);
          }}
        />
      </div>
    );
  }

  if (compact) {
    return (
      <div className={cn("flex items-start overflow-hidden p-1.5", className)} style={{ background: bg }} aria-hidden="true">
        <span className="block h-[2px] w-1/2 rounded-full opacity-70" style={{ background: fg }} />
      </div>
    );
  }

  return (
    <div
      className={cn("flex flex-col justify-between gap-2 overflow-hidden p-3", className)}
      style={{ background: bg, color: fg }}
      aria-hidden="true"
    >
      <span className="block h-[2px] w-1/3 rounded-full opacity-70" style={{ background: fg }} />
      <span className="line-clamp-4 font-[Newsreader,Georgia,serif] text-[13px] font-semibold leading-[1.15] [overflow-wrap:anywhere]">
        {title}
      </span>
      <span className="truncate text-[9px] font-semibold uppercase tracking-[0.12em] opacity-75">
        {author}
      </span>
    </div>
  );
}
