import { CLINIC_NAME } from "@/lib/clinic";
import { CrossIcon } from "../ui/icons";
import { signOut } from "./actions";

export function StaffHeader({ showSignOut = false }: { showSignOut?: boolean }) {
  return (
    <header className="border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-blue-600">
          <CrossIcon className="size-5" />
        </span>
        <span className="flex flex-1 flex-col leading-tight">
          <span className="text-xl font-bold">{CLINIC_NAME}</span>
          <span className="text-base text-slate-300">Staff</span>
        </span>
        {showSignOut && (
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-12 rounded-xl border-2 border-slate-600 px-4 text-lg font-semibold active:bg-slate-800"
            >
              Sign out
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
