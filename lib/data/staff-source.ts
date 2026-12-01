/**
 * Server-side data for the advisor and registrar consoles (Sprints 6–7).
 * Everything here runs against the local Postgres and reuses the same domain
 * rules engine the student side uses, so what an advisor sees matches exactly
 * what the student sees.
 */
import { dbGetCatalog, dbGetSnapshot } from "@/lib/data/db-source";
import { isDbReady } from "@/lib/data/db-health";
import { getDb } from "@/lib/db";
import type { Section } from "@/lib/domain/types";
import { creditLimitFor } from "@/lib/registration/credits";
import { passedCourseCodes } from "@/lib/registration/prerequisites";
import { recommendCourses } from "@/lib/recommendation/recommend";
import { findConflicts } from "@/lib/registration/schedule";
import { MOCK_STUDENTS } from "@/services/sdu/fixtures";

export type StaffRole = "ADVISOR" | "REGISTRAR";

/**
 * Demo staff directory used when the database is not ready (e.g. an unseeded
 * deploy). Built from the same fixtures the seed uses, plus the registrar, so a
 * staff member can still sign in and the console renders an empty-state rather
 * than a 500.
 */
const DEMO_STAFF: Map<string, { fullName: string; role: StaffRole }> = (() => {
  const map = new Map<string, { fullName: string; role: StaffRole }>();
  for (const s of MOCK_STUDENTS) {
    const a = s.profile.advisor;
    if (a) map.set(a.staff_id, { fullName: a.full_name, role: "ADVISOR" });
  }
  map.set("STF-9001", { fullName: "Registrar Office", role: "REGISTRAR" });
  return map;
})();

/** Resolve a staff id to a name + role, from the database when ready, else the demo directory. */
export async function resolveStaff(staffId: string): Promise<{ fullName: string; role: StaffRole } | null> {
  if (await isDbReady()) {
    const staff = await getDb().staffMember.findUnique({
      where: { sduStaffId: staffId },
      select: { fullName: true, role: true },
    });
    if (!staff) return null;
    return { fullName: staff.fullName, role: staff.role === "ADVISOR" ? "ADVISOR" : "REGISTRAR" };
  }
  return DEMO_STAFF.get(staffId) ?? null;
}

export interface AdviseeView {
  studentId: string;
  fullName: string;
  program: string;
  gpa: number;
  credits: number;
  creditLimit: number;
  conflicts: number;
  overLimit: boolean;
  staged: string[];
  /** Courses the student is locked out of by a prerequisite — override candidates. */
  locked: { code: string; title: string; missing: string }[];
  reviewStatus: string | null;
}

/** Course codes an advisor has waived for this student (prerequisite overrides). */
export async function dbGetWaived(sduStudentId: string): Promise<Set<string>> {
  if (!(await isDbReady())) return new Set();
  const rows = await getDb().prerequisiteOverride.findMany({
    where: { student: { sduStudentId }, status: "ACTIVE" },
    select: { course: { select: { code: true } } },
  });
  return new Set(rows.map((r) => r.course.code));
}

export async function dbGetAdvisor(staffId: string) {
  return resolveStaff(staffId);
}

/** The advisor's advisees with their plan flags and prerequisite-locked courses. */
export async function dbGetAdvisees(staffId: string, termCode: string): Promise<AdviseeView[]> {
  if (!(await isDbReady())) return [];
  const db = getDb();
  const staff = await db.staffMember.findUnique({ where: { sduStaffId: staffId }, select: { id: true } });
  if (!staff) return [];

  const students = await db.student.findMany({
    where: { advisorId: staff.id },
    select: { sduStudentId: true, program: { select: { name: true } } },
    orderBy: { fullName: "asc" },
  });

  const { courses } = await dbGetCatalog(termCode);
  const sectionsById = new Map(courses.flatMap((c) => c.sections.map((s) => [s.id, s] as const)));
  const coursesByCode = new Map(courses.map((c) => [c.code, c]));

  const views: AdviseeView[] = [];
  for (const s of students) {
    const snapshot = await dbGetSnapshot(s.sduStudentId);
    if (!snapshot) continue;
    const { profile, transcript } = snapshot;
    const passed = passedCourseCodes(transcript);
    const failed = new Set(transcript.entries.filter((e) => e.status === "FAILED").map((e) => e.courseCode));
    const waived = await dbGetWaived(s.sduStudentId);

    const staged = await db.stagedSelection.findMany({
      where: { student: { sduStudentId: s.sduStudentId } },
      select: { section: { select: { sduSectionId: true } } },
    });
    const stagedSections = staged
      .map((row) => sectionsById.get(row.section.sduSectionId))
      .filter((sec): sec is Section => !!sec);
    const credits = stagedSections.reduce((sum, sec) => sum + (coursesByCode.get(sec.courseCode)?.credits ?? 0), 0);
    const limit = creditLimitFor(profile);
    const { locked } = recommendCourses(courses, passed, failed, waived);
    const review = await db.scheduleReview.findFirst({
      where: { student: { sduStudentId: s.sduStudentId }, term: { code: termCode } },
      select: { status: true },
    });

    views.push({
      studentId: s.sduStudentId,
      fullName: profile.fullName,
      program: s.program.name,
      gpa: profile.gpa,
      credits,
      creditLimit: limit.max,
      conflicts: findConflicts(stagedSections).length,
      overLimit: credits > limit.max,
      staged: [...new Set(stagedSections.map((sec) => sec.courseCode))],
      locked: locked.slice(0, 6).map((r) => ({ code: r.course.code, title: r.course.title, missing: r.reasons[0] ?? "" })),
      reviewStatus: review?.status ?? null,
    });
  }
  return views;
}

