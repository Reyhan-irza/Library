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
  source: "Google Books" | "Open Library" | "OneSearch Perpusnas";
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

class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

async function getJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new HttpError(res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Google Books without an API key shares one tiny anonymous daily quota with
 * every other app on the internet, so it usually answers 429. With
 * VITE_GOOGLE_BOOKS_KEY set (free key, Books API only) the app gets its own.
 */
const GOOGLE_BOOKS_KEY = ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_BOOKS_KEY ?? "").trim();

// ─── Indonesia OneSearch (Perpusnas union catalogue) ────────────────────────

const ONESEARCH = "https://onesearch.id/Search/Results";

export function oneSearchUrl(query: string): string {
  return `${ONESEARCH}?lookfor=${encodeURIComponent(query)}&type=AllFields&view=rss&limit=20`;
}

function xmlText(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function tags(xml: string, name: string): string[] {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "g");
  return [...xml.matchAll(re)].map((m) => xmlText(m[1])).filter(Boolean);
}

const isShouting = (value: string) => value === value.toUpperCase() && /[A-Z]/.test(value);

function titleCase(value: string): string {
  return value.toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase());
}

/** "Santoso, Budi, 1960-" -> "Budi Santoso". */
function personName(value: string): string {
  const cleaned = value.replace(/,?\s*\d{4}\s*-?\s*(\d{4})?\.?$/, "").replace(/[.,;:/\s]+$/, "").trim();
  const parts = cleaned.split(/\s*,\s*/);
  const name = parts.length === 2 && parts[1] ? `${parts[1]} ${parts[0]}` : cleaned;
  return isShouting(name) ? titleCase(name) : name;
}

const titleKey = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Parses OneSearch RSS search results. The same title is usually catalogued
 * by several libraries with slightly different data, so the title most
 * libraries agree on wins, and its tidiest record supplies the details.
 */
export function parseOneSearchRss(xml: string): IsbnMetadata | null {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const item = m[1];
    const title = tags(item, "title")[0]?.replace(/\s*[/:;]\s*$/, "") ?? "";
    const author = tags(item, "author")[0] ?? tags(item, "dc:creator")[0] ?? "";
    const year = tags(item, "dc:date").map(yearFrom).find((y) => y !== undefined);
    return { title, author, year };
  }).filter((item) => item.title);
  if (!items.length) return null;

  const groups = new Map<string, typeof items>();
  for (const item of items) {
    const key = titleKey(item.title);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const group = [...groups.values()].sort((a, b) => b.length - a.length)[0];
  const best = group.find((i) => !isShouting(i.title) && i.author) ?? group.find((i) => i.author) ?? group[0];
  const years = group.map((i) => i.year).filter((y): y is number => y !== undefined);
  const year = years.sort((a, b) => years.filter((y) => y === b).length - years.filter((y) => y === a).length)[0];

  return {
    title: isShouting(best.title) ? titleCase(best.title) : best.title.charAt(0).toUpperCase() + best.title.slice(1),
    author: best.author ? personName(best.author) : "",
    year,
    source: "OneSearch Perpusnas",
  };
}

/**
 * onesearch.id only answers visitors from Indonesia and sends no CORS
 * headers, so the Android app (on the librarian's phone) fetches it natively.
 * In a browser the direct request is tried and simply fails without CORS.
 */
