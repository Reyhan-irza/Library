/**
 * ISBN helpers: validation, normalisation to ISBN-13, and metadata lookup.
 * No framework imports so it can be unit-tested directly with Node.
 */

function ean13CheckDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

function isbn10IsValid(isbn10: string): boolean {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = isbn10[i];
    const value = ch === "X" ? 10 : Number(ch);
    if (Number.isNaN(value) || (ch === "X" && i !== 9)) return false;
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

/**
 * Returns a valid ISBN-13 (digits only) for an ISBN-13 or ISBN-10 in any common
 * formatting (spaces, hyphens, "ISBN" prefix), or null when it is not a book ISBN.
 * Barcodes that are valid EAN-13 but not books (no 978/979 prefix) return null.
 */
export function normalizeIsbn(raw: string): string | null {
  const cleaned = raw.toUpperCase().replace(/^ISBN(?:-1[03])?:?/, "").replace(/[^0-9X]/g, "");

  if (cleaned.length === 13 && /^\d{13}$/.test(cleaned)) {
    if (!cleaned.startsWith("978") && !cleaned.startsWith("979")) return null;
    return ean13CheckDigit(cleaned.slice(0, 12)) === Number(cleaned[12]) ? cleaned : null;
  }

  if (cleaned.length === 10 && /^\d{9}[\dX]$/.test(cleaned) && isbn10IsValid(cleaned)) {
    const first12 = `978${cleaned.slice(0, 9)}`;
    return first12 + ean13CheckDigit(first12);
  }

  return null;
}

export interface IsbnMetadata {
  title: string;
  author: string;
  publisher?: string;
  year?: number;
  pages?: number;
  description?: string;
  coverUrl?: string;
  source: "Google Books" | "Open Library";
}

function yearFrom(value: unknown): number | undefined {
  const match = typeof value === "string" ? value.match(/\d{4}/) : null;
  return match ? Number(match[0]) : undefined;
}

function https(url: unknown): string | undefined {
  if (typeof url !== "string" || !url) return undefined;
  return url.replace(/^http:\/\//, "https://").replace(/&edge=curl/, "");
}

/** Parses a Google Books `volumes?q=isbn:` response. */
export function parseGoogleBooks(payload: unknown): IsbnMetadata | null {
  const info = (payload as { items?: { volumeInfo?: Record<string, unknown> }[] })?.items?.[0]?.volumeInfo;
  if (!info || typeof info.title !== "string") return null;
  const title = typeof info.subtitle === "string" && info.subtitle ? `${info.title}: ${info.subtitle}` : info.title;
  const authors = Array.isArray(info.authors) ? info.authors.filter((a): a is string => typeof a === "string") : [];
  const links = info.imageLinks as Record<string, unknown> | undefined;
  return {
    title,
    author: authors.join(", "),
    publisher: typeof info.publisher === "string" ? info.publisher : undefined,
    year: yearFrom(info.publishedDate),
    pages: typeof info.pageCount === "number" && info.pageCount > 0 ? info.pageCount : undefined,
    description: typeof info.description === "string" ? info.description : undefined,
    coverUrl: https(links?.thumbnail ?? links?.smallThumbnail),
    source: "Google Books",
  };
}

/** Parses an Open Library `api/books?jscmd=data` response. */
export function parseOpenLibrary(payload: unknown, isbn13: string): IsbnMetadata | null {
  const entry = (payload as Record<string, Record<string, unknown>> | null)?.[`ISBN:${isbn13}`];
  if (!entry || typeof entry.title !== "string") return null;
  const names = (list: unknown) =>
    Array.isArray(list) ? list.map((x) => (x as { name?: unknown })?.name).filter((n): n is string => typeof n === "string") : [];
  const cover = entry.cover as Record<string, unknown> | undefined;
  const subtitle = typeof entry.subtitle === "string" && entry.subtitle ? `: ${entry.subtitle}` : "";
  return {
    title: entry.title + subtitle,
    author: names(entry.authors).join(", "),
    publisher: names(entry.publishers)[0],
    year: yearFrom(entry.publish_date),
    pages: typeof entry.number_of_pages === "number" ? entry.number_of_pages : undefined,
    coverUrl: https(cover?.medium ?? cover?.large ?? cover?.small),
    source: "Open Library",
  };
}

async function getJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Looks a book up by ISBN-13 in Google Books, then Open Library. Returns null
 * when neither knows it (common for school-printed or older local books).
 */
export async function lookupIsbn(isbn13: string, timeoutMs = 7000): Promise<IsbnMetadata | null> {
  try {
    const google = parseGoogleBooks(await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn13}`, timeoutMs));
    if (google) return google;
  } catch {
    // Fall through to Open Library.
  }
  try {
    return parseOpenLibrary(
      await getJson(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn13}&format=json&jscmd=data`, timeoutMs),
      isbn13,
    );
  } catch {
    return null;
  }
}
