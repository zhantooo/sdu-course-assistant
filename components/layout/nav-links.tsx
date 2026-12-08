"use client";

import { CalendarRange, CircleUser, GraduationCap, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Planner", icon: CalendarRange },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/transcript", label: "Transcript", icon: GraduationCap },
  { href: "/assistant", label: "Assistant", icon: Sparkles, requiresAssistant: true },
  { href: "/profile", label: "Profile", icon: CircleUser },
];

export function NavLinks({ assistantEnabled = false }: { assistantEnabled?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-0.5">
      {LINKS.filter((l) => !l.requiresAssistant || assistantEnabled).map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors",
              active ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900",
            )}
          >
            <Icon className="size-4" />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
