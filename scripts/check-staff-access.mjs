// Proves the database's staff access rules.
// Creates two temporary accounts (one staff, one not) with random passwords,
// checks what each can see and change, then deletes them and the test booking.
// Run: node --env-file=.env.local scripts/check-staff-access.mjs

import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL, process.env.SUPABASE_SECRET_KEY, opts);
const publicClient = () => createClient(URL, process.env.SUPABASE_PUBLISHABLE_KEY, opts);

const TEST_DATE = "2099-01-05"; // a Monday
const accounts = {
  staff: { email: "test-staff@example.com", password: randomBytes(24).toString("base64url") },
  nonStaff: { email: "test-nonstaff@example.com", password: randomBytes(24).toString("base64url") },
};

let failures = 0;
const check = (label, ok) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
};

async function removeTestAccounts() {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) {
    if (u.email === accounts.staff.email || u.email === accounts.nonStaff.email) {
      await admin.auth.admin.deleteUser(u.id); // also removes them from the staff list (on delete cascade)
    }
  }
}

async function signedIn({ email, password }) {
  const client = publicClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign-in failed for ${email}: ${error.message}`);
  return client;
}

try {
  await removeTestAccounts();
  await admin.from("appointments").delete().eq("slot_date", TEST_DATE);

  // Setup: two accounts, one on the staff list, and one test booking.
  const ids = {};
  for (const [key, acc] of Object.entries(accounts)) {
    const { data, error } = await admin.auth.admin.createUser({ ...acc, email_confirm: true });
    if (error) throw new Error(`could not create ${acc.email}: ${error.message}`);
    ids[key] = data.user.id;
  }
  await admin.from("staff").insert({ user_id: ids.staff });
  const { data: booking } = await admin
    .from("appointments")
    .insert({ slot_date: TEST_DATE, slot_time: "10:00", patient_name: "Access Test", patient_phone: "9876500009" })
    .select("id")
    .single();

  // 1. Publishable key, nobody logged in.
  const anon = publicClient();
  const a = await anon.from("appointments").select("id").eq("slot_date", TEST_DATE);
  check("not logged in: cannot read bookings", !!a.error || a.data.length === 0);
  const a2 = await anon.from("appointments").insert({ slot_date: TEST_DATE, slot_time: "11:00", patient_name: "x", patient_phone: "9876500000" });
  check("not logged in: cannot create bookings", !!a2.error);
  const a3 = await anon.from("staff").select("user_id");
  check("not logged in: cannot read the staff list", !!a3.error || a3.data.length === 0);

  // 2. Logged in, but not on the staff list.
  const outsider = await signedIn(accounts.nonStaff);
  const n = await outsider.from("appointments").select("id").eq("slot_date", TEST_DATE);
  check("non-staff account: sees no bookings", !n.error && n.data.length === 0);
  const n2 = await outsider.from("appointments").update({ queue_status: "seen" }).eq("id", booking.id).select("id");
  check("non-staff account: cannot change queue status", !!n2.error || n2.data.length === 0);
  const n3 = await outsider.rpc("is_staff");
  check("non-staff account: is_staff() is false", n3.data === false);

  // 3. Logged in and on the staff list.
  const staff = await signedIn(accounts.staff);
  const s = await staff.from("appointments").select("id, patient_name, patient_phone").eq("slot_date", TEST_DATE);
  check("staff account: sees the booking with name and phone", !s.error && s.data.length === 1 && s.data[0].patient_name === "Access Test");
  const s2 = await staff.from("appointments").update({ queue_status: "arrived" }).eq("id", booking.id).select("queue_status");
  check("staff account: can mark a patient arrived", !s2.error && s2.data[0]?.queue_status === "arrived");
  const s3 = await staff.from("appointments").update({ patient_name: "Changed" }).eq("id", booking.id);
  check("staff account: cannot change a patient's name", !!s3.error);
  const s4 = await staff.from("appointments").update({ slot_time: "11:00" }).eq("id", booking.id);
  check("staff account: cannot move a booking's time", !!s4.error);
  const s5 = await staff.from("appointments").update({ status: "cancelled" }).eq("id", booking.id);
  check("staff account: cannot cancel a booking (not allowed yet)", !!s5.error);
  const s6 = await staff.from("appointments").update({ queue_status: "partying" }).eq("id", booking.id);
  check("staff account: invalid queue status refused", s6.error?.code === "23514");
  const s7 = await staff.from("staff").insert({ user_id: ids.nonStaff });
  check("staff account: cannot add people to the staff list", !!s7.error);
} catch (e) {
  failures++;
  console.log("ERROR", e.message);
} finally {
  await admin.from("appointments").delete().eq("slot_date", TEST_DATE);
  await removeTestAccounts();
  console.log("cleanup: test accounts and test booking deleted");
}

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll staff access checks passed.");
process.exit(failures ? 1 : 0);
