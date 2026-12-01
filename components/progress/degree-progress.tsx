import { CalendarRange, CheckCircle2, GraduationCap, Hourglass, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import type { StudentProfile } from "@/lib/domain/types";
import type { DegreeProgress } from "@/lib/registration/progress";
import { cn } from "@/lib/utils";

const STANDING: Record<StudentProfile["academicStatus"], { tone: "positive" | "warning" | "danger" | "neutral"; label: string }> = {
  ACTIVE: { tone: "positive", label: "Good standing" },
  PROBATION: { tone: "warning", label: "On probation" },
  SUSPENDED: { tone: "danger", label: "Suspended" },
  GRADUATED: { tone: "positive", label: "Graduated" },
};

/** Radial gauge for the headline completion percentage. */
function Ring({ percent }: { percent: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(Math.max(percent, 0), 100) / 100);
  return (
    <div className="relative grid size-32 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="size-32 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="text-zinc-100" stroke="currentColor" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="text-accent transition-[stroke-dashoffset] duration-700"
          stroke="currentColor"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="tnum text-2xl font-semibold text-zinc-900">{percent}%</span>
        <span className="text-[11px] font-medium text-zinc-400">complete</span>
      </div>
    </div>
  );
}

function Tile({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: typeof GraduationCap;
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={cn("rounded-xl border p-4", accent ? "border-accent/30 bg-accent-soft" : "border-zinc-200 bg-white")}>
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </div>
      <div className="tnum mt-1.5 text-xl font-semibold text-zinc-900">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-zinc-400">{sub}</div>}
    </div>
  );
}

const GRADE_TONE = (grade: string | null): string => {
  if (!grade) return "bg-zinc-100 text-zinc-500";
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "bg-emerald-50 text-emerald-700";
  if (g.startsWith("B")) return "bg-accent-soft text-accent-fg";
  if (g.startsWith("C")) return "bg-amber-50 text-amber-700";
  return "bg-zinc-100 text-zinc-600";
};

export function DegreeProgressView({ profile, progress }: { profile: StudentProfile; progress: DegreeProgress }) {
  const standing = STANDING[progress.standing];
  const maxLevelCredits = Math.max(1, ...progress.byLevel.map((g) => g.credits));
  const graduated = progress.remainingCredits === 0;

  return (
    <div className="mx-auto max-w-[920px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Degree progress</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            {profile.program.name} · {profile.faculty}
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">How far you are from graduating — from your transcript and credits.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={standing.tone}>{standing.label}</Badge>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[13px] font-medium text-zinc-700 shadow-xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
          >
            <CalendarRange className="size-4" aria-hidden /> Plan next term
          </Link>
        </div>
      </div>

      {/* Headline */}
      <Card>
        <CardContent className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <Ring percent={progress.percent} />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-sm font-medium text-zinc-900">
                {graduated ? (
                  "All required credits earned 🎓"
                ) : (
                  <>
                    <span className="tnum font-semibold">{progress.remainingCredits}</span> ECTS to go toward your degree
                  </>
                )}
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                <span className="tnum font-medium text-zinc-700">{progress.completedCredits}</span> of{" "}
                <span className="tnum font-medium text-zinc-700">{progress.requiredCredits}</span> ECTS earned
                {progress.inProgressCredits > 0 && (
                  <>
                    {" · "}
                    <span className="tnum">{progress.inProgressCredits}</span> in progress
                  </>
                )}
              </p>
            </div>
            <Meter value={progress.completedCredits} max={progress.requiredCredits} warnAt={1.01} label="Credits earned" />
            {!graduated && (
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Hourglass className="size-3.5 text-zinc-400" aria-hidden />
                About <span className="tnum font-medium text-zinc-700">{progress.estimatedTermsLeft}</span> more{" "}
                {progress.estimatedTermsLeft === 1 ? "term" : "terms"} at a normal load.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile
          icon={TrendingUp}
          label="GPA"
          value={progress.gpa.toFixed(2)}
          sub={progress.honors ? "Honors — 45 ECTS load" : "4.00 scale"}
          accent={progress.honors}
        />
        <Tile icon={CheckCircle2} label="Courses passed" value={progress.passedCount} sub={progress.failedCount > 0 ? `${progress.failedCount} to retake` : "no retakes"} />
        <Tile icon={Sparkles} label="In progress" value={progress.inProgressCredits} sub="ECTS this term" />
        <Tile icon={CalendarRange} label="Terms left" value={graduated ? "0" : `~${progress.estimatedTermsLeft}`} sub="at a normal load" />
      </div>

      {/* Credits by level */}
      {progress.byLevel.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Credits by level</CardTitle>
            <span className="text-xs text-zinc-400">{progress.passedCount} courses earned</span>
          </CardHeader>
          <CardContent className="space-y-3">
            {progress.byLevel.map((g) => (
              <div key={g.level} className="flex items-center gap-3">
                <span className="tnum w-20 shrink-0 text-xs font-medium text-zinc-500">
                  {g.level > 0 ? `${g.level}-level` : "Other"}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-500"
                    style={{ width: `${(g.credits / maxLevelCredits) * 100}%` }}
                  />
                </div>
                <span className="tnum w-24 shrink-0 text-right text-xs text-zinc-500">
                  <span className="font-medium text-zinc-800">{g.credits}</span> ECTS · {g.courses.length}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Completed courses */}
      {progress.byLevel.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Completed courses</CardTitle>
            <Link href="/dashboard" className="text-xs font-medium text-accent hover:underline">
              Plan next term →
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {progress.byLevel.map((g) => (
              <div key={g.level}>
                <p className="mb-2 text-[11px] font-medium text-zinc-400">{g.level > 0 ? `${g.level}-level` : "Other"}</p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {g.courses.map((c) => (
                    <div
                      key={`${c.code}-${c.termCode}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 px-3 py-2"
                    >
                      <span className="min-w-0 text-[13px]">
                        <span className="tnum font-mono font-semibold text-zinc-900">{c.code}</span>{" "}
                        <span className="text-zinc-500">{c.title}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="tnum text-[11px] text-zinc-400">{c.credits} ECTS</span>
                        <span className={cn("tnum rounded px-1.5 py-0.5 text-[11px] font-semibold", GRADE_TONE(c.grade))}>
                          {c.grade ?? "—"}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
