import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBooking } from "@/lib/bookings";
import { formatDateLong, formatTime } from "@/lib/clinic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function BookingPage({ params }: PageProps<"/booking/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <Suspense fallback={<p className="text-lg">Loading your booking…</p>}>
        <Confirmation params={params} />
      </Suspense>
    </main>
  );
}

async function Confirmation({ params }: { params: PageProps<"/booking/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const booking = await getBooking(id);
  if (!booking) notFound();

  return (
    <>
      <div className="rounded-2xl border-2 border-green-700 bg-green-50 p-5">
        <p className="text-lg font-semibold text-green-900">✓ Booking confirmed</p>
        <h1 className="mt-2 text-3xl font-bold">You&apos;re booked</h1>
        <p className="mt-4 text-xl">{formatDateLong(booking.date)}</p>
        <p className="text-4xl font-bold">{formatTime(booking.time)}</p>
      </div>

      <dl className="flex flex-col gap-3 text-lg">
        <div>
          <dt className="text-slate-700">Name</dt>
          <dd className="font-semibold">{booking.name}</dd>
        </div>
        <div>
          <dt className="text-slate-700">Phone</dt>
          <dd className="font-semibold">ending in {booking.phone.slice(-4)}</dd>
        </div>
      </dl>

      <p className="text-lg text-slate-700">Please arrive 5 minutes early. Take a screenshot of this page to keep it.</p>

      <Link
        href="/"
        className="flex min-h-14 items-center justify-center rounded-xl border-2 border-blue-700 text-xl font-semibold text-blue-800"
      >
        Book another appointment
      </Link>
    </>
  );
}
