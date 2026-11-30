import { NextResponse, type NextRequest } from "next/server";
import { appOrigin } from "@/lib/api/http";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, type Role } from "@/lib/auth/token";
import { isDbEnabled } from "@/lib/data/db-source";
import { getDb } from "@/lib/db";
import { getSduApi } from "@/services/sduApi";

/**
 * GET /api/auth/staff-login?staff_id=… — demo/mock-only staff sign-in.
 * Validates the staff id against the directory and issues a staff session
 * (advisor or registrar). Live mode would route staff through CAS as well.
 */
export async function GET(request: NextRequest) {
  const origin = appOrigin(request);
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, origin));

  if (getSduApi().mode !== "mock" || !isDbEnabled()) return fail("sso_unavailable");

  const staffId = request.nextUrl.searchParams.get("staff_id")?.trim();
  if (!staffId) return fail("missing_staff_id");

  const staff = await getDb().staffMember.findUnique({
    where: { sduStaffId: staffId },
    select: { fullName: true, role: true },
  });
  if (!staff) return fail("invalid_credentials");

  const role: Role = staff.role === "ADVISOR" ? "ADVISOR" : "REGISTRAR";
  const token = await createSessionToken({ studentId: staffId, fullName: staff.fullName, role });
  const response = NextResponse.redirect(new URL(role === "REGISTRAR" ? "/registrar" : "/advisor", origin));
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return response;
}
