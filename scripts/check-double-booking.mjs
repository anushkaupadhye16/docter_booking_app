// Proves the database refuses double bookings.
// Fires several bookings for the SAME slot at the same instant: exactly one must win.
// Run: node --env-file=.env.local scripts/check-double-booking.mjs
// Uses a far-future test date and deletes its own rows afterwards.

import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

const TEST_DATE = "2099-01-05"; // a Monday
const TEST_TIME = "10:00";
const ATTEMPTS = 5;

async function cleanup() {
  await db.from("appointments").delete().eq("slot_date", TEST_DATE);
}

await cleanup();

const results = await Promise.all(
  Array.from({ length: ATTEMPTS }, (_, i) =>
    db
      .from("appointments")
      .insert({
        slot_date: TEST_DATE,
        slot_time: TEST_TIME,
        patient_name: `Race test ${i + 1}`,
        patient_phone: `98765000${String(i).padStart(2, "0")}`,
      })
      .select("id")
      .single(),
  ),
);

const wins = results.filter((r) => !r.error).length;
const refused = results.filter((r) => r.error?.code === "23505").length;
const other = results.filter((r) => r.error && r.error.code !== "23505");

await cleanup();

console.log(`${ATTEMPTS} simultaneous bookings for one slot: ${wins} succeeded, ${refused} refused by the database.`);
if (other.length) console.log("Unexpected errors:", other.map((r) => r.error.code));

if (wins === 1 && refused === ATTEMPTS - 1) {
  console.log("PASS: no double booking.");
} else {
  console.log("FAIL");
  process.exit(1);
}
