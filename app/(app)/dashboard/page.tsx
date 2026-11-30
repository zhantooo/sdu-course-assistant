import type { Metadata } from "next";
import { RegistrationWorkspace } from "@/components/dashboard/registration-workspace";
import { requireSession } from "@/lib/auth/session";
import { getStudentSnapshot, getTermCatalog } from "@/lib/data/queries";
import { dbGetWaived } from "@/lib/data/staff-source";
import { getEnv, termLabel } from "@/lib/env";
import { creditLimitFor } from "@/lib/registration/credits";

export const metadata: Metadata = { title: "Planner" };

export default async function DashboardPage() {
  const session = await requireSession();
  const termCode = getEnv().SDU_CURRENT_TERM;

  const [{ profile, transcript }, { courses, departments }, waived] = await Promise.all([
    getStudentSnapshot(session.studentId),
    getTermCatalog(termCode, session.studentId),
    dbGetWaived(session.studentId),
  ]);

  return (
    <RegistrationWorkspace
      profile={profile}
      transcript={transcript}
      courses={courses}
      departments={departments}
      term={{ code: termCode, name: termLabel(termCode) }}
      creditLimit={creditLimitFor(profile)}
      waived={[...waived]}
    />
  );
}
