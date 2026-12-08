import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeIsbn, parseGoogleBooks, parseOpenLibrary } from "../src/lib/isbn.ts";

test("accepts valid ISBN-13 in any common formatting", () => {
  assert.equal(normalizeIsbn("9789793062792"), "9789793062792");
  assert.equal(normalizeIsbn("978-979-3062-79-2"), "9789793062792");
  assert.equal(normalizeIsbn("ISBN 978 979 3062 79 2"), "9789793062792");
  assert.equal(normalizeIsbn("ISBN-13: 978-0-306-40615-7"), "9780306406157");
});

test("converts ISBN-10 (including X check digit) to ISBN-13", () => {
  assert.equal(normalizeIsbn("0-306-40615-2"), "9780306406157");
  assert.equal(normalizeIsbn("080442957X"), "9780804429573");
});

test("rejects wrong check digits and non-book barcodes", () => {
  assert.equal(normalizeIsbn("9789793062793"), null); // bad check digit
  assert.equal(normalizeIsbn("0-306-40615-3"), null); // bad ISBN-10
  assert.equal(normalizeIsbn("8992696404725"), null); // valid EAN-13 product, not a book
  assert.equal(normalizeIsbn("12345"), null);
  assert.equal(normalizeIsbn(""), null);
});

test("parses a Google Books response", () => {
  const meta = parseGoogleBooks({
    totalItems: 1,
    items: [{
      volumeInfo: {
        title: "Laskar Pelangi",
        authors: ["Andrea Hirata"],
        publisher: "Bentang Pustaka",
        publishedDate: "2005-09",
        pageCount: 529,
        description: "Novel tentang sepuluh anak Belitong.",
        imageLinks: { thumbnail: "http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api" },
      },
    }],
  });
  assert.deepEqual(meta, {
    title: "Laskar Pelangi",
    author: "Andrea Hirata",
    publisher: "Bentang Pustaka",
    year: 2005,
    pages: 529,
    description: "Novel tentang sepuluh anak Belitong.",
    coverUrl: "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&source=gbs_api",
    source: "Google Books",
  });
});

test("treats an empty Google Books result as not found", () => {
  assert.equal(parseGoogleBooks({ totalItems: 0 }), null);
  assert.equal(parseGoogleBooks(null), null);
});

test("parses an Open Library response", () => {
  const meta = parseOpenLibrary({
    "ISBN:9780306406157": {
      title: "Body and soul",
      subtitle: "a study",
      authors: [{ name: "Ada Lovelace" }, { name: "Alan Turing" }],
      publishers: [{ name: "Plenum Press" }],
      publish_date: "1981",
      number_of_pages: 280,
      cover: { medium: "http://covers.openlibrary.org/b/id/1-M.jpg" },
    },
  }, "9780306406157");
  assert.deepEqual(meta, {
    title: "Body and soul: a study",
    author: "Ada Lovelace, Alan Turing",
    publisher: "Plenum Press",
    year: 1981,
    pages: 280,
    coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
    source: "Open Library",
  });
  assert.equal(parseOpenLibrary({}, "9780306406157"), null);
});

import { normalizeIssn, parsePublicationId, samePublicationId, isIssn, parseCrossrefJournal } from "../src/lib/isbn.ts";

test("validates typed ISSNs, including X check characters", () => {
  assert.equal(normalizeIssn("0317-8471"), "0317-8471");
  assert.equal(normalizeIssn("ISSN 0378-5955"), "0378-5955");
  assert.equal(normalizeIssn("2049-3630"), "2049-3630");
  assert.equal(normalizeIssn("0000-006X"), "0000-006X");
  assert.equal(normalizeIssn("0317-8472"), null); // bad check character
});

test("extracts the ISSN from a serial's 977 barcode", () => {
  // 977 + 0317847 + 00 + EAN check digit
  assert.equal(normalizeIssn("9770317847001"), "0317-8471");
  assert.equal(normalizeIssn("9770317847002"), null); // bad EAN check digit
});

test("classifies codes as ISBN or ISSN", () => {
  assert.deepEqual(parsePublicationId("978-979-3062-79-2"), { kind: "isbn", value: "9789793062792" });
  assert.deepEqual(parsePublicationId("9770317847001"), { kind: "issn", value: "0317-8471" });
  assert.equal(parsePublicationId("8992696404725"), null);
  assert.equal(isIssn("0317-8471"), true);
  assert.equal(isIssn("9789793062792"), false);
});

test("matches stored identifiers regardless of formatting", () => {
  assert.equal(samePublicationId("978-979-3062-79-2", { kind: "isbn", value: "9789793062792" }), true);
  assert.equal(samePublicationId("03178471", { kind: "issn", value: "0317-8471" }), true);
  assert.equal(samePublicationId("0317-8471", { kind: "isbn", value: "9789793062792" }), false);
});

test("parses a Crossref journal response", () => {
  assert.deepEqual(parseCrossrefJournal({ message: { title: "Jurnal Pendidikan", publisher: "Universitas X" } }),
    { title: "Jurnal Pendidikan", publisher: "Universitas X", source: "Crossref" });
  assert.equal(parseCrossrefJournal({ status: "error" }), null);
});

