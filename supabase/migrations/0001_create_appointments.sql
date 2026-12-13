-- Appointments: one row per booking.
-- Slot date/time are stored in the clinic's local time (Asia/Kolkata).
-- The database, not the app, guarantees that no slot is booked twice.

create table if not exists public.appointments (
  id            uuid primary key default gen_random_uuid(),
  slot_date     date not null,
  slot_time     time not null,
  patient_name  text not null,
  patient_phone text not null,
  status        text not null default 'booked',
  created_at    timestamptz not null default now(),

  -- Opening hours: first slot 09:00, last slot 16:45 (ends 17:00).
  constraint slot_within_opening_hours
    check (slot_time >= time '09:00' and slot_time <= time '16:45'),

  -- Slots start on the quarter hour, with no seconds.
  constraint slot_on_quarter_hour
    check (extract(minute from slot_time)::int % 15 = 0
           and extract(second from slot_time) = 0),

  -- Closed on Sundays (ISO day 7).
  constraint slot_not_on_sunday
    check (extract(isodow from slot_date) <> 7),

  constraint patient_name_length
    check (char_length(btrim(patient_name)) between 1 and 100),

  constraint patient_phone_format
    check (patient_phone ~ '^\+?[0-9]{10,15}$'),

  constraint status_valid
    check (status in ('booked', 'cancelled'))
);

-- THE rule: at most one active booking per slot.
-- Two simultaneous inserts for the same slot: one succeeds, the other
-- fails with error 23505 (unique_violation).
create unique index if not exists one_booking_per_slot
  on public.appointments (slot_date, slot_time)
  where status = 'booked';

-- Lock the table away from the browser. Only the server (secret key) can
-- read or write it. RLS on with no policies = no access for public keys.
alter table public.appointments enable row level security;
revoke all on table public.appointments from anon, authenticated;
