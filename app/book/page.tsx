import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getBookedTimes } from "@/lib/bookings";
import { formatDateLong, formatTime, isSlotBookable } from "@/lib/clinic";
import { BookingForm } from "./booking-form";

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <h1 className="text-3xl font-bold">Your details</h1>
      <Suspense fallback={<p className="text-lg">Loading…</p>}>
        <BookDetails searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function BookDetails({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  const params = await searchParams;
  const date = typeof params.date === "string" ? params.date : "";
  const time = typeof params.time === "string" ? params.time : "";

  await io();
  const available =
    isSlotBookable(date, time, new Date()) && !(await getBookedTimes(date)).includes(time);

  if (!available) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-lg text-red-900">
          Sorry, this time is not available. Please pick another.
        </p>
        <Link
          href={date ? `/?date=${date}` : "/"}
          className="flex min-h-14 items-center justify-center rounded-xl bg-blue-700 text-xl font-semibold text-white"
        >
          See available times
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl bg-blue-50 p-4">
        <p className="text-lg">{formatDateLong(date)}</p>
        <p className="text-3xl font-bold">{formatTime(time)}</p>
        <Link
          href={`/?date=${date}`}
          className="mt-2 inline-flex min-h-12 items-center text-lg font-semibold text-blue-800 underline underline-offset-4"
        >
          Change time
        </Link>
      </div>
      <BookingForm date={date} time={time} />
    </>
  );
}
