import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only access to Supabase. The secret key bypasses row-level
// security, so this file must never be imported by a Client Component
// ("server-only" makes the build fail if it is).

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export type Booking = {
  id: string;
  date: string;
  time: string;
  name: string;
  phone: string;
};

/** Times ("HH:MM") already booked on a date. Returns no patient data. */
export async function getBookedTimes(date: string): Promise<string[]> {
  const { data, error } = await db()
    .from("appointments")
    .select("slot_time")
    .eq("slot_date", date)
    .eq("status", "booked");
  if (error) throw new Error(`Could not load booked slots (${error.code})`);
  return data.map((row) => String(row.slot_time).slice(0, 5));
}

/** Booked times for every date in [from, to], in one query. Returns no patient data. */
export async function getBookedTimesInRange(from: string, to: string): Promise<Map<string, string[]>> {
  const { data, error } = await db()
    .from("appointments")
    .select("slot_date, slot_time")
    .gte("slot_date", from)
    .lte("slot_date", to)
    .eq("status", "booked")
    .limit(5000);
  if (error) throw new Error(`Could not load booked slots (${error.code})`);
  const byDate = new Map<string, string[]>();
  for (const row of data) {
    const list = byDate.get(row.slot_date) ?? [];
    list.push(String(row.slot_time).slice(0, 5));
    byDate.set(row.slot_date, list);
  }
  return byDate;
}

export type CreateResult =
  | { ok: true; id: string }
  | { ok: false; reason: "slot_taken" | "invalid" | "error" };

export async function createBooking(input: {
  date: string;
  time: string;
  name: string;
  phone: string;
}): Promise<CreateResult> {
  const { data, error } = await db()
    .from("appointments")
    .insert({
      slot_date: input.date,
      slot_time: input.time,
      patient_name: input.name,
      patient_phone: input.phone,
    })
    .select("id")
    .single();

  if (!error) return { ok: true, id: data.id };
  // 23505 = unique_violation: the database refused a second booking for this slot.
  if (error.code === "23505") return { ok: false, reason: "slot_taken" };
  // 23514 = check_violation: the database refused an invalid slot or field.
  if (error.code === "23514") return { ok: false, reason: "invalid" };
  // Log the code only: Postgres error details can contain patient data.
  console.error(`createBooking failed (${error.code})`);
  return { ok: false, reason: "error" };
}

export async function getBooking(id: string): Promise<Booking | null> {
  const { data, error } = await db()
    .from("appointments")
    .select("id, slot_date, slot_time, patient_name, patient_phone")
    .eq("id", id)
    .eq("status", "booked")
    .maybeSingle();
  if (error) throw new Error(`Could not load booking (${error.code})`);
  if (!data) return null;
  return {
    id: data.id,
    date: data.slot_date,
    time: String(data.slot_time).slice(0, 5),
    name: data.patient_name,
    phone: data.patient_phone,
  };
}
