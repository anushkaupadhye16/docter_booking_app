"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type SignInState } from "../actions";

const initialState: SignInState = { attempt: 0 };

const inputClass =
  "min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg text-slate-900 focus:border-blue-700 focus:outline-none";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const next = useSearchParams().get("next") ?? ""; // checked again on the server

  return (
    <form key={state.attempt} action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          inputMode="email"
          defaultValue={state.email}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-lg text-red-900">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-14 w-full rounded-xl bg-blue-700 px-6 text-xl font-semibold text-white active:bg-blue-800 disabled:bg-slate-400"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
