-- VIREON: magazines and journals (ISSN) alongside books (ISBN).
--
-- A magazine keeps the same ISSN for every issue, so `isbn` can no longer be
-- unique on its own. Add an `edition` (issue number / date, e.g. "No. 12 /
-- 2026") and make (identifier, edition) unique instead. Books keep exactly one
-- row per ISBN because their edition is empty.

begin;

alter table public.books
  add column if not exists edition text
    check (edition is null or length(btrim(edition)) between 1 and 60);

alter table public.books drop constraint if exists books_isbn_key;

create unique index if not exists books_identifier_edition_key
  on public.books (isbn, coalesce(edition, ''));

comment on column public.books.isbn is 'ISBN-13 for books, or ISSN (1234-567X) for serials';
comment on column public.books.edition is 'Issue / edition of a serial, e.g. "No. 12 / 2026"; empty for books';

-- Same signature as before, so existing grants (anon, authenticated) stay.
create or replace function public.public_catalog_books(
  p_search text default null,
  p_category_id integer default null,
  p_available_only boolean default false
)
returns table (
  id integer,
  book_code text,
  isbn text,
  title text,
  author text,
  publisher text,
  publication_year integer,
  description text,
  pages integer,
  cover_url text,
  category_id integer,
  category_name text,
  rack_id integer,
  rack_name text,
  total_copies integer,
  available_copies integer,
  availability_status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    b.id,
    b.book_code,
    b.isbn,
    -- Serials show which issue this is, e.g. "Bobo — No. 12 / 2026".
    b.title || coalesce(' — ' || b.edition, ''),
    b.author,
    b.publisher,
    b.year,
    b.description,
    b.pages,
    b.cover_url,
    b.category_id,
    c.name,
    b.rack_id,
    r.name,
    b.stock,
    b.available_stock,
    case when b.available_stock > 0 then 'AVAILABLE' else 'OUT_OF_STOCK' end
  from public.books b
  left join public.categories c on c.id = b.category_id
  left join public.racks r on r.id = b.rack_id
  where
    (
      p_search is null
      or b.title ilike '%' || btrim(p_search) || '%'
      or coalesce(b.edition, '') ilike '%' || btrim(p_search) || '%'
      or b.author ilike '%' || btrim(p_search) || '%'
      or b.isbn ilike '%' || btrim(p_search) || '%'
      or coalesce(b.book_code, '') ilike '%' || btrim(p_search) || '%'
    )
    and (p_category_id is null or b.category_id = p_category_id)
    and (not p_available_only or b.available_stock > 0)
  order by b.title asc;
$$;

commit;