/** Grant a prerequisite override so the student can register for a locked course. */
export async function dbGrantOverride(staffId: string, sduStudentId: string, courseCode: string, termCode: string, reason: string) {
  const db = getDb();
  const [staff, student, course, term] = await Promise.all([
    db.staffMember.findUnique({ where: { sduStaffId: staffId }, select: { id: true } }),
    db.student.findUnique({ where: { sduStudentId }, select: { id: true } }),
    db.course.findUnique({ where: { code: courseCode }, select: { id: true } }),
    db.term.findUnique({ where: { code: termCode }, select: { id: true } }),
  ]);
  if (!staff || !student || !course || !term) throw new Error("not_found");
  await db.prerequisiteOverride.upsert({
    where: { studentId_courseId_termId: { studentId: student.id, courseId: course.id, termId: term.id } },
    create: { studentId: student.id, courseId: course.id, termId: term.id, grantedById: staff.id, reason, status: "ACTIVE" },
    update: { status: "ACTIVE", reason, grantedById: staff.id, revokedAt: null },
  });
}

/** Advisor sign-off on a student's term plan. */
export async function dbSubmitReview(staffId: string, sduStudentId: string, termCode: string, status: "APPROVED" | "CHANGES_REQUESTED") {
  const db = getDb();
  const [staff, student, term] = await Promise.all([
    db.staffMember.findUnique({ where: { sduStaffId: staffId }, select: { id: true } }),
    db.student.findUnique({ where: { sduStudentId }, select: { id: true } }),
    db.term.findUnique({ where: { code: termCode }, select: { id: true } }),
  ]);
  if (!staff || !student || !term) throw new Error("not_found");
  await db.scheduleReview.upsert({
    where: { studentId_termId: { studentId: student.id, termId: term.id } },
    create: { studentId: student.id, termId: term.id, advisorId: staff.id, status, reviewedAt: new Date() },
    update: { status, advisorId: staff.id, reviewedAt: new Date() },
  });
}

export interface RegistrarSection {
  sectionId: string;
  code: string;
  title: string;
  sectionNumber: string;
  totalCapacity: number;
  enrolledCount: number;
  waitlistActive: number;
}

/** Every section for the term, fullest (and most-waitlisted) first. */
export async function dbGetRegistrarSections(termCode: string): Promise<RegistrarSection[]> {
  if (!(await isDbReady())) return [];
  const sections = await getDb().section.findMany({
    where: { term: { code: termCode } },
    select: {
      sduSectionId: true,
      sectionNumber: true,
      totalCapacity: true,
      enrolledCount: true,
      course: { select: { code: true, title: true } },
      _count: { select: { waitlistEntries: { where: { status: "ACTIVE" } } } },
    },
    orderBy: [{ course: { code: "asc" } }, { sectionNumber: "asc" }],
  });
  return sections
    .map((s) => ({
      sectionId: s.sduSectionId,
      code: s.course.code,
      title: s.course.title,
      sectionNumber: s.sectionNumber,
      totalCapacity: s.totalCapacity,
      enrolledCount: s.enrolledCount,
      waitlistActive: s._count.waitlistEntries,
    }))
    .sort((a, b) => {
      const af = a.enrolledCount >= a.totalCapacity ? 1 : 0;
      const bf = b.enrolledCount >= b.totalCapacity ? 1 : 0;
      return bf - af || b.waitlistActive - a.waitlistActive || a.code.localeCompare(b.code);
    });
}

/** Registrar raises a section's capacity; logged as a CapacityChange. */
export async function dbAddCapacity(staffId: string, sduSectionId: string, delta: number, reason: string) {
  const db = getDb();
  const [staff, section] = await Promise.all([
    db.staffMember.findUnique({ where: { sduStaffId: staffId }, select: { id: true } }),
    db.section.findUnique({ where: { sduSectionId }, select: { id: true, totalCapacity: true } }),
  ]);
  if (!staff || !section) throw new Error("not_found");
  await db.$transaction([
    db.capacityChange.create({
      data: {
        sectionId: section.id,
        changedById: staff.id,
        previousCapacity: section.totalCapacity,
        newCapacity: section.totalCapacity + delta,
        reason,
      },
    }),
    db.section.update({ where: { id: section.id }, data: { totalCapacity: { increment: delta }, lastSyncedAt: new Date() } }),
  ]);
}
