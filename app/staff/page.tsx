import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { clinicNow, formatDateShort, formatTime, isValidDate } from "@/lib/clinic";
import { getQueue, nextUp, type QueueEntry, type QueueStatus } from "@/lib/queue";
import { getStaffSession } from "@/lib/supabase-staff";
import { Card, Skeleton } from "../ui/chrome";
import { setQueueStatus, signOut } from "./actions";
import { ActionButton, AutoRefresh } from "./queue-client";
import { StaffHeader } from "./staff-header";

export const metadata: Metadata = {
  title: "Today's queue · City Clinic",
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
  if (session.state === "signed_out") redirect("/staff/login");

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
  const { date: realToday, minutes } = clinicNow(new Date());
  // Development only: /staff?date=YYYY-MM-DD previews another day's queue. Ignored in production.
  const params = await searchParams;
  const preview =
    process.env.NODE_ENV === "development" && typeof params.date === "string" && isValidDate(params.date)
      ? params.date
      : null;
  const today = preview ?? realToday;
  const queue = await getQueue(session.db, today);
  const next = nextUp(queue);
  const count = (s: QueueStatus) => queue.filter((e) => e.status === s).length;
  const updatedAt = formatTime(`${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`);

  return (
    <>
      <StaffHeader showSignOut />
      <AutoRefresh />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-5 pb-10">
        {preview && (
          <p className="rounded-xl bg-purple-100 px-4 py-2 text-base font-semibold text-purple-900">
            Development preview: showing {formatDateShort(preview)}. Not available on the live site.
          </p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{preview ? "Queue" : "Today\u2019s queue"}</h1>
            <p className="text-lg text-slate-600">{formatDateShort(today)}</p>
          </div>
          <p className="text-base text-slate-600" aria-live="polite">
            Updated {updatedAt} · refreshes every 30 s
          </p>
        </div>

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
          <Card className="text-center text-lg text-slate-700">No bookings today.</Card>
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
                  <QueueRow key={entry.id} entry={entry} isNext={entry.id === next?.id} />
                ))}
              </ol>
            </section>
          </>
        )}
      </main>
    </>
  );
}

function QueueRow({ entry, isNext }: { entry: QueueEntry; isNext: boolean }) {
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
