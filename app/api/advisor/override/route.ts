import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, withSession } from "@/lib/api/http";
import { isDbEnabled } from "@/lib/data/db-source";
import { dbGrantOverride } from "@/lib/data/staff-source";
import { getEnv } from "@/lib/env";

const schema = z.object({ studentId: z.string(), courseCode: z.string(), reason: z.string().max(200).optional() });

/** POST /api/advisor/override — grant a prerequisite exception for one student. */
export const POST = withSession(async (request, session) => {
  if (session.role !== "ADVISOR") return jsonError(403, "FORBIDDEN", "Advisors only.");
  if (!isDbEnabled()) return jsonError(503, "NO_DB", "Needs the database.");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "INVALID_REQUEST", "Send studentId and courseCode.");
  try {
    await dbGrantOverride(
      session.studentId,
      parsed.data.studentId,
      parsed.data.courseCode,
      getEnv().SDU_CURRENT_TERM,
      parsed.data.reason ?? "Advisor-approved prerequisite exception",
    );
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError(404, "NOT_FOUND", "Couldn't grant the override.");
  }
});
