import type { Metadata } from "next";
import { StudentProfileView } from "@/components/profile/student-profile";
import { requireSession } from "@/lib/auth/session";
import { getStudentSnapshot } from "@/lib/data/queries";
import { creditLimitFor } from "@/lib/registration/credits";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await requireSession();
  const { profile } = await getStudentSnapshot(session.studentId);
  const creditLimit = creditLimitFor(profile);
  return <StudentProfileView profile={profile} creditLimit={creditLimit} />;
}
