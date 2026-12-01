-- Staff push notifications (Firebase Cloud Messaging).
--
-- * push_tokens: one row per staff phone, written only through the RPCs below.
-- * A new public borrow request, and a daily 07:05 WIB check for loans due
--   today or tomorrow, call the `notify-staff` Edge Function through pg_net.
-- * The function authenticates the call with a random secret kept in Vault.
--
-- Requires the `notify-staff` Edge Function (supabase/functions/notify-staff)
-- with JWT verification off and the FCM_SERVICE_ACCOUNT secret set.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

begin;

create table if not exists public.push_tokens (
  token      text primary key check (length(token) between 20 and 4096),
  user_id    uuid not null references auth.users(id) on delete cascade,
  platform   text not null default 'android' check (platform in ('android')),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_id_idx on public.push_tokens (user_id);

-- No policies: clients go through the RPCs, the Edge Function uses service_role.
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

create or replace function public.register_push_token(p_token text, p_platform text default 'android')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_library_staff() then
    raise exception 'Hanya staf perpustakaan yang menerima notifikasi';
  end if;
  insert into public.push_tokens (token, user_id, platform, updated_at)
  values (btrim(p_token), auth.uid(), p_platform, now())
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;

create or replace function public.unregister_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = btrim(p_token) and user_id = auth.uid();
$$;

revoke all on function public.register_push_token(text, text) from public, anon;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

-- Tokens of current staff only (a demoted account stops receiving at once).
create or replace function public.staff_push_tokens()
returns table (token text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.token
  from public.push_tokens t
  join public.profiles p on p.id = t.user_id
  where p.role in ('admin', 'librarian');
$$;

create or replace function public.push_secret_matches(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'notify_staff_secret' and decrypted_secret = p_secret
  );
$$;

revoke all on function public.staff_push_tokens() from public, anon, authenticated;
revoke all on function public.push_secret_matches(text) from public, anon, authenticated;
grant execute on function public.staff_push_tokens() to service_role;
grant execute on function public.push_secret_matches(text) to service_role;

-- ── Vault: function URL and shared secret ─────────────────────────────────
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'project_url') then
    -- This project's public API URL (the same value ships inside the app).
    perform vault.create_secret('https://kptnxmdergqdbgjxgong.supabase.co', 'project_url',
      'Base URL used by pg_net to reach Edge Functions');
  end if;
  if not exists (select 1 from vault.secrets where name = 'notify_staff_secret') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'notify_staff_secret', 'Shared secret between the database and notify-staff');
  end if;
end;
$$;

-- ── Sending ───────────────────────────────────────────────────────────────
create or replace function public.notify_staff_push(p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (select 1 from public.push_tokens) then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'notify_staff_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/functions/v1/notify-staff',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    body := p_payload,
    timeout_milliseconds := 8000
  );
exception when others then
  -- A notification must never block a borrow request.
  raise warning 'notify_staff_push: %', sqlerrm;
end;
$$;

revoke all on function public.notify_staff_push(jsonb) from public, anon, authenticated;

create or replace function public.notify_new_borrow_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify_staff_push(jsonb_build_object('type', 'new_request', 'borrowing_id', new.id));
  return new;
end;
$$;

revoke all on function public.notify_new_borrow_request() from public, anon, authenticated;

drop trigger if exists notify_new_borrow_request on public.borrowings;
create trigger notify_new_borrow_request
after insert on public.borrowings
for each row
when (new.status = 'pending')
execute function public.notify_new_borrow_request();

commit;

-- Every day at 00:05 UTC = 07:05 WIB. Re-running replaces the job.
select cron.schedule(
  'vireon-due-soon',
  '5 0 * * *',
  $$select public.notify_staff_push('{"type":"due_soon"}'::jsonb)$$
);
