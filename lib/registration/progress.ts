/**
 * Degree progress — a read-only summary of how far a student is from
 * graduating, computed from the data the app already has (the profile's
 * completed/required credits and GPA, plus the transcript). No new data source
 * is needed, so it works in every mode the rest of the app does.
 *
 * It answers the questions a student actually asks mid-degree: how much is left,
 * how it splits across course levels, and — given a normal course load — roughly
 * how many terms remain.
 */
import type { AcademicStatus, StudentProfile, Transcript, TranscriptStatus } from "@/lib/domain/types";
import { CREDIT_POLICY } from "@/lib/registration/credits";

/** A realistic number of credits a student clears in one term, for the estimate. */
export const TYPICAL_TERM_LOAD = 30;

/** Grades that count as earned credit toward the degree. */
const EARNED: ReadonlySet<TranscriptStatus> = new Set(["PASSED", "TRANSFERRED"]);

export interface CompletedCourse {
  code: string;
  title: string;
  credits: number;
  grade: string | null;
  termCode: string;
}

export interface LevelGroup {
  /** 100, 200, 300, 400 … */
  level: number;
  credits: number;
  courses: CompletedCourse[];
}

export interface DegreeProgress {
  completedCredits: number;
  requiredCredits: number;
  remainingCredits: number;
  /** 0–100, clamped. */
  percent: number;
  gpa: number;
  standing: AcademicStatus;
  passedCount: number;
  failedCount: number;
  inProgressCredits: number;
  /** Rough terms remaining at a normal load. */
  estimatedTermsLeft: number;
  /** Earned courses grouped by course level, highest first. */
  byLevel: LevelGroup[];
  /** GPA clears the honors threshold (a 45-credit load unlocks). */
  honors: boolean;
}

/** The 100/200/300/400 band a course code sits in ("CSS 225" → 200), or 0 if unknown. */
export function courseLevel(code: string): number {
  const m = code.match(/(\d{3,})/);
  if (!m) return 0;
  return Math.floor(Number(m[1]) / 100) * 100;
}

export function computeDegreeProgress(profile: StudentProfile, transcript: Transcript): DegreeProgress {
  const required = Math.max(0, profile.requiredCredits);
  const completed = Math.max(0, profile.completedCredits);
  const remaining = Math.max(0, required - completed);

  const earned: CompletedCourse[] = [];
  let failedCount = 0;
  let inProgressCredits = 0;
  for (const e of transcript.entries) {
    if (EARNED.has(e.status)) {
      earned.push({ code: e.courseCode, title: e.courseTitle, credits: e.credits, grade: e.letterGrade, termCode: e.termCode });
    } else if (e.status === "FAILED") {
      failedCount += 1;
    } else if (e.status === "IN_PROGRESS") {
      inProgressCredits += e.credits;
    }
  }

  const groups = new Map<number, LevelGroup>();
  for (const c of earned) {
    const level = courseLevel(c.code);
    const g = groups.get(level) ?? { level, credits: 0, courses: [] };
    g.credits += c.credits;
    g.courses.push(c);
    groups.set(level, g);
  }
  const byLevel = [...groups.values()]
    .map((g) => ({ ...g, courses: g.courses.sort((a, b) => a.code.localeCompare(b.code)) }))
    .sort((a, b) => b.level - a.level);

  return {
    completedCredits: completed,
    requiredCredits: required,
    remainingCredits: remaining,
    percent: required > 0 ? Math.min(100, Math.round((completed / required) * 100)) : 0,
    gpa: profile.gpa,
    standing: profile.academicStatus,
    passedCount: earned.length,
    failedCount,
    inProgressCredits,
    estimatedTermsLeft: Math.ceil(remaining / TYPICAL_TERM_LOAD),
    byLevel,
    honors: profile.gpa >= CREDIT_POLICY.honorsMinGpa,
  };
}
