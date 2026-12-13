"use client";

import Link from "next/link";
import { useActionState } from "react";
import { bookSlot, type BookState } from "@/app/actions";

const initialState: BookState = { attempt: 0 };

const inputClass =
  "min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none";

export function BookingForm({ date, time }: { date: string; time: string }) {
  const [state, formAction, pending] = useActionState(bookSlot, initialState);

  return (
    // key remounts the inputs after each attempt so typed values are kept
    <form key={state.attempt} action={formAction} className="flex flex-col gap-5 pb-28">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />

      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold text-slate-900">Full name</span>
        <input
          name="name"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={state.name}
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold text-slate-900">Mobile number</span>
        <span className="-mt-1 text-base text-slate-600">We&apos;ll use this if we need to reach you.</span>
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel"
          placeholder="98765 43210"
          defaultValue={state.phone}
          className={inputClass}
        />
      </label>

      {state.error && (
        <div role="alert" className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-lg text-red-900">
          <p>{state.error}</p>
          {state.slotTaken && (
            <Link
              href={`/?date=${date}`}
              className="mt-2 inline-flex min-h-12 items-center font-semibold underline underline-offset-4"
            >
              See other free times
            </Link>
          )}
        </div>
      )}

      {/* Pinned to the bottom of the screen, within thumb reach. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="submit"
            disabled={pending || state.slotTaken}
            className="min-h-14 w-full rounded-xl bg-blue-700 px-6 text-xl font-semibold text-white shadow-md active:bg-blue-800 disabled:bg-slate-400 disabled:shadow-none"
          >
            {pending ? "Booking…" : "Confirm booking"}
          </button>
        </div>
      </div>
    </form>
  );
}
