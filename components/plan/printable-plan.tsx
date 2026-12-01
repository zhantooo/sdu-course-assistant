"use client";

import { AlertTriangle, ArrowLeft, CalendarX, CheckCircle2, FileText, Printer } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { assignCourseColors } from "@/components/dashboard/course-colors";
import { formatClock, MEETING_KIND_ABBR, WEEKDAY_LABELS } from "@/lib/domain/time";
import type { Course, Section, StudentProfile, Weekday } from "@/lib/domain/types";
import { findConflicts, layoutDay } from "@/lib/registration/schedule";
import { cn } from "@/lib/utils";

interface PrintablePlanProps {
  profile: StudentProfile;
  termCode: string;
  termLabel: string;
  courses: Course[];
  creditLimit: number;
}

const BASE_DAYS: Weekday[] = ["MON", "TUE", "WED", "THU", "FRI"];
const ROW_H = 44; // px per hour — compact enough for one printed page
const DEFAULT_START = 8 * 60;
const DEFAULT_END = 19 * 60;

export function PrintablePlan({ profile, termCode, termLabel, courses, creditLimit }: PrintablePlanProps) {
  // Read the plan from the same per-student/term key the planner writes to.
  const [stagedIds, setStagedIds] = useState<string[] | null>(null);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`sdu:plan:${profile.studentId}:${termCode}`);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      setStagedIds(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []);
    } catch {
      setStagedIds([]);
    }
  }, [profile.studentId, termCode]);

  const sectionById = useMemo(() => {
    const map = new Map<string, Section>();
    for (const c of courses) for (const s of c.sections) map.set(s.id, s);
    return map;
  }, [courses]);
  const courseBySection = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) for (const s of c.sections) map.set(s.id, c);
    return map;
  }, [courses]);

  const staged = useMemo(
    () => (stagedIds ?? []).map((id) => sectionById.get(id)).filter((s): s is Section => !!s),
    [stagedIds, sectionById],
  );
  const colors = useMemo(() => assignCourseColors(staged.map((s) => s.courseCode)), [staged]);
  const conflicts = useMemo(() => findConflicts(staged), [staged]);
  const credits = useMemo(() => {
    const seen = new Set<string>();
    let total = 0;
    for (const s of staged) {
      if (seen.has(s.courseCode)) continue;
      seen.add(s.courseCode);
      total += courseBySection.get(s.id)?.credits ?? 0;
    }
    return total;
  }, [staged, courseBySection]);

  const [dayStart, dayEnd] = useMemo(() => {
    const starts = staged.flatMap((s) => s.meetings.map((m) => m.start));
    const ends = staged.flatMap((s) => s.meetings.map((m) => m.end));
    return [
      Math.min(DEFAULT_START, ...starts.map((m) => Math.floor(m / 60) * 60)),
      Math.max(DEFAULT_END, ...ends.map((m) => Math.ceil(m / 60) * 60)),
    ];
  }, [staged]);
  const days = useMemo<Weekday[]>(() => {
    const hasSat = staged.some((s) => s.meetings.some((m) => m.day === "SAT"));
    return hasSat ? [...BASE_DAYS, "SAT"] : BASE_DAYS;
  }, [staged]);
  const hours = useMemo(() => {
    const list: number[] = [];
    for (let m = dayStart; m < dayEnd; m += 60) list.push(m);
    return list;
  }, [dayStart, dayEnd]);

  if (stagedIds === null) {
    return <div className="mx-auto max-w-[920px] px-1 py-10 text-sm text-zinc-400">Loading your plan…</div>;
  }

  const generated = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const empty = staged.length === 0;

  return (
    <div className="mx-auto max-w-[920px] space-y-5 print:space-y-4">
      {/* Action bar — not printed */}
      <div data-no-print className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900">
          <ArrowLeft className="size-4" aria-hidden /> Back to planner
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={empty}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Printer className="size-4" aria-hidden /> Print / Save as PDF
        </button>
      </div>

      {/* What this page is — on screen only, so the printout stays clean. */}
      <div
        data-no-print
        className="flex items-start gap-2 rounded-xl border border-accent/25 bg-accent-soft/40 px-4 py-2.5 text-[13px] text-accent-fg print:hidden"
      >
        <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          This is a <span className="font-semibold">print preview</span> of your plan — a clean copy to keep, share with your
          advisor, or bring to registration. Use <span className="font-semibold">Print / Save as PDF</span>, or go{" "}
          <Link href="/dashboard" className="font-semibold underline underline-offset-2 hover:text-accent">
            back to the planner
          </Link>{" "}
          to change it.
        </span>
      </div>

      {/* Printable sheet */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm print:border-0 print:p-0 print:shadow-none">
        {/* Letterhead */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Registration plan</h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              {profile.fullName} ·{" "}
              <span className="tnum font-mono text-zinc-400">{profile.studentId}</span>
            </p>
            <p className="text-sm text-zinc-500">
              {profile.program.name} · {termLabel}
            </p>
          </div>
          <div className="text-right text-[11px] text-zinc-400">
            <div className="grid size-9 place-items-center justify-self-end rounded-md bg-zinc-900 font-mono text-xs font-bold text-white">
              S
            </div>
            <p className="mt-1.5">Generated {generated}</p>
          </div>
        </div>

        {empty ? (
          <div className="grid place-items-center py-16 text-center">
            <CalendarX className="mb-2 size-7 text-zinc-300" aria-hidden />
            <p className="text-sm font-medium text-zinc-700">No courses in your plan yet</p>
            <p className="mt-1 text-xs text-zinc-400">
              Add sections in the{" "}
              <Link href="/dashboard" className="text-accent hover:underline">
                planner
              </Link>{" "}
              and they will appear here, ready to print.
            </p>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 font-medium text-zinc-700">
                <span className="tnum">{staged.length}</span> {staged.length === 1 ? "section" : "sections"}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium",
                  credits > creditLimit ? "bg-red-50 text-red-600" : "bg-zinc-100 text-zinc-700",
                )}
              >
                <span className="tnum">
                  {credits}/{creditLimit}
                </span>{" "}
                ECTS
              </span>
              {conflicts.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                  <CheckCircle2 className="size-3.5" aria-hidden /> No timetable clashes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1 font-medium text-red-600">
                  <AlertTriangle className="size-3.5" aria-hidden /> {conflicts.length} clash{conflicts.length > 1 ? "es" : ""}
                </span>
              )}
            </div>

            {/* Weekly grid */}
            <div className="mt-5 overflow-hidden rounded-lg border border-zinc-200">
              <div
                className="grid border-b border-zinc-200 bg-zinc-50 text-center"
                style={{ gridTemplateColumns: `48px repeat(${days.length}, minmax(0,1fr))` }}
              >
                <div />
                {days.map((d) => (
                  <div key={d} className="border-l border-zinc-100 py-1.5 text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
                    {WEEKDAY_LABELS[d].short}
                  </div>
                ))}
              </div>
              <div className="grid" style={{ gridTemplateColumns: `48px repeat(${days.length}, minmax(0,1fr))`, height: ((dayEnd - dayStart) / 60) * ROW_H }}>
                <div className="relative" aria-hidden>
                  {hours.map((m, i) => (
                    <div key={m} className="absolute w-full border-b border-zinc-100" style={{ top: i * ROW_H, height: ROW_H }}>
                      <span className="tnum absolute top-0.5 right-1.5 font-mono text-[9px] text-zinc-400">{formatClock(m)}</span>
                    </div>
                  ))}
                </div>
                {days.map((day) => {
                  const dayBlocks = staged.flatMap((section) =>
                    section.meetings.filter((m) => m.day === day).map((meeting) => ({ section, meeting })),
                  );
                  const laid = layoutDay(dayBlocks, (b) => ({ start: b.meeting.start, end: b.meeting.end }));
                  return (
                    <div key={day} className="relative border-l border-zinc-200">
                      {hours.map((m, i) => (
                        <div key={m} aria-hidden className="absolute w-full border-b border-zinc-100" style={{ top: i * ROW_H, height: ROW_H }} />
                      ))}
                      {laid.map(({ item, lane, lanes }) => {
                        const color = colors.get(item.section.courseCode);
                        const top = ((item.meeting.start - dayStart) / 60) * ROW_H;
                        const height = ((item.meeting.end - item.meeting.start) / 60) * ROW_H;
                        return (
                          <div
                            key={`${item.section.id}-${item.meeting.day}-${item.meeting.start}`}
                            className="absolute overflow-hidden rounded-[5px] border px-1 py-0.5 text-[9px] leading-tight"
                            style={{
                              top,
                              height: Math.max(height - 2, 16),
                              left: `${(lane / lanes) * 100}%`,
                              width: `${(1 / lanes) * 100}%`,
                              backgroundColor: color?.bg,
                              borderColor: color?.border,
                              color: color?.text,
                            }}
                          >
                            <span className="font-mono font-semibold">{item.section.courseCode}</span>
                            <span className="block opacity-70">{formatClock(item.meeting.start)}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Course list */}
            <div className="mt-5">
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">Courses</h2>
              <div className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200">
                {staged.map((s) => {
                  const course = courseBySection.get(s.id);
                  const color = colors.get(s.courseCode);
                  return (
                    <div key={s.id} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color?.dot }} aria-hidden />
                        <div className="min-w-0">
                          <p className="text-[13px]">
                            <span className="tnum font-mono font-semibold text-zinc-900">{s.courseCode}</span>{" "}
                            <span className="text-zinc-600">{course?.title}</span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">
                            §{s.sectionNumber} · {s.instructorName} · {course?.credits ?? 0} ECTS
                          </p>
                        </div>
                      </div>
                      <ul className="shrink-0 space-y-0.5 text-right text-[11px] text-zinc-500">
                        {s.meetings.map((m, i) => (
                          <li key={i} className="tnum">
                            <span className="font-medium text-zinc-700">{WEEKDAY_LABELS[m.day].short}</span>{" "}
                            {formatClock(m.start)}–{formatClock(m.end)} · {m.classroom}{" "}
                            <span className="text-zinc-300">{MEETING_KIND_ABBR[m.kind]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            {conflicts.length > 0 && (
              <p data-no-print className="mt-3 flex items-center gap-1.5 text-[11px] text-red-600 print:hidden">
                <AlertTriangle className="size-3.5" aria-hidden /> This plan has a timetable clash — resolve it in the planner before registering.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
