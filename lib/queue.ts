import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const QUEUE_STATUSES = ["waiting", "arrived", "seen", "no_show"] as const;
export type QueueStatus = (typeof QUEUE_STATUSES)[number];

export function isQueueStatus(value: string): value is QueueStatus {
  return (QUEUE_STATUSES as readonly string[]).includes(value);
}

export type QueueEntry = {
  id: string;
  time: string; // "HH:MM"
  name: string;
  phone: string;
  status: QueueStatus;
};

/**
 * A day's booked appointments, in time order.
 * `db` must be the staff member's own client: the database's access rules
 * return nothing unless the logged-in account is on the staff list.
 */
export async function getQueue(db: SupabaseClient, date: string): Promise<QueueEntry[]> {
  const { data, error } = await db
    .from("appointments")
    .select("id, slot_time, patient_name, patient_phone, queue_status")
    .eq("slot_date", date)
    .eq("status", "booked")
    .order("slot_time");
  if (error) throw new Error(`Could not load the queue (${error.code})`);
  return data.map((row) => ({
    id: row.id,
    time: String(row.slot_time).slice(0, 5),
    name: row.patient_name,
    phone: row.patient_phone,
    status: row.queue_status as QueueStatus,
  }));
}

/** Who to see next: the earliest patient who has arrived, otherwise the earliest still waiting. */
export function nextUp(queue: QueueEntry[]): QueueEntry | undefined {
  return queue.find((e) => e.status === "arrived") ?? queue.find((e) => e.status === "waiting");
}
