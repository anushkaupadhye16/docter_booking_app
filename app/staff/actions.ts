"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createStaffClient, getStaffSession } from "@/lib/supabase-staff";
import { isQueueStatus } from "@/lib/queue";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SignInState = { error?: string; email?: string; attempt: number };

export async function signIn(prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const attempt = prev.attempt + 1;
  if (!email || !password) return { email, attempt, error: "Please enter your email and password." };

  const db = await createStaffClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  // Same message for every failure, so it doesn't reveal which emails have accounts.
  if (error) return { email, attempt, error: "Email or password is wrong." };

  redirect("/staff");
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
  const { error } = await session.db
    .from("appointments")
    .update({ queue_status: status, queue_updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) console.error(`setQueueStatus failed (${error.code})`);

  refresh();
}
