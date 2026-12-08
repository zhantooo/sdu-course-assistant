import { Award, GraduationCap, Mail, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AcademicStatus, StudentProfile } from "@/lib/domain/types";
import { CREDIT_POLICY, type CreditLimit } from "@/lib/registration/credits";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const STATUS_META: Record<AcademicStatus, { label: string; tone: BadgeProps["tone"] }> = {
  ACTIVE: { label: "Good standing", tone: "positive" },
  PROBATION: { label: "Academic probation", tone: "warning" },
  SUSPENDED: { label: "Suspended", tone: "danger" },
  GRADUATED: { label: "Graduated", tone: "neutral" },
};

export function StudentProfileView({
  profile,
  creditLimit,
}: {
  profile: StudentProfile;
  creditLimit: CreditLimit;
}) {
  const status = STATUS_META[profile.academicStatus];
  const honors = profile.gpa >= CREDIT_POLICY.honorsMinGpa;
  const progressPct = Math.round(Math.min(profile.completedCredits / profile.requiredCredits, 1) * 100);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wide text-zinc-400 uppercase">Student profile</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-[28px]">My profile</h1>
        <p className="mt-1 text-sm text-zinc-500">Your account, academic standing and program details.</p>
      </div>

      {/* Identity hero */}
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span
            aria-hidden
            className="grid size-16 shrink-0 place-items-center rounded-full bg-zinc-900 text-xl font-semibold text-white"
          >
            {initials(profile.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-zinc-900">{profile.fullName}</h2>
              <Badge tone={status.tone}>{status.label}</Badge>
              {honors && (
                <Badge tone="success">
                  <Award className="size-3" /> Honors
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-500">{profile.program.name}</p>
            <p className="mt-0.5 text-[13px] text-zinc-400">
              <span className="tnum font-mono">{profile.studentId}</span> · Year {profile.studyYear} · {profile.faculty}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Academic standing */}
        <Card>
          <CardHeader>
            <CardTitle>Academic standing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Metric label="Cumulative GPA" value={profile.gpa.toFixed(2)} suffix="/ 4.00" />
              <Metric label="Credits earned" value={`${profile.completedCredits}`} suffix={`/ ${profile.requiredCredits}`} />
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">Toward your degree</span>
                <span className="tnum font-mono text-xs text-zinc-500">{progressPct}% complete</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full bg-accent" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-3">
              <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">This term&apos;s credit load</p>
              <p className="mt-1 text-sm text-zinc-700">
                <span className="font-semibold">Up to {creditLimit.max} ECTS</span> — {creditLimit.reason}.
              </p>
              <p className="mt-0.5 text-[13px] text-zinc-500">
                Advised target {creditLimit.recommended} ECTS — {creditLimit.recommendedReason}.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Account & contact */}
        <Card>
          <CardHeader>
            <CardTitle>Account &amp; contact</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-zinc-100">
            <Field icon={UserRound} label="Full name" value={profile.fullName} />
            <Field label="Student number" value={profile.studentId} mono />
            <Field icon={Mail} label="Email" value={profile.email} />
            <Field label="Study year" value={`Year ${profile.studyYear}`} />
          </CardContent>
        </Card>

        {/* Program */}
        <Card>
          <CardHeader>
            <CardTitle>Program</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-zinc-100">
            <Field icon={GraduationCap} label="Program" value={profile.program.name} />
            <Field label="Program code" value={profile.program.code} mono />
            <Field label="Faculty" value={profile.faculty} />
            <Field label="Department" value={profile.departmentCode} mono />
          </CardContent>
        </Card>

        {/* Academic advisor (read-only contact) */}
        {profile.advisor && (
          <Card>
            <CardHeader>
              <CardTitle>Academic advisor</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-zinc-100">
              <Field icon={UserRound} label="Advisor" value={profile.advisor.fullName} />
              <Field icon={Mail} label="Email" value={profile.advisor.email} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3">
      <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">{label}</p>
      <p className="tnum mt-1 font-mono text-lg font-semibold text-zinc-900">
        {value}
        {suffix && <span className="text-xs font-normal text-zinc-400"> {suffix}</span>}
      </p>
    </div>
  );
}

function Field({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon?: LucideIcon;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <span className="flex items-center gap-2 text-[13px] text-zinc-500">
        {Icon && <Icon className="size-3.5 text-zinc-400" aria-hidden />}
        {label}
      </span>
      <span className={cn("text-right text-[13px] font-medium break-all text-zinc-800", mono && "tnum font-mono")}>
        {value}
      </span>
    </div>
  );
}
