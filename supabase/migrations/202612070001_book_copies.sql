-- Library sticker barcodes: each physical copy carries the library's own
-- inventory barcode (Code 39 / Code 128 / ITF / Codabar, e.g. *0000021570*),
-- separate from the publisher's ISBN. Scanning one finds its title.

begin;

create table if not exists public.book_copies (
  id         bigserial primary key,
  book_id    integer not null references public.books(id) on delete cascade,
  barcode    text not null check (barcode ~ '^[A-Z0-9][A-Z0-9 ./+$%-]{0,39}$'),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null
);

create unique index if not exists book_copies_barcode_key on public.book_copies (barcode);
create index if not exists book_copies_book_id_idx on public.book_copies (book_id);

comment on table public.book_copies is
  'Library inventory barcodes (stickers) of physical copies; barcode is stored normalised (upper case, no * start/stop)';

alter table public.book_copies enable row level security;

drop policy if exists "Staff read book copies" on public.book_copies;
drop policy if exists "Staff add book copies" on public.book_copies;
drop policy if exists "Staff remove book copies" on public.book_copies;

create policy "Staff read book copies"
  on public.book_copies for select to authenticated
  using (public.is_library_staff());

create policy "Staff add book copies"
  on public.book_copies for insert to authenticated
  with check (public.is_library_staff());

create policy "Staff remove book copies"
  on public.book_copies for delete to authenticated
  using (public.is_library_staff());

revoke all on public.book_copies from anon;
grant select, insert, delete on public.book_copies to authenticated;
grant usage on sequence public.book_copies_id_seq to authenticated;

commit;
