"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";

/** Reloads the queue from the server every 30 seconds while the tab is visible. */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = setInterval(tick, seconds * 1000);
    // Refresh straight away when staff come back to the tab.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, seconds]);
  return null;
}

const TONES = {
  primary: "bg-blue-700 text-white active:bg-blue-800",
  success: "bg-green-700 text-white active:bg-green-800",
  warn: "border-2 border-amber-600 bg-white text-amber-900 active:bg-amber-50",
  plain: "border-2 border-slate-300 bg-white text-slate-700 active:bg-slate-100",
} as const;

/** Submit button for a queue action; shows "Saving…" while the change is sent. */
export function ActionButton({ label, tone }: { label: string; tone: keyof typeof TONES }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`min-h-12 w-full rounded-xl px-4 text-lg font-semibold disabled:opacity-60 ${TONES[tone]}`}
    >
      {pending ? "Saving…" : label}
    </button>
  );
}
