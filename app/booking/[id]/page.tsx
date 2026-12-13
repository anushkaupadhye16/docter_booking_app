import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBooking } from "@/lib/bookings";
import { CLINIC_NAME, formatDateShort, formatTime } from "@/lib/clinic";
import { Card, PageShell, Skeleton } from "../../ui/chrome";
import { CheckIcon } from "../../ui/icons";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function BookingPage({ params }: PageProps<"/booking/[id]">) {
  return (
    <PageShell step={3}>
      <Suspense fallback={<ConfirmationSkeleton />}>
        <Confirmation params={params} />
      </Suspense>
    </PageShell>
  );
}

function ConfirmationSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading your booking">
      <Skeleton className="size-20 rounded-full" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}

async function Confirmation({ params }: { params: PageProps<"/booking/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const booking = await getBooking(id);
  if (!booking) notFound();

  return (
    <>
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-green-600 text-white shadow-lg">
          <CheckIcon className="size-10" />
        </span>
        <h1 className="text-3xl font-bold text-slate-900">You&apos;re booked!</h1>
        <p className="text-lg text-slate-600">See you at {CLINIC_NAME}.</p>
      </div>

      <Card className="flex flex-col gap-4 p-5">
        <div className="text-center">
          <p className="text-lg text-slate-600">{formatDateShort(booking.date)}</p>
          <p className="text-4xl font-bold text-slate-900">{formatTime(booking.time)}</p>
          <p className="text-base text-slate-600">15-minute visit</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 border-t border-dashed border-slate-300 pt-4 text-lg">
          <div>
            <dt className="text-base text-slate-600">Name</dt>
            <dd className="font-semibold break-words text-slate-900">{booking.name}</dd>
          </div>
          <div>
            <dt className="text-base text-slate-600">Mobile</dt>
            <dd className="font-semibold text-slate-900">•••• {booking.phone.slice(-4)}</dd>
          </div>
        </dl>
      </Card>

      <Card className="bg-blue-50 text-lg text-blue-950">
        Please arrive 5 minutes early. Take a screenshot of this page to keep your booking handy.
      </Card>

      <Link
        href="/"
        className="flex min-h-14 items-center justify-center rounded-xl border-2 border-blue-700 bg-white text-lg font-semibold text-blue-800 active:bg-blue-50"
      >
        Book another visit
      </Link>
    </>
  );
}