test("reports Google's daily limit separately from a book that is not found", async () => {
  const { lookupIsbnDetailed } = await import("../src/lib/isbn.ts");
  const realFetch = globalThis.fetch;
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  try {
    globalThis.fetch = async (url) =>
      String(url).includes("googleapis") ? json({ error: { code: 429 } }, 429) : json({});
    assert.deepEqual(await lookupIsbnDetailed("9789795450085"), { meta: null, googleLimited: true });

    globalThis.fetch = async (url) => (String(url).includes("googleapis") ? json({ totalItems: 0 }) : json({}));
    assert.deepEqual(await lookupIsbnDetailed("9789795450085"), { meta: null, googleLimited: false });
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("library sticker barcodes are kept apart from ISBN/ISSN", async () => {
  const { classifyScan, normalizeCopyBarcode } = await import("../src/lib/isbn.ts");
  assert.deepEqual(classifyScan("*0000021570*"), { kind: "copy", value: "0000021570" });
  assert.deepEqual(classifyScan(" inv-2024/015 "), { kind: "copy", value: "INV-2024/015" });
  assert.deepEqual(classifyScan("9789795450085"), { kind: "isbn", value: "9789795450085" });
  assert.deepEqual(classifyScan("9770317847001"), { kind: "issn", value: "0317-8471" });
  assert.equal(normalizeCopyBarcode("**"), null);
  assert.equal(normalizeCopyBarcode("buku#1"), null);
  assert.equal(classifyScan(""), null);
});

test("classifyScan keeps sticker symbologies as stickers even when digits pass ISBN-10", async () => {
  const { classifyScan } = await import("../src/lib/isbn.ts");
  // 0000021571 has a valid ISBN-10 checksum.
  assert.deepEqual(classifyScan("0000021571", true), { kind: "copy", value: "0000021571" });
  const typed = classifyScan("0000021571");
  assert.equal(typed.kind, "isbn");
  assert.equal(typed.copyFallback, "0000021571");
  assert.equal(classifyScan("9786020332956").copyFallback, undefined);
});

const ONESEARCH_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://purl.org/dc/elements/1.1/" version="2.0"><channel>
<title>Results for 9789795450085</title>
<item><title>Manajemen proyek</title><link>https://onesearch.id/Record/IOS2847.INLIS000000000050666</link><author>Santoso, Budi</author><dc:format>Other</dc:format><dc:creator>Santoso, Budi</dc:creator></item>
<item><title>MANAJEMEN PROYEK</title><author>BUDI SANTOSA</author><dc:format>Book:Book</dc:format><dc:date>2003</dc:date></item>
<item><title>Manajemen proyek /</title><author>Santosa, Budi, 1965-</author><dc:date>2003</dc:date></item>
<item><title>Statistika &amp; probabilitas</title><author>Lain, Orang</author><dc:date>1999</dc:date></item>
</channel></rss>`;

test("parses OneSearch RSS and picks the title most libraries agree on", async () => {
  const { parseOneSearchRss } = await import("../src/lib/isbn.ts");
  const meta = parseOneSearchRss(ONESEARCH_RSS);
  assert.equal(meta.title, "Manajemen proyek");
  assert.equal(meta.author, "Budi Santoso");
  assert.equal(meta.year, 2003);
  assert.equal(meta.source, "OneSearch Perpusnas");
  assert.equal(parseOneSearchRss("<rss><channel><title>Results</title></channel></rss>"), null);
});

test("shouting-only records are title-cased; entities decoded", async () => {
  const { parseOneSearchRss } = await import("../src/lib/isbn.ts");
  const meta = parseOneSearchRss(`<rss><channel><item><title>BOBO : MAJALAH ANAK &amp; REMAJA</title><author>KOMPAS GRAMEDIA</author></item></channel></rss>`);
  assert.equal(meta.title, "Bobo : Majalah Anak & Remaja");
  assert.equal(meta.author, "Kompas Gramedia");
});

test("isbn13To10 converts 978 ISBNs only", async () => {
  const { isbn13To10 } = await import("../src/lib/isbn.ts");
  assert.equal(isbn13To10("9789795450085"), "9795450085");
  assert.equal(isbn13To10("9780306406157"), "0306406152");
  assert.equal(isbn13To10("9791234567896"), null);
});

test("lookupIsbnDetailed falls back to OneSearch when Google and Open Library have nothing", async () => {
  const { lookupIsbnDetailed } = await import("../src/lib/isbn.ts");
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes("googleapis")) return new Response(JSON.stringify({ totalItems: 0 }), { status: 200 });
    if (String(url).includes("openlibrary")) return new Response("{}", { status: 200 });
    return new Response(ONESEARCH_RSS, { status: 200 });
  };
  try {
    const { meta } = await lookupIsbnDetailed("9789795450085");
    assert.equal(meta.title, "Manajemen proyek");
    assert.ok(calls.some((u) => u.startsWith("https://onesearch.id/Search/Results?lookfor=9789795450085")));
  } finally {
    globalThis.fetch = original;
  }
});
