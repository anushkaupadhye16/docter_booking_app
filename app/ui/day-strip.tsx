"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export type DayOption = {
  date: string;
  weekday: string;
  day: string;
  month: string;
  free: number;
};

/**
 * Swipeable row of open days. Each day is a plain link, so it works without JavaScript;
 * JavaScript only scrolls the selected day into view.
 */
export function DayStrip({ days, selected }: { days: DayOption[]; selected: string }) {
  const selectedRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // Scroll only the strip, and only if the selected day is out of view.
    const el = selectedRef.current;
    const strip = el?.closest("ul");
    if (!el || !strip) return;
    const elBox = el.getBoundingClientRect();
    const stripBox = strip.getBoundingClientRect();
    if (elBox.left < stripBox.left || elBox.right > stripBox.right) {
      const centred = strip.scrollLeft + (elBox.left - stripBox.left) - (strip.clientWidth - elBox.width) / 2;
      strip.scrollTo({ left: centred, behavior: "smooth" });
    }
  }, [selected]);

  return (
    <ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {days.map((d) => {
        const isSelected = d.date === selected;
        const full = d.free === 0;
        return (
          <li key={d.date} className="snap-start">
            <Link
              ref={isSelected ? selectedRef : undefined}
              href={`/?date=${d.date}`}
              scroll={false}
              aria-current={isSelected ? "date" : undefined}
              aria-label={`${d.weekday} ${d.day} ${d.month}, ${full ? "fully booked" : `${d.free} free times`}`}
              className={`flex w-20 flex-col items-center rounded-2xl border-2 px-1 py-2 ${
                isSelected
                  ? "border-blue-700 bg-blue-700 text-white shadow-md"
                  : full
                    ? "border-slate-200 bg-slate-100 text-slate-500"
                    : "border-slate-200 bg-white text-slate-900 active:border-blue-600"
              }`}
            >
              <span className="text-base font-medium">{d.weekday}</span>
              <span className="text-2xl leading-tight font-bold">{d.day}</span>
              <span className="text-base">{d.month}</span>
              <span
                className={`mt-1 text-base font-semibold ${
                  isSelected ? "text-blue-100" : full ? "text-slate-500" : "text-green-800"
                }`}
              >
                {full ? "Full" : `${d.free} free`}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
