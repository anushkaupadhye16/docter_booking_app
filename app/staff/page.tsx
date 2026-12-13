import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import {
  addDays,
  clinicNow,
  formatDateShort,
  formatTime,
  isClosedDay,
  isStaffViewableDate,
  nextOpenDay,
  previousOpenDay,
  STAFF_DAYS_AHEAD,
  STAFF_DAYS_BACK,
} from "@/lib/clinic";
import { getQueue, nextUp, type QueueEntry, type QueueStatus } from "@/lib/queue";
import { getStaffSession } from "@/lib/supabase-staff";
import { Card, Skeleton } from "../ui/chrome";
import { ChevronIcon } from "../ui/icons";
import { setQueueStatus, signOut } from "./actions";
import { ActionButton, AutoRefresh } from "./queue-client";
import { StaffHeader } from "./staff-header";

export const metadata: Metadata = {
  title: "Queue · City Clinic",
  robots: { index: false, follow: false },
};

export default function StaffQueuePage({ searchParams }: PageProps<"/staff">) {
  return (
    <Suspense fallback={<QueueSkeleton />}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}

function QueueSkeleton() {
  return (
    <>
      <StaffHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5" role="status" aria-label="Loading queue">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-28 rounded-2xl" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </main>
    </>
  );
}

const STATUS_LABEL: Record<QueueStatus, string> = {
  waiting: "Waiting",
  arrived: "Arrived",
  seen: "Seen",
  no_show: "No-show",
};

const STATUS_BADGE: Record<QueueStatus, string> = {
  waiting: "bg-slate-200 text-slate-800",
  arrived: "bg-blue-100 text-blue-900",
  seen: "bg-green-100 text-green-900",
  no_show: "bg-amber-100 text-amber-900",
};

async function Queue({ searchParams }: { searchParams: PageProps<"/staff">["searchParams"] }) {
  const session = await getStaffSession();
  const params = await searchParams;
  const requested = typeof params.date === "string" ? params.date : undefined;
  if (session.state === "signed_out") {
    // Come back to the same day after signing in.
    redirect(requested ? `/staff/login?next=${encodeURIComponent(`/staff?date=${requested}`)}` : "/staff/login");
  }

  if (session.state === "not_staff") {
    return (
      <>
        <StaffHeader />
        <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pt-8">
          <Card className="border-amber-300 bg-amber-50 text-lg text-amber-900">
            <p role="alert">This account doesn&apos;t have staff access. Ask the clinic admin to add you.</p>
          </Card>
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-14 w-full rounded-xl bg-slate-900 text-lg font-semibold text-white active:bg-slate-800"
            >
              Sign out
            </button>
          </form>
        </main>
      </>
    );
  }

  await io();
  const { date: today, minutes } = clinicNow(new Date());
  // ?date=YYYY-MM-DD picks the day; anything invalid or out of range falls back to today.
  const date = requested && isStaffViewableDate(requested, today) ? requested : today;
  const isToday = date === today;
  const queue = await getQueue(session.db, date);
  const next = isToday ? nextUp(queue) : undefined;
  const prev = previousOpenDay(date);
  const following = nextOpenDay(date);
  const canGoBack = prev >= addDays(today, -STAFF_DAYS_BACK);
  const canGoForward = following <= addDays(today, STAFF_DAYS_AHEAD);
  const [weekday, dayMonth] = formatDateShort(date).split(", "); // "Wednesday", "16 December"
  const count = (s: QueueStatus) => queue.filter((e) => e.status === s).length;
  const updatedAt = formatTime(`${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`);

  return (
    <>
      <StaffHeader showSignOut />
      <AutoRefresh />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-5 pb-10">
        <nav aria-label="Choose day" className="flex items-center gap-2">
          <DayArrow date={canGoBack ? prev : null} direction="previous" />
          <div className="flex min-w-0 flex-1 flex-col items-center text-center">
            <h1 className="flex flex-col leading-tight text-slate-900">
              <span className="text-lg font-semibold text-slate-600">{weekday}</span>
              <span className="text-2xl font-bold">{dayMonth}</span>
            </h1>
            {isToday ? (
              <span className="mt-1 rounded-full bg-green-100 px-3 py-0.5 text-base font-semibold text-green-900">
                Today
              </span>
            ) : (
              <Link
                href="/staff"
                className="mt-1 flex min-h-12 items-center rounded-xl px-3 text-lg font-semibold text-blue-800 underline underline-offset-4"
              >
                Back to today
              </Link>
            )}
          </div>
          <DayArrow date={canGoForward ? following : null} direction="next" />
        </nav>
        <p className="-mt-2 text-center text-base text-slate-600" aria-live="polite">
          {isToday ? "" : "View only · "}Updated {updatedAt} · auto-refreshes
        </p>

        <dl className="grid grid-cols-4 gap-2">
          {(
            [
              ["Waiting", count("waiting"), "text-slate-900"],
              ["Arrived", count("arrived"), "text-blue-800"],
              ["Seen", count("seen"), "text-green-800"],
              ["No-show", count("no_show"), "text-amber-800"],
            ] as const
          ).map(([label, n, colour]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
              <dd className={`text-3xl font-bold ${colour}`}>{n}</dd>
              <dt className="text-base text-slate-600">{label}</dt>
            </div>
          ))}
        </dl>

        {queue.length === 0 ? (
          <Card className="text-center text-lg text-slate-700">
            {isClosedDay(date) ? "Closed on Sundays." : isToday ? "No bookings today." : "No bookings on this day."}
          </Card>
        ) : (
          <>
            {next && (
              <section aria-labelledby="next-heading" className="rounded-2xl bg-blue-700 p-5 text-white shadow-md">
                <h2 id="next-heading" className="text-base font-semibold tracking-wide text-blue-100 uppercase">
                  Next up · {STATUS_LABEL[next.status]}
                </h2>
                <p className="mt-1 text-3xl font-bold">{next.name}</p>
                <p className="text-xl text-blue-100">
                  {formatTime(next.time)} · {next.phone}
                </p>
              </section>
            )}

            <section aria-labelledby="list-heading" className="flex flex-col gap-3">
              <h2 id="list-heading" className="text-xl font-bold text-slate-900">
                All {queue.length} {queue.length === 1 ? "booking" : "bookings"}
              </h2>
              <ol className="flex flex-col gap-3">
                {queue.map((entry) => (
                  <QueueRow key={entry.id} entry={entry} isNext={entry.id === next?.id} canAct={isToday} />
                ))}
              </ol>
            </section>
          </>
        )}
      </main>
    </>
  );
}

function DayArrow({ date, direction }: { date: string | null; direction: "previous" | "next" }) {
  const label = direction === "previous" ? "Previous day" : "Next day";
  const icon = <ChevronIcon className={`size-7 ${direction === "previous" ? "rotate-180" : ""}`} />;
  const base = "flex size-14 shrink-0 items-center justify-center rounded-2xl border-2";
  if (!date) {
    return (
      <span aria-hidden className={`${base} border-slate-200 text-slate-300`}>
        {icon}
      </span>
    );
  }
  return (
    <Link
      href={`/staff?date=${date}`}
      aria-label={`${label}: ${formatDateShort(date)}`}
      className={`${base} border-slate-300 bg-white text-slate-900 shadow-sm active:bg-slate-100`}
    >
      {icon}
    </Link>
  );
}

function QueueRow({ entry, isNext, canAct }: { entry: QueueEntry; isNext: boolean; canAct: boolean }) {
  const finished = entry.status === "seen" || entry.status === "no_show";
  return (
    <li
      className={`rounded-2xl border bg-white p-4 shadow-sm ${
        isNext ? "border-2 border-blue-700" : "border-slate-200"
      } ${finished ? "opacity-70" : ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xl font-bold text-slate-900">{formatTime(entry.time)}</p>
        <span className={`shrink-0 rounded-full px-3 py-1 text-base font-semibold ${STATUS_BADGE[entry.status]}`}>
          {STATUS_LABEL[entry.status]}
        </span>
      </div>
      <p
        className={`mt-1 text-xl font-semibold break-words text-slate-900 ${finished ? "line-through decoration-2" : ""}`}
      >
        {entry.name}
      </p>
      <p className="text-lg text-slate-600">{entry.phone}</p>

      {canAct && (
        <div className="mt-3 flex gap-2">
          {entry.status === "waiting" && (
            <>
              <StatusForm id={entry.id} status="arrived" label="Arrived" tone="primary" />
              <StatusForm id={entry.id} status="no_show" label="No-show" tone="warn" />
            </>
          )}
          {entry.status === "arrived" && <StatusForm id={entry.id} status="seen" label="Seen" tone="success" />}
          {finished && <StatusForm id={entry.id} status="waiting" label="Undo" tone="plain" />}
        </div>
      )}
    </li>
  );
}

function StatusForm({
  id,
  status,
  label,
  tone,
}: {
  id: string;
  status: QueueStatus;
  label: string;
  tone: "primary" | "success" | "warn" | "plain";
}) {
  return (
    <form action={setQueueStatus} className="flex-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <ActionButton label={label} tone={tone} />
    </form>
  );
}
