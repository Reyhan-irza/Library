-- VIREON: close self-registration privilege escalation and scope every
-- table to library staff.
--
-- Before this migration:
--   * handle_new_user() trusted `raw_user_meta_data.role`, so anyone holding the
--     public anon key could call auth.signUp({ data: { role: 'admin' } }) and
--     become an admin. Every new account became staff by default.
--   * Table policies only checked `auth.role() = 'authenticated'`, so any
--     signed-up account could read student data and edit or delete anything.
--   * Users could update their own `profiles.role`.
--
-- After:
--   * Staff accounts come only from invites created by an admin
--     (admin_invite_staff). Sign-ups without an invite get no profile and no
--     access.
--   * Every table and storage policy requires is_library_staff(); staff
--     management requires is_library_admin().
--   * Only admins can change roles, and nobody can remove the last admin.

begin;

-- ── Role helpers ───────────────────────────────────────────────────────────

create or replace function public.is_library_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'librarian')
  );
$$;

create or replace function public.is_library_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_library_staff() from public;
revoke all on function public.is_library_admin() from public;
grant execute on function public.is_library_staff() to authenticated;
grant execute on function public.is_library_admin() to authenticated;

-- ── Staff invites ──────────────────────────────────────────────────────────

create table if not exists public.staff_invites (
  email       text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  name        text not null check (length(btrim(name)) between 1 and 120),
  role        text not null default 'librarian' check (role in ('admin', 'librarian')),
  invited_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

alter table public.staff_invites enable row level security;

drop policy if exists "Admins manage staff invites" on public.staff_invites;
create policy "Admins manage staff invites"
  on public.staff_invites for all to authenticated
  using (public.is_library_admin())
  with check (public.is_library_admin());

create or replace function public.admin_invite_staff(p_email text, p_name text, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_library_admin() then
    raise exception 'Akses ditolak';
  end if;
  if p_role not in ('admin', 'librarian') then
    raise exception 'Peran tidak valid';
  end if;

  insert into public.staff_invites (email, name, role, invited_by)
  values (lower(btrim(p_email)), btrim(p_name), p_role, auth.uid())
  on conflict (email) do update
    set name = excluded.name,
        role = excluded.role,
        invited_by = excluded.invited_by,
        created_at = now();
end;
$$;

revoke all on function public.admin_invite_staff(text, text, text) from public;
grant execute on function public.admin_invite_staff(text, text, text) to authenticated;

-- New auth users become staff only when an admin invited their email.
-- User-supplied metadata is never trusted for the role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invite public.staff_invites%rowtype;
begin
  select * into invite
  from public.staff_invites
  where email = lower(new.email)
  for update;

  if invite.email is null then
    return new;
  end if;

  insert into public.profiles (id, name, username, role)
  values (new.id, invite.name, split_part(new.email, '@', 1), invite.role)
  on conflict (id) do nothing;

  delete from public.staff_invites where email = invite.email;
  return new;
end;
$$;

-- ── Profiles: role changes are admin-only ──────────────────────────────────

create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null for the SQL editor / service role, which stay trusted.
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_library_admin() then
      raise exception 'Hanya admin yang dapat mengubah peran';
    end if;
    if old.role = 'admin' and (
      select count(*) from public.profiles where role = 'admin'
    ) <= 1 then
      raise exception 'Minimal harus ada satu admin';
    end if;
  end if;
  new.id := old.id;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

create or replace function public.guard_last_admin_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'admin' and (
    select count(*) from public.profiles where role = 'admin'
  ) <= 1 then
    raise exception 'Minimal harus ada satu admin';
  end if;
  return old;
end;
$$;

drop trigger if exists profiles_guard_last_admin on public.profiles;
create trigger profiles_guard_last_admin
  before delete on public.profiles
  for each row execute function public.guard_last_admin_delete();

-- ── Replace every table policy with staff-scoped ones ──────────────────────

do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles', 'categories', 'racks', 'books', 'members',
        'borrowings', 'favorites', 'activity_logs'
      )
  loop
    execute format('drop policy %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end;
$$;

alter table public.profiles      enable row level security;
alter table public.categories    enable row level security;
alter table public.racks         enable row level security;
alter table public.books         enable row level security;
alter table public.members       enable row level security;
alter table public.borrowings    enable row level security;
alter table public.favorites     enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles
create policy "Staff read profiles"
  on public.profiles for select to authenticated
  using (public.is_library_staff());
create policy "Staff update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_library_staff())
  with check (id = auth.uid());
create policy "Admins update any profile"
  on public.profiles for update to authenticated
  using (public.is_library_admin())
  with check (public.is_library_admin());
create policy "Admins delete profiles"
  on public.profiles for delete to authenticated
  using (public.is_library_admin() and id <> auth.uid());

-- Catalog and circulation: staff only. The public catalog, stats and borrow
-- requests go through SECURITY DEFINER RPCs and do not need table access.
create policy "Staff manage categories" on public.categories for all to authenticated
  using (public.is_library_staff()) with check (public.is_library_staff());
create policy "Staff manage racks" on public.racks for all to authenticated
  using (public.is_library_staff()) with check (public.is_library_staff());
create policy "Staff manage books" on public.books for all to authenticated
  using (public.is_library_staff()) with check (public.is_library_staff());
create policy "Staff manage members" on public.members for all to authenticated
  using (public.is_library_staff()) with check (public.is_library_staff());
create policy "Staff manage borrowings" on public.borrowings for all to authenticated
  using (public.is_library_staff()) with check (public.is_library_staff());

-- Favorites: each staff member manages their own.
create policy "Staff manage own favorites" on public.favorites for all to authenticated
  using (user_id = auth.uid() and public.is_library_staff())
  with check (user_id = auth.uid() and public.is_library_staff());

-- Activity log: readable by staff, append-only, and only as yourself.
create policy "Staff read activity" on public.activity_logs for select to authenticated
  using (public.is_library_staff());
create policy "Staff append own activity" on public.activity_logs for insert to authenticated
  with check (public.is_library_staff() and (user_id is null or user_id = auth.uid()));

-- ── Storage ────────────────────────────────────────────────────────────────

-- Book covers stay publicly viewable; only staff may change them.
drop policy if exists "Authenticated users can upload book covers" on storage.objects;
drop policy if exists "Authenticated users can update book covers" on storage.objects;
drop policy if exists "Authenticated users can delete book covers" on storage.objects;
drop policy if exists "Staff upload book covers" on storage.objects;
drop policy if exists "Staff update book covers" on storage.objects;
drop policy if exists "Staff delete book covers" on storage.objects;
create policy "Staff upload book covers" on storage.objects for insert to authenticated
  with check (bucket_id = 'book-covers' and public.is_library_staff());
create policy "Staff update book covers" on storage.objects for update to authenticated
  using (bucket_id = 'book-covers' and public.is_library_staff())
  with check (bucket_id = 'book-covers' and public.is_library_staff());
create policy "Staff delete book covers" on storage.objects for delete to authenticated
  using (bucket_id = 'book-covers' and public.is_library_staff());

-- Student photos are private: staff only, for every operation.
drop policy if exists "Authenticated users can view member photos" on storage.objects;
drop policy if exists "Authenticated users can upload member photos" on storage.objects;
drop policy if exists "Authenticated users can update member photos" on storage.objects;
drop policy if exists "Authenticated users can delete member photos" on storage.objects;
drop policy if exists "Staff view member photos" on storage.objects;
drop policy if exists "Staff upload member photos" on storage.objects;
drop policy if exists "Staff update member photos" on storage.objects;
drop policy if exists "Staff delete member photos" on storage.objects;
create policy "Staff view member photos" on storage.objects for select to authenticated
  using (bucket_id = 'member-photos' and public.is_library_staff());
create policy "Staff upload member photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'member-photos' and public.is_library_staff());
create policy "Staff update member photos" on storage.objects for update to authenticated
  using (bucket_id = 'member-photos' and public.is_library_staff())
  with check (bucket_id = 'member-photos' and public.is_library_staff());
create policy "Staff delete member photos" on storage.objects for delete to authenticated
  using (bucket_id = 'member-photos' and public.is_library_staff());

commit;
