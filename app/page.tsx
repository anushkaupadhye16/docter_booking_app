import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getBookedTimesInRange } from "@/lib/bookings";
import {
  checkDate,
  clinicNow,
  dayParts,
  firstOpenDate,
  formatDateShort,
  formatTime,
  freeSlots,
  isMorning,
  lastBookableDate,
  upcomingOpenDays,
} from "@/lib/clinic";
import { Card, PageShell, Skeleton } from "./ui/chrome";
import { DayStrip, type DayOption } from "./ui/day-strip";
import { CalendarIcon, ChevronIcon, CloudSunIcon, SunIcon } from "./ui/icons";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <PageShell step={1}>
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Book a visit</h1>
        <p className="mt-1 text-lg text-slate-600">15 minutes · Monday to Saturday · 9 AM to 5 PM</p>
      </div>
      <Suspense fallback={<PickerSkeleton />}>
        <SlotPicker searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

function PickerSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading free times">
      <Skeleton className="h-6 w-32" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-20 shrink-0 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-2 h-6 w-40" />
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    </div>
  );
}

const MESSAGES = {
  invalid: "Please choose a date.",
  past: "That date has passed. Please choose today or a later date.",
  too_far: "You can book up to 30 days ahead. Please choose an earlier date.",
  closed: "We're closed on Sundays. Please choose another day.",
} as const;

async function SlotPicker({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  await io();
  const now = new Date();
  const { date: today } = clinicNow(now);
  const lastDate = lastBookableDate(today);
  const date = typeof params.date === "string" && params.date ? params.date : firstOpenDate(today);
  const check = checkDate(date, today);

  // One query for the whole strip plus the selected date (which may be further out).
  const stripDates = upcomingOpenDays(today);
  const rangeEnd = check.ok && date > stripDates.at(-1)! ? date : stripDates.at(-1)!;
  const booked = await getBookedTimesInRange(today, rangeEnd);

  const days: DayOption[] = stripDates.map((d) => ({
    date: d,
    ...dayParts(d),
    free: freeSlots(d, booked.get(d) ?? [], now).length,
  }));
  const slots = check.ok ? freeSlots(date, booked.get(date) ?? [], now) : [];
  const morning = slots.filter(isMorning);
  const afternoon = slots.filter((t) => !isMorning(t));
  const inStrip = stripDates.includes(date);

  return (
    <>
      <section aria-labelledby="day-heading" className="flex flex-col gap-3">
        <h2 id="day-heading" className="text-xl font-bold text-slate-900">
          Choose a day
        </h2>
        <DayStrip days={days} selected={date} />

        {/* Later dates (up to 30 days): the phone's own date picker. Works without JavaScript. */}
        <details open={!inStrip} className="group rounded-2xl border border-slate-200 bg-white">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 text-lg font-semibold text-blue-800 [&::-webkit-details-marker]:hidden">
            <CalendarIcon className="size-5" />
            Pick another date
            <ChevronIcon className="ml-auto size-5 transition-transform group-open:rotate-90" />
          </summary>
          <form method="get" action="/" className="flex flex-col gap-3 px-4 pb-4">
            <label htmlFor="date" className="text-base text-slate-700">
              Any day up to 30 days from today
            </label>
            <input
              id="date"
              name="date"
              type="date"
              required
              defaultValue={date}
              min={today}
              max={lastDate}
              className="min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg focus:border-blue-700 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-14 w-full rounded-xl bg-blue-700 px-6 text-lg font-semibold text-white active:bg-blue-800"
            >
              Show free times
            </button>
          </form>
        </details>
      </section>

      <section aria-labelledby="slots-heading" className="flex flex-col gap-4">
        {check.ok ? (
          <>
            <div>
              <h2 id="slots-heading" className="text-xl font-bold text-slate-900">
                {formatDateShort(date)}
              </h2>
              <p className="text-lg text-slate-600">
                {slots.length === 0
                  ? "No free times on this day"
                  : `${slots.length} free ${slots.length === 1 ? "time" : "times"} · tap one to book`}
              </p>
            </div>
            {slots.length === 0 ? (
              <Card className="bg-amber-50 text-lg text-amber-900">
                This day is fully booked. Please choose another day above.
              </Card>
            ) : (
              <>
                <SlotGroup label="Morning" icon={<SunIcon className="size-5" />} date={date} times={morning} />
                <SlotGroup
                  label="Afternoon"
                  icon={<CloudSunIcon className="size-5" />}
                  date={date}
                  times={afternoon}
                />
              </>
            )}
          </>
        ) : (
          <Card className="bg-amber-50 text-lg text-amber-900">
            <p id="slots-heading" role="alert">
              {MESSAGES[check.reason]}
            </p>
          </Card>
        )}
      </section>
    </>
  );
}

function SlotGroup({
  label,
  icon,
  date,
  times,
}: {
  label: string;
  icon: React.ReactNode;
  date: string;
  times: string[];
}) {
  if (times.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-700">
        {icon}
        {label}
      </h3>
      <ul className="grid grid-cols-3 gap-2.5">
        {times.map((time) => (
          <li key={time}>
            <Link
              href={`/book?date=${date}&time=${time}`}
              className="flex min-h-14 items-center justify-center rounded-xl border-2 border-blue-200 bg-white text-lg font-semibold text-blue-800 hover:border-blue-600 active:border-blue-700 active:bg-blue-700 active:text-white"
            >
              {formatTime(time)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
