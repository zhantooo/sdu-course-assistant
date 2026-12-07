import { NextResponse, type NextRequest } from "next/server";
import { type Role, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/token";

function homeFor(role: Role): string {
  return role === "ADVISOR" ? "/advisor" : role === "REGISTRAR" ? "/registrar" : "/dashboard";
}

/**
 * Optimistic auth gate: signed-out visitors go to /login, and each role is kept
 * in its own area (students → dashboard, advisors → /advisor, registrar →
 * /registrar). Pages and API routes still verify the session themselves.
 */
export async function proxy(request: NextRequest) {
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = request.nextUrl;

  if (!session) {
    return pathname === "/login" ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
  }

  const home = homeFor(session.role);
  if (pathname === "/login" || pathname === "/") {
    return NextResponse.redirect(new URL(home, request.url));
  }

  // Keep each role inside its own area.
  const area = pathname.startsWith("/advisor")
    ? "ADVISOR"
    : pathname.startsWith("/registrar")
      ? "REGISTRAR"
      : "STUDENT"; // /dashboard, /transcript
  const roleArea = session.role === "STUDENT" ? "STUDENT" : session.role;
  if (area !== roleArea) {
    return NextResponse.redirect(new URL(home, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/dashboard/:path*",
    "/progress/:path*",
    "/plan/:path*",
    "/transcript/:path*",
    "/advisor/:path*",
    "/registrar/:path*",
  ],
};
