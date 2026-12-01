import type { Metadata } from "next";
import { DegreeProgressView } from "@/components/progress/degree-progress";
import { requireSession } from "@/lib/auth/session";
import { getStudentSnapshot } from "@/lib/data/queries";
import { computeDegreeProgress } from "@/lib/registration/progress";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const session = await requireSession();
  const { profile, transcript } = await getStudentSnapshot(session.studentId);
  const progress = computeDegreeProgress(profile, transcript);
  return <DegreeProgressView profile={profile} progress={progress} />;
}
