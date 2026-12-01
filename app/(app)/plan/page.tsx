import type { Metadata } from "next";
import { PrintablePlan } from "@/components/plan/printable-plan";
import { requireSession } from "@/lib/auth/session";
import { getStudentSnapshot, getTermCatalog } from "@/lib/data/queries";
import { getEnv, termLabel } from "@/lib/env";
import { creditLimitFor } from "@/lib/registration/credits";

export const metadata: Metadata = { title: "Plan" };

export default async function PlanPage() {
  const session = await requireSession();
  const env = getEnv();
  const [{ profile }, { courses }] = await Promise.all([
    getStudentSnapshot(session.studentId),
    getTermCatalog(env.SDU_CURRENT_TERM, session.studentId),
  ]);
  const creditLimit = creditLimitFor(profile).max;

  return (
    <PrintablePlan
      profile={profile}
      termCode={env.SDU_CURRENT_TERM}
      termLabel={termLabel(env.SDU_CURRENT_TERM)}
      courses={courses}
      creditLimit={creditLimit}
    />
  );
}
