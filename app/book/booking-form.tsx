"use client";

import Link from "next/link";
import { useActionState } from "react";
import { bookSlot, type BookState } from "@/app/actions";

const initialState: BookState = { attempt: 0 };

export function BookingForm({ date, time }: { date: string; time: string }) {
  const [state, formAction, pending] = useActionState(bookSlot, initialState);

  return (
    // key remounts the inputs after each attempt so typed values are kept
    <form key={state.attempt} action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />

      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold">Your name</span>
        <input
          name="name"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={state.name}
          className="min-h-14 rounded-xl border-2 border-slate-400 px-4 text-lg focus:border-blue-700 focus:outline-none"
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold">Phone number</span>
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel"
          placeholder="98765 43210"
          defaultValue={state.phone}
          className="min-h-14 rounded-xl border-2 border-slate-400 px-4 text-lg focus:border-blue-700 focus:outline-none"
        />
      </label>

      {state.error && (
        <div role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-lg text-red-900">
          <p>{state.error}</p>
          {state.slotTaken && (
            <Link
              href={`/?date=${date}`}
              className="mt-3 inline-flex min-h-12 items-center font-semibold underline underline-offset-4"
            >
              See other times
            </Link>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={pending || state.slotTaken}
        className="min-h-14 w-full rounded-xl bg-blue-700 px-6 text-xl font-semibold text-white active:bg-blue-800 disabled:bg-slate-400"
      >
        {pending ? "Booking…" : "Confirm booking"}
      </button>
    </form>
  );
}
