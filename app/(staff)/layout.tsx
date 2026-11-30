import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { getEnv, termLabel } from "@/lib/env";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  if (session.role === "STUDENT") redirect("/dashboard");
  const env = getEnv();
  const title = session.role === "ADVISOR" ? "Advisor Console" : "Registrar Console";

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-accent text-xs font-bold text-white">S</span>
            <span className="text-sm font-semibold text-zinc-900">SDU · {title}</span>
            <span className="text-xs text-zinc-400">{termLabel(env.SDU_CURRENT_TERM)}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-zinc-700">{session.fullName}</span>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 py-6">{children}</main>
    </>
  );
}
