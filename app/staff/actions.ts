"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createStaffClient, getStaffSession } from "@/lib/supabase-staff";
import { isQueueStatus } from "@/lib/queue";
import { clinicNow } from "@/lib/clinic";

/** Only allow returning to a staff page on this site (never another website). */
function safeStaffPath(next: string): string {
  return /^\/staff(\?date=\d{4}-\d{2}-\d{2})?$/.test(next) ? next : "/staff";
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SignInState = { error?: string; email?: string; attempt: number };

export async function signIn(prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeStaffPath(String(formData.get("next") ?? ""));
  const attempt = prev.attempt + 1;
  if (!email || !password) return { email, attempt, error: "Please enter your email and password." };

  const db = await createStaffClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  // Same message for every failure, so it doesn't reveal which emails have accounts.
  if (error) return { email, attempt, error: "Email or password is wrong." };

  redirect(next);
}

export async function signOut() {
  const db = await createStaffClient();
  await db.auth.signOut();
  redirect("/staff/login");
}

export async function setQueueStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID_RE.test(id) || !isQueueStatus(status)) return;

  const session = await getStaffSession();
  if (session.state !== "staff") redirect("/staff/login");

  // Runs as the staff member: the database only allows staff to change queue_status.
  // Only today's queue can be changed; other days are view-only.
  const { error } = await session.db
    .from("appointments")
    .update({ queue_status: status, queue_updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("slot_date", clinicNow(new Date()).date);
  if (error) console.error(`setQueueStatus failed (${error.code})`);

  refresh();
}
