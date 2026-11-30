import type { Metadata } from "next";
import { AdvisorConsole } from "@/components/staff/advisor-console";
import { requireSession } from "@/lib/auth/session";
import { dbGetAdvisees } from "@/lib/data/staff-source";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Advisor" };

export default async function AdvisorPage() {
  const session = await requireSession();
  const advisees = await dbGetAdvisees(session.studentId, getEnv().SDU_CURRENT_TERM);
  return <AdvisorConsole advisees={advisees} />;
}
