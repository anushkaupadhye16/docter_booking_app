-- Staff queue: queue progress per booking, a staff list, and database rules
-- so that only staff accounts can see bookings and update queue progress.
-- Safe to run more than once.

-- 1. Queue progress, separate from booking status.
--    status        = booked | cancelled   (decides whether the slot is taken)
--    queue_status  = waiting | arrived | seen | no_show   (what happened on the day)
alter table public.appointments
  add column if not exists queue_status text not null default 'waiting',
  add column if not exists queue_updated_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'queue_status_valid') then
    alter table public.appointments
      add constraint queue_status_valid
      check (queue_status in ('waiting', 'arrived', 'seen', 'no_show'));
  end if;
end $$;

-- 2. Staff list. Only accounts listed here count as staff.
create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;   -- no policies: not readable through the API
revoke all on table public.staff from anon, authenticated;

-- 3. is_staff(): true if the logged-in account is on the staff list.
--    security definer lets it read the staff table on the caller's behalf.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;

-- 4. Access rules on appointments for logged-in accounts.
drop policy if exists "staff can read appointments" on public.appointments;
create policy "staff can read appointments"
  on public.appointments for select
  to authenticated
  using ((select public.is_staff()));

drop policy if exists "staff can update queue progress" on public.appointments;
create policy "staff can update queue progress"
  on public.appointments for update
  to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

-- 5. Column permissions: staff can read everything, but can only change
--    queue progress, never names, phones, dates, times or booking status.
grant select on table public.appointments to authenticated;
grant update (queue_status, queue_updated_at) on table public.appointments to authenticated;

-- Fast lookup of a day's queue.
create index if not exists appointments_by_day on public.appointments (slot_date, slot_time);
