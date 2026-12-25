-- Booking form table. Run in the Supabase SQL editor. Safe to run more than once.

create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  phone text not null,
  email text,
  service text not null,
  preferred_date date,
  brief text,
  source text
);

-- For a table that already exists: these fields are now optional on the form.
alter table public.booking_requests
  alter column email drop not null,
  alter column preferred_date drop not null,
  alter column brief drop not null;

-- Website visitors may add rows, but never read, change or delete them.
alter table public.booking_requests enable row level security;

revoke all on public.booking_requests from anon, authenticated;
grant insert on public.booking_requests to anon;

drop policy if exists "Website visitors can submit booking requests" on public.booking_requests;
create policy "Website visitors can submit booking requests"
  on public.booking_requests
  for insert
  to anon
  with check (
    char_length(name) between 1 and 120
    and char_length(phone) <= 24
    and char_length(coalesce(email, '')) <= 254
    and char_length(coalesce(brief, '')) <= 4000
  );
