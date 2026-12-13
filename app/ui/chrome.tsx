import Link from "next/link";
import { CLINIC_NAME } from "@/lib/clinic";
import { CheckIcon, CrossIcon } from "./icons";

export function Header() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
        <Link href="/" className="flex min-h-12 items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-blue-700 text-white">
            <CrossIcon className="size-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-xl font-bold text-slate-900">{CLINIC_NAME}</span>
            <span className="text-base text-slate-600">Online appointments</span>
          </span>
        </Link>
      </div>
    </header>
  );
}

const STEPS = ["Date & time", "Your details", "Done"];

/** Progress through the booking: step is 1, 2 or 3. */
export function Steps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Booking progress">
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < step;
          const current = n === step;
          return (
            <li key={label} className="flex flex-1 flex-col gap-1.5" aria-current={current ? "step" : undefined}>
              <span
                className={`h-1.5 rounded-full ${done || current ? "bg-blue-700" : "bg-slate-300"}`}
                aria-hidden
              />
              <span
                className={`flex items-center gap-1 text-base ${
                  current ? "font-semibold text-slate-900" : done ? "text-blue-800" : "text-slate-500"
                }`}
              >
                {done && <CheckIcon className="size-4" />}
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PageShell({ children, step }: { children: React.ReactNode; step: 1 | 2 | 3 }) {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-5 pb-10">
        <Steps step={step} />
        {children}
      </main>
    </>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    // White unless the caller passes its own background colour (e.g. bg-amber-50).
    <div
      className={`rounded-2xl border border-slate-200 p-4 shadow-sm ${/\bbg-/.test(className) ? "" : "bg-white"} ${className}`}
    >
      {children}
    </div>
  );
}

/** Grey placeholder block shown while data loads. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200 ${className}`} aria-hidden />;
}
