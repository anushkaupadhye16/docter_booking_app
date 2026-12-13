// Clinic settings and date/time helpers.
// Dates are "YYYY-MM-DD" and times are "HH:MM", both in the clinic's local time.

export const CLINIC_NAME = "City Clinic";
export const CLINIC_TIME_ZONE = "Asia/Kolkata";
export const FIRST_SLOT = "09:00";
export const LAST_SLOT = "16:45"; // last slot ends at 17:00
export const SLOT_MINUTES = 15;
export const CLOSED_WEEKDAYS = [0]; // 0 = Sunday
export const BOOKING_WINDOW_DAYS = 30;
export const DAY_STRIP_LENGTH = 14; // open days shown as quick-pick buttons

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** Every slot start time in a day: 09:00, 09:15, ... 16:45 */
export function allSlotTimes(): string[] {
  const times: string[] = [];
  for (let m = timeToMinutes(FIRST_SLOT); m <= timeToMinutes(LAST_SLOT); m += SLOT_MINUTES) {
    times.push(minutesToTime(m));
  }
  return times;
}

/** Today's date and the current minute-of-day in the clinic's time zone. */
export function clinicNow(now: Date): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const d = toUtcDate(date);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export function addDays(date: string, days: number): string {
  const d = toUtcDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isClosedDay(date: string): boolean {
  return CLOSED_WEEKDAYS.includes(toUtcDate(date).getUTCDay());
}

/** Latest date a patient may book. */
export function lastBookableDate(today: string): string {
  return addDays(today, BOOKING_WINDOW_DAYS);
}

/** First open day from today onwards (skips Sundays). */
export function firstOpenDate(today: string): string {
  let d = today;
  while (isClosedDay(d)) d = addDays(d, 1);
  return d;
}

export type DateCheck =
  | { ok: true }
  | { ok: false; reason: "invalid" | "past" | "too_far" | "closed" };

export function checkDate(date: string, today: string): DateCheck {
  if (!isValidDate(date)) return { ok: false, reason: "invalid" };
  if (date < today) return { ok: false, reason: "past" };
  if (date > lastBookableDate(today)) return { ok: false, reason: "too_far" };
  if (isClosedDay(date)) return { ok: false, reason: "closed" };
  return { ok: true };
}

/** A slot can be booked if its day is open and it hasn't started yet. */
export function isSlotBookable(date: string, time: string, now: Date): boolean {
  const { date: today, minutes } = clinicNow(now);
  if (!checkDate(date, today).ok) return false;
  if (!TIME_RE.test(time) || !allSlotTimes().includes(time)) return false;
  if (date === today && timeToMinutes(time) <= minutes) return false;
  return true;
}

/** Free slots for a day: all slots, minus booked ones, minus ones already started. */
export function freeSlots(date: string, bookedTimes: string[], now: Date): string[] {
  const booked = new Set(bookedTimes);
  return allSlotTimes().filter((t) => !booked.has(t) && isSlotBookable(date, t, now));
}

/** "Monday, 15 December 2026" */
export function formatDateLong(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toUtcDate(date));
}

/** "09:30" -> "9:30 AM" */
export function formatTime(time: string): string {
  const minutes = timeToMinutes(time);
  const h24 = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, "0");
  const suffix = h24 < 12 ? "AM" : "PM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m} ${suffix}`;
}

/** The next `count` open days starting today (skips closed days, stays within the booking window). */
export function upcomingOpenDays(today: string, count = DAY_STRIP_LENGTH): string[] {
  const days: string[] = [];
  const last = lastBookableDate(today);
  for (let d = today; d <= last && days.length < count; d = addDays(d, 1)) {
    if (!isClosedDay(d)) days.push(d);
  }
  return days;
}

/** { weekday: "Mon", day: "14", month: "Dec" } */
export function dayParts(date: string): { weekday: string; day: string; month: string } {
  const d = toUtcDate(date);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...o }).format(d);
  return { weekday: fmt({ weekday: "short" }), day: fmt({ day: "numeric" }), month: fmt({ month: "short" }) };
}

/** "Monday, 14 December" (no year) */
export function formatDateShort(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(toUtcDate(date));
}

export function isMorning(time: string): boolean {
  return timeToMinutes(time) < 12 * 60;
}

/** "Sat, 26 Dec" */
export function formatDateCompact(date: string): string {
  const { weekday, day, month } = dayParts(date);
  return `${weekday}, ${day} ${month}`;
}

/** How far back and ahead staff can look at the queue. */
export const STAFF_DAYS_BACK = 30;
export const STAFF_DAYS_AHEAD = BOOKING_WINDOW_DAYS;

/** The open day before `date` (skips closed days). */
export function previousOpenDay(date: string): string {
  let d = addDays(date, -1);
  while (isClosedDay(d)) d = addDays(d, -1);
  return d;
}

/** The open day after `date` (skips closed days). */
export function nextOpenDay(date: string): string {
  let d = addDays(date, 1);
  while (isClosedDay(d)) d = addDays(d, 1);
  return d;
}

/** Can staff view this date? Valid, an open day, and within the staff window. */
export function isStaffViewableDate(date: string, today: string): boolean {
  return (
    isValidDate(date) &&
    !isClosedDay(date) &&
    date >= addDays(today, -STAFF_DAYS_BACK) &&
    date <= addDays(today, STAFF_DAYS_AHEAD)
  );
}
