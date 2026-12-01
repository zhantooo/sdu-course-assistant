import { NextResponse, type NextRequest } from "next/server";
import { appOrigin } from "@/lib/api/http";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, type Role } from "@/lib/auth/token";
import { resolveStaff } from "@/lib/data/staff-source";
import { getSduApi } from "@/services/sduApi";

/**
 * GET /api/auth/staff-login?staff_id=… — demo/mock-only staff sign-in.
 * Validates the staff id against the directory (the database when ready, else
 * the demo directory) and issues a staff session. Live mode would route staff
 * through CAS as well.
 */
export async function GET(request: NextRequest) {
  const origin = appOrigin(request);
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, origin));

  if (getSduApi().mode !== "mock") return fail("sso_unavailable");

  const staffId = request.nextUrl.searchParams.get("staff_id")?.trim();
  if (!staffId) return fail("missing_staff_id");

  let staff: Awaited<ReturnType<typeof resolveStaff>>;
  try {
    staff = await resolveStaff(staffId);
  } catch {
    return fail("sso_unavailable");
  }
  if (!staff) return fail("invalid_credentials");

  const role: Role = staff.role === "ADVISOR" ? "ADVISOR" : "REGISTRAR";
  const token = await createSessionToken({ studentId: staffId, fullName: staff.fullName, role });
  const response = NextResponse.redirect(new URL(role === "REGISTRAR" ? "/registrar" : "/advisor", origin));
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return response;
}
