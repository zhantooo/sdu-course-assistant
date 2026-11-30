import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, withSession } from "@/lib/api/http";
import { isDbEnabled } from "@/lib/data/db-source";
import { dbSubmitReview } from "@/lib/data/staff-source";
import { getEnv } from "@/lib/env";

const schema = z.object({ studentId: z.string(), status: z.enum(["APPROVED", "CHANGES_REQUESTED"]) });

/** POST /api/advisor/review — advisor sign-off on a student's term plan. */
export const POST = withSession(async (request, session) => {
  if (session.role !== "ADVISOR") return jsonError(403, "FORBIDDEN", "Advisors only.");
  if (!isDbEnabled()) return jsonError(503, "NO_DB", "Needs the database.");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "INVALID_REQUEST", "Send studentId and status.");
  try {
    await dbSubmitReview(session.studentId, parsed.data.studentId, getEnv().SDU_CURRENT_TERM, parsed.data.status);
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError(404, "NOT_FOUND", "Couldn't record the review.");
  }
});
