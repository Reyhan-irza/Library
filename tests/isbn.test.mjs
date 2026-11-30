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
