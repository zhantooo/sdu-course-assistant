import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AssistantPage } from "@/components/chat/assistant-page";
import { isGeminiConfigured } from "@/lib/ai/gemini";
import { requireSession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Assistant" };

export default async function AssistantRoutePage() {
  const session = await requireSession();
  // Nothing to show when the assistant isn't configured — send back to the planner.
  if (!isGeminiConfigured()) redirect("/dashboard");
  const env = getEnv();
  return <AssistantPage studentId={session.studentId} termCode={env.SDU_CURRENT_TERM} />;
}
