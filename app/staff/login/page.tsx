import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Skeleton } from "../../ui/chrome";
import { StaffHeader } from "../staff-header";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Staff sign in · City Clinic",
  robots: { index: false, follow: false },
};

export default function StaffLoginPage() {
  return (
    <>
      <StaffHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-8 pb-10">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Staff sign in</h1>
          <p className="mt-1 text-lg text-slate-600">Sign in to see today&apos;s queue.</p>
        </div>
        <Card className="p-5">
          <Suspense fallback={<Skeleton className="h-64" />}>
            <LoginForm />
          </Suspense>
        </Card>
      </main>
    </>
  );
}
