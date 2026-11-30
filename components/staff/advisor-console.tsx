"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AdviseeView } from "@/lib/data/staff-source";

export function AdvisorConsole({ advisees }: { advisees: AdviseeView[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function call(url: string, body: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.error?.message ?? "Something went wrong.");
        return;
      }
      toast.success(okMsg);
      router.refresh();
    } catch {
      toast.error("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Advisees</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          Review each plan, approve it, or grant a prerequisite exception that unlocks a course.
        </p>
      </div>

      {advisees.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-12 text-center text-sm text-zinc-400">
          No advisees assigned.
        </p>
      ) : (
        advisees.map((a) => (
          <Card key={a.studentId}>
            <CardHeader className="flex-wrap gap-y-2">
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-2">
                  {a.fullName}
                  <span className="tnum font-mono text-xs font-normal text-zinc-400">{a.studentId}</span>
                </CardTitle>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {a.program} · GPA {a.gpa.toFixed(2)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {a.reviewStatus === "APPROVED" && <Badge tone="success">Approved</Badge>}
                {a.reviewStatus === "CHANGES_REQUESTED" && <Badge tone="warning">Changes requested</Badge>}
                {a.conflicts > 0 && <Badge tone="danger">{a.conflicts} conflict{a.conflicts > 1 ? "s" : ""}</Badge>}
                {a.overLimit && <Badge tone="danger">Over limit</Badge>}
                {a.conflicts === 0 && !a.overLimit && <Badge tone="positive">No flags</Badge>}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="text-zinc-600">
                  Plan <span className="tnum font-mono font-medium text-zinc-900">{a.credits}/{a.creditLimit} ECTS</span>
                  {a.staged.length > 0 ? ` · ${a.staged.join(", ")}` : " · nothing staged"}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => call("/api/advisor/review", { studentId: a.studentId, status: "CHANGES_REQUESTED" }, "Changes requested")}
                  >
                    Request changes
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busy}
                    onClick={() => call("/api/advisor/review", { studentId: a.studentId, status: "APPROVED" }, "Plan approved")}
                  >
                    Approve plan
                  </Button>
                </div>
              </div>

              {a.locked.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium text-zinc-500">
                    Locked by prerequisites — grant an exception to unlock:
                  </p>
                  <ul className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200">
                    {a.locked.map((c) => (
                      <li key={c.code} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="min-w-0 text-[13px]">
                          <span className="tnum font-mono font-semibold text-zinc-900">{c.code}</span>{" "}
                          <span className="text-zinc-500">{c.title}</span>
                          <span className="mt-0.5 block text-[11px] text-red-600">{c.missing}</span>
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => call("/api/advisor/override", { studentId: a.studentId, courseCode: c.code }, `Prerequisite waived for ${c.code}`)}
                        >
                          Waive prereq
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
