"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { RegistrarSection } from "@/lib/data/staff-source";

export function RegistrarConsole({ sections }: { sections: RegistrarSection[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  async function addSeats(sectionId: string, delta: number) {
    setBusy(true);
    try {
      const res = await fetch("/api/registrar/capacity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionId, delta }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.error?.message ?? "Something went wrong.");
        return;
      }
      toast.success(`Added ${delta} seats`);
      router.refresh();
    } catch {
      toast.error("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const filtered = sections.filter((s) => `${s.code} ${s.title}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Section capacity</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          Full sections with students waiting are listed first. Add seats to open one up — waitlisted students are then
          auto-enrolled if it still fits their schedule.
        </p>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter by course…"
        className="w-full max-w-xs rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
      />

      <Card className="overflow-hidden">
        <ul className="divide-y divide-zinc-100">
          {filtered.map((s) => {
            const full = s.enrolledCount >= s.totalCapacity;
            return (
              <li key={s.sectionId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="tnum font-mono text-[13px] font-semibold text-zinc-900">
                      {s.code} §{s.sectionNumber}
                    </span>
                    {full && <Badge tone="danger">Full</Badge>}
                    {s.waitlistActive > 0 && <Badge tone="warning">{s.waitlistActive} waiting</Badge>}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-zinc-500">{s.title}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tnum font-mono text-sm text-zinc-600">
                    {s.enrolledCount}/{s.totalCapacity}
                  </span>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => addSeats(s.sectionId, 5)}>
                    +5 seats
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
