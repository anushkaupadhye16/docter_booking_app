import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getBookedTimes } from "@/lib/bookings";
import {
  checkDate,
  clinicNow,
  firstOpenDate,
  formatDateLong,
  formatTime,
  freeSlots,
  lastBookableDate,
} from "@/lib/clinic";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <header>
        <h1 className="text-3xl font-bold">Book an appointment</h1>
        <p className="mt-1 text-lg text-slate-700">15-minute visits, Monday to Saturday, 9 AM to 5 PM.</p>
      </header>
      <Suspense fallback={<p className="text-lg">Loading times…</p>}>
        <SlotPicker searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const MESSAGES = {
  invalid: "Please choose a date.",
  past: "That date has passed. Please choose today or a later date.",
  too_far: "You can book up to 30 days ahead. Please choose an earlier date.",
  closed: "The clinic is closed on Sundays. Please choose another day.",
} as const;

async function SlotPicker({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  await io();
  const now = new Date();
  const { date: today } = clinicNow(now);
  const date = typeof params.date === "string" && params.date ? params.date : firstOpenDate(today);
  const check = checkDate(date, today);
  const slots = check.ok ? freeSlots(date, await getBookedTimes(date), now) : [];

  return (
    <>
      {/* Plain GET form: works without JavaScript and uses the phone's own date picker. */}
      <form method="get" action="/" className="flex flex-col gap-3">
        <label htmlFor="date" className="text-lg font-semibold">
          Choose a date
        </label>
        <input
          id="date"
          name="date"
          type="date"
          required
          defaultValue={date}
          min={today}
          max={lastBookableDate(today)}
          className="min-h-14 w-full rounded-xl border-2 border-slate-400 bg-white px-4 text-lg focus:border-blue-700 focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-14 w-full rounded-xl border-2 border-blue-700 bg-white px-6 text-xl font-semibold text-blue-800 active:bg-blue-50"
        >
          Show free times
        </button>
      </form>

      <section aria-labelledby="slots-heading" className="flex flex-col gap-3">
        {check.ok ? (
          <>
            <h2 id="slots-heading" className="text-xl font-bold">
              {formatDateLong(date)}
            </h2>
            {slots.length > 0 ? (
              <>
                <p className="text-lg text-slate-700">Tap a time to book it.</p>
                <ul className="grid grid-cols-2 gap-3 min-[380px]:grid-cols-3">
                  {slots.map((time) => (
                    <li key={time}>
                      <Link
                        href={`/book?date=${date}&time=${time}`}
                        className="flex min-h-14 items-center justify-center rounded-xl bg-blue-700 text-lg font-semibold text-white active:bg-blue-800"
                      >
                        {formatTime(time)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="rounded-xl bg-amber-50 p-4 text-lg text-amber-900">
                No free times on this day. Please try another date.
              </p>
            )}
          </>
        ) : (
          <p id="slots-heading" role="alert" className="rounded-xl bg-amber-50 p-4 text-lg text-amber-900">
            {MESSAGES[check.reason]}
          </p>
        )}
      </section>
    </>
  );
}
