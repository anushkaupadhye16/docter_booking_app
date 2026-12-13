import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getBookedTimes } from "@/lib/bookings";
import { formatDateCompact, formatTime, isSlotBookable } from "@/lib/clinic";
import { Card, PageShell, Skeleton } from "../ui/chrome";
import { ClockIcon } from "../ui/icons";
import { BookingForm } from "./booking-form";

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <PageShell step={2}>
      <h1 className="text-3xl font-bold text-slate-900">Your details</h1>
      <Suspense fallback={<DetailsSkeleton />}>
        <BookDetails searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

function DetailsSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading">
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-6 w-28" />
      <Skeleton className="h-14" />
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-14" />
    </div>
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
        <Card className="border-red-300 bg-red-50 text-lg text-red-900">
          <p role="alert">Sorry, this time is no longer available. Please pick another.</p>
        </Card>
        <Link
          href={date ? `/?date=${date}` : "/"}
          className="flex min-h-14 items-center justify-center rounded-xl bg-blue-700 text-lg font-semibold text-white active:bg-blue-800"
        >
          See free times
        </Link>
      </div>
    );
  }

  return (
    <>
      <Card className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <ClockIcon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-bold text-slate-900">{formatTime(time)}</p>
          <p className="text-lg text-slate-600">{formatDateCompact(date)} · 15 min</p>
        </div>
        <Link
          href={`/?date=${date}`}
          className="flex min-h-12 items-center px-2 text-lg font-semibold text-blue-800 underline underline-offset-4"
        >
          Change
        </Link>
      </Card>
      <BookingForm date={date} time={time} />
    </>
  );
}
