import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";

// Supabase client that acts as the logged-in staff member (their session
// cookie), so every query is checked by the database's access rules.
// Uses the publishable key, kept server-only: no Supabase code runs in the browser.

function env() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set in .env.local");
  }
  return { url, key };
}

export async function createStaffClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies(); // request-time only: never runs during the build
  // Supabase Auth reads the clock (token expiry). io() tells Next.js this runs per request.
  await io();
  const { url, key } = env();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // proxy.ts refreshes the session cookie instead.
        }
      },
    },
  });
}

export type StaffSession =
  | { state: "signed_out" }
  | { state: "not_staff"; user: User; db: SupabaseClient }
  | { state: "staff"; user: User; db: SupabaseClient };

/** Who is asking? Verifies the session with Supabase Auth, then checks the staff list. */
export async function getStaffSession(): Promise<StaffSession> {
  const db = await createStaffClient();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return { state: "signed_out" };
  const { data: isStaff, error: rpcError } = await db.rpc("is_staff");
  if (rpcError || isStaff !== true) return { state: "not_staff", user: data.user, db };
  return { state: "staff", user: data.user, db };
}
