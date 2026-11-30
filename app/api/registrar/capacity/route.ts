import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, withSession } from "@/lib/api/http";
import { isDbEnabled } from "@/lib/data/db-source";
import { dbAddCapacity } from "@/lib/data/staff-source";

const schema = z.object({ sectionId: z.string(), delta: z.number().int().min(1).max(50), reason: z.string().max(200).optional() });

/** POST /api/registrar/capacity — raise a section's seat limit (audited). */
export const POST = withSession(async (request, session) => {
  if (session.role !== "REGISTRAR") return jsonError(403, "FORBIDDEN", "Registrar only.");
  if (!isDbEnabled()) return jsonError(503, "NO_DB", "Needs the database.");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "INVALID_REQUEST", "Send sectionId and delta.");
  try {
    await dbAddCapacity(session.studentId, parsed.data.sectionId, parsed.data.delta, parsed.data.reason ?? "High demand");
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError(404, "NOT_FOUND", "Couldn't update capacity.");
  }
});
