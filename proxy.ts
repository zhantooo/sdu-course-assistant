import { NextResponse, type NextRequest } from "next/server";
import { type Role, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/token";

function homeFor(role: Role): string {
  return role === "ADVISOR" ? "/advisor" : role === "REGISTRAR" ? "/registrar" : "/dashboard";
}

/**
 * Per-request Content-Security-Policy with a fresh script nonce.
 *
 * In production `script-src` trusts only the nonce (plus 'strict-dynamic' for the
 * chunks Next loads from it), so no inline script can run without it — this is
 * what lets us drop 'unsafe-inline' for scripts. `style-src` keeps 'unsafe-inline'
 * because inline `style` attributes (the timetable grid, the progress ring) need
 * it. In development the policy stays permissive so Turbopack Fast Refresh (which
 * uses eval and un-nonced inline scripts) keeps working.
 */
function buildCsp(nonce: string): string {
  const prod = process.env.NODE_ENV === "production";
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    prod
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "connect-src 'self'",
    ...(prod ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/**
 * Optimistic auth gate: signed-out visitors go to /login, and each role is kept
 * in its own area (students → dashboard, advisors → /advisor, registrar →
 * /registrar). Pages and API routes still verify the session themselves.
 *
 * It also stamps every response with a nonce-based CSP: the nonce is forwarded on
 * the request headers so Next tags its own bootstrap scripts with it, and echoed
 * on the response so the browser enforces it.
 */
export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // Next reads the nonce from this request header to tag its injected scripts.
  requestHeaders.set("content-security-policy", csp);
  const pass = () => NextResponse.next({ request: { headers: requestHeaders } });

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = request.nextUrl;

  let response: NextResponse;
  if (!session) {
    response = pathname === "/login" ? pass() : NextResponse.redirect(new URL("/login", request.url));
  } else {
    const home = homeFor(session.role);
    // Keep each role inside its own area.
    const area = pathname.startsWith("/advisor")
      ? "ADVISOR"
      : pathname.startsWith("/registrar")
        ? "REGISTRAR"
        : "STUDENT"; // /dashboard, /transcript, /progress, /plan
    const roleArea = session.role === "STUDENT" ? "STUDENT" : session.role;
    if (pathname === "/login" || pathname === "/" || area !== roleArea) {
      response = NextResponse.redirect(new URL(home, request.url));
    } else {
      response = pass();
    }
  }

  response.headers.set("content-security-policy", csp);
  return response;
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
