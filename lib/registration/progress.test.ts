import { describe, expect, it } from "vitest";
import type { StudentProfile, Transcript, TranscriptEntry, TranscriptStatus } from "@/lib/domain/types";
import { computeDegreeProgress, courseLevel, TYPICAL_TERM_LOAD } from "./progress";

const profile = (over: Partial<StudentProfile> = {}): StudentProfile => ({
  studentId: "230107021",
  fullName: "Test Student",
  email: "t@sdu.edu.kz",
  faculty: "Engineering",
  departmentCode: "CSS",
  program: { code: "CS", name: "Computer Science" },
  studyYear: 2,
  gpa: 3.1,
  completedCredits: 120,
  requiredCredits: 240,
  academicStatus: "ACTIVE",
  advisor: null,
  ...over,
});

const entry = (code: string, status: TranscriptStatus, credits = 6, grade: string | null = "A"): TranscriptEntry => ({
  courseCode: code,
  courseTitle: `${code} title`,
  credits,
  termCode: "2025-FALL",
  letterGrade: grade,
  gradePoints: 4,
  status,
});

const transcript = (entries: TranscriptEntry[]): Transcript => ({
  studentId: "230107021",
  completedCredits: 120,
  cumulativeGpa: 3.1,
  entries,
});

describe("courseLevel", () => {
  it("maps a course code to its 100-band", () => {
    expect(courseLevel("CSS 225")).toBe(200);
    expect(courseLevel("MAT 101")).toBe(100);
    expect(courseLevel("CSS 361")).toBe(300);
  });
  it("returns 0 for a code with no number", () => {
    expect(courseLevel("SEMINAR")).toBe(0);
  });
});

describe("computeDegreeProgress", () => {
  it("computes completion percentage and remaining credits from the profile", () => {
    const p = computeDegreeProgress(profile({ completedCredits: 120, requiredCredits: 240 }), transcript([]));
    expect(p.percent).toBe(50);
    expect(p.remainingCredits).toBe(120);
  });

  it("clamps percentage at 100 and never reports negative remaining", () => {
    const p = computeDegreeProgress(profile({ completedCredits: 250, requiredCredits: 240 }), transcript([]));
    expect(p.percent).toBe(100);
    expect(p.remainingCredits).toBe(0);
  });

  it("counts only earned courses and groups them by level, highest first", () => {
    const p = computeDegreeProgress(
      profile(),
      transcript([
        entry("CSS 111", "PASSED"),
        entry("CSS 225", "PASSED"),
        entry("CSS 226", "TRANSFERRED"),
        entry("CSS 340", "FAILED"),
        entry("CSS 350", "IN_PROGRESS"),
      ]),
    );
    expect(p.passedCount).toBe(3); // 2 passed + 1 transferred
    expect(p.failedCount).toBe(1);
    expect(p.inProgressCredits).toBe(6);
    expect(p.byLevel.map((g) => g.level)).toEqual([200, 100]); // failed/in-progress excluded, 300 absent
    expect(p.byLevel[0].courses).toHaveLength(2); // both 200-level
  });

  it("estimates remaining terms at a normal load", () => {
    const p = computeDegreeProgress(profile({ completedCredits: 0, requiredCredits: 240 }), transcript([]));
    expect(p.estimatedTermsLeft).toBe(Math.ceil(240 / TYPICAL_TERM_LOAD));
  });

  it("flags honors at a GPA of 3.0 and up", () => {
    expect(computeDegreeProgress(profile({ gpa: 3.0 }), transcript([])).honors).toBe(true);
    expect(computeDegreeProgress(profile({ gpa: 2.9 }), transcript([])).honors).toBe(false);
  });
});