async function getOneSearchXml(query: string, timeoutMs: number): Promise<string> {
  const isNative =
    typeof window !== "undefined" &&
    Boolean((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  if (isNative) {
    const { CapacitorHttp } = await import("@capacitor/core");
    const res = await CapacitorHttp.get({
      url: oneSearchUrl(query),
      responseType: "text",
      connectTimeout: timeoutMs,
      readTimeout: timeoutMs,
    });
    if (res.status < 200 || res.status >= 300) throw new HttpError(res.status);
    return typeof res.data === "string" ? res.data : String(res.data ?? "");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(oneSearchUrl(query), { signal: controller.signal });
    if (!res.ok) throw new HttpError(res.status);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/** Indonesian books (979-, 602-, 623-…) that Google and Open Library lack. */
export async function lookupOneSearch(query: string, timeoutMs = 9000): Promise<IsbnMetadata | null> {
  try {
    return parseOneSearchRss(await getOneSearchXml(query, timeoutMs));
  } catch {
    return null;
  }
}

/** ISBN-10 form of a 978- ISBN-13 (old local books are often catalogued that way). */
export function isbn13To10(isbn13: string): string | null {
  if (!/^978\d{10}$/.test(isbn13)) return null;
  const body = isbn13.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(body[i]) * (10 - i);
  const check = (11 - (sum % 11)) % 11;
  return body + (check === 10 ? "X" : String(check));
}

export interface IsbnLookup {
  meta: IsbnMetadata | null;
  /** Google Books refused because of its daily limit, so "not found" is not conclusive. */
  googleLimited: boolean;
}

/**
 * Looks a book up by ISBN-13 in Google Books, then Open Library. `meta` is
 * null when neither knows it (common for older or school-printed local books).
 */
export async function lookupIsbnDetailed(isbn13: string, timeoutMs = 7000): Promise<IsbnLookup> {
  let googleLimited = false;
  try {
    const key = GOOGLE_BOOKS_KEY ? `&key=${encodeURIComponent(GOOGLE_BOOKS_KEY)}` : "";
    const google = parseGoogleBooks(await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn13}${key}`, timeoutMs));
    if (google) return { meta: google, googleLimited };
  } catch (error) {
    googleLimited = error instanceof HttpError && (error.status === 429 || error.status === 403);
  }
  try {
    const meta = parseOpenLibrary(
      await getJson(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn13}&format=json&jscmd=data`, timeoutMs),
      isbn13,
    );
    if (meta) return { meta, googleLimited };
  } catch {
    // Fall through to the Indonesian catalogue.
  }
  let meta = await lookupOneSearch(isbn13);
  const isbn10 = isbn13To10(isbn13);
  if (!meta && isbn10) meta = await lookupOneSearch(isbn10);
  return { meta, googleLimited };
}

export async function lookupIsbn(isbn13: string, timeoutMs = 7000): Promise<IsbnMetadata | null> {
  return (await lookupIsbnDetailed(isbn13, timeoutMs)).meta;
}

// ─── ISSN (magazines, journals, newspapers) ─────────────────────────────────

function issnCheckChar(first7: string): string {
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += Number(first7[i]) * (8 - i);
  const check = (11 - (sum % 11)) % 11;
  return check === 10 ? "X" : String(check);
}

/**
 * Returns a valid ISSN as "1234-567X" from a typed ISSN in any formatting, or
 * from a serial's EAN-13 barcode (977 + 7 ISSN digits + 2 variant digits +
 * check digit). Returns null otherwise.
 */
export function normalizeIssn(raw: string): string | null {
  const cleaned = raw.toUpperCase().replace(/^ISSN:?/, "").replace(/[^0-9X]/g, "");

  if (cleaned.length === 13 && /^977\d{10}$/.test(cleaned)) {
    if (ean13CheckDigit(cleaned.slice(0, 12)) !== Number(cleaned[12])) return null;
    const first7 = cleaned.slice(3, 10);
    return `${first7.slice(0, 4)}-${first7.slice(4)}${issnCheckChar(first7)}`;
  }

  if (cleaned.length === 8 && /^\d{7}[\dX]$/.test(cleaned)) {
    if (issnCheckChar(cleaned.slice(0, 7)) !== cleaned[7]) return null;
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  }

  return null;
}

export type PublicationId = { kind: "isbn"; value: string } | { kind: "issn"; value: string };

/** Classifies a scanned or typed code as a book ISBN or a serial ISSN. */
export function parsePublicationId(raw: string): PublicationId | null {
  const isbn = normalizeIsbn(raw);
  if (isbn) return { kind: "isbn", value: isbn };
  const issn = normalizeIssn(raw);
  if (issn) return { kind: "issn", value: issn };
  return null;
}

/** True for a stored identifier that is an ISSN ("1234-567X"). */
export function isIssn(value: string | null | undefined): boolean {
  return Boolean(value && normalizeIssn(value) && !normalizeIsbn(value));
}

/** Same publication identifier regardless of formatting (ISBN-10/13, hyphens). */
export function samePublicationId(stored: string, id: PublicationId): boolean {
  const parsed = parsePublicationId(stored);
  if (parsed) return parsed.kind === id.kind && parsed.value === id.value;
  return stored.replace(/[^0-9X]/gi, "").toUpperCase() === id.value.replace(/-/g, "");
}

export interface IssnMetadata {
  title: string;
  publisher?: string;
  source: "Crossref" | "OneSearch Perpusnas";
}

/** Parses a Crossref `journals/{issn}` response (scholarly journals only). */
export function parseCrossrefJournal(payload: unknown): IssnMetadata | null {
  const message = (payload as { message?: Record<string, unknown> })?.message;
  if (!message || typeof message.title !== "string" || !message.title) return null;
  return {
    title: message.title,
    publisher: typeof message.publisher === "string" ? message.publisher : undefined,
    source: "Crossref",
  };
}

/**
 * Looks a serial up by ISSN. Only scholarly journals are generally known;
 * popular magazines are not, and the caller falls back to manual entry or to
 * an issue of the same magazine already in the collection.
 */
export async function lookupIssn(issn: string, timeoutMs = 7000): Promise<IssnMetadata | null> {
  try {
    const journal = parseCrossrefJournal(await getJson(`https://api.crossref.org/journals/${issn}`, timeoutMs));
    if (journal) return journal;
  } catch {
    // Popular magazines are not in Crossref; try the Indonesian catalogue.
  }
  const found = await lookupOneSearch(issn);
  return found ? { title: found.title, source: "OneSearch Perpusnas" } : null;
}

// ─── Library sticker barcodes (one per physical copy) ───────────────────────

/**
 * Normalises a library inventory barcode (Code 39 / 128 / ITF / Codabar
 * sticker): trims, drops Code 39 `*` start/stop marks, upper-cases. Leading
 * zeros are kept, they are part of the number. Null when it can't be one.
 */
export function normalizeCopyBarcode(raw: string): string | null {
  const value = raw.trim().replace(/^\*+|\*+$/g, "").trim().toUpperCase().replace(/\s+/g, " ");
  return /^[A-Z0-9][A-Z0-9 ./+$%-]{0,39}$/.test(value) ? value : null;
}

export type ScanResult =
  | (PublicationId & {
      /** Typed digits that also form a valid sticker number (e.g. a 10-digit ISBN-10 look-alike). */
      copyFallback?: string;
    })
  | { kind: "copy"; value: string };

/**
 * Classifies anything the scanner reads: a book ISBN or magazine ISSN when
 * the checksum says so, otherwise the library's own sticker barcode.
 * `fromSticker` is set when the camera saw a sticker symbology (Code 39 etc.),
 * so digits that happen to pass an ISBN-10 checksum stay a sticker number.
 */
export function classifyScan(raw: string, fromSticker = false): ScanResult | null {
  const copy = normalizeCopyBarcode(raw);
  if (fromSticker) return copy ? { kind: "copy", value: copy } : null;
  const id = parsePublicationId(raw);
  if (id) {
    // A 13-digit EAN is unambiguous; anything shorter may be a sticker number.
    const digits = raw.replace(/[^0-9Xx]/g, "");
    return copy && digits.length < 13 ? { ...id, copyFallback: copy } : id;
  }
  return copy ? { kind: "copy", value: copy } : null;
}
