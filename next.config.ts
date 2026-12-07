import type { NextConfig } from "next";

/**
 * Security response headers, applied to every route.
 *
 * The app self-hosts its fonts (next/font) and calls the AI provider only from
 * the server, so the browser never needs a cross-origin connection — the CSP
 * can stay tight: everything from 'self', no framing, no plugins. Inline
 * script/style are allowed because Next's hydration bootstrap and the inline
 * style attributes on the timetable rely on them; a nonce-based policy would be
 * the stricter next step.
 */
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // Prisma's driver adapter and pg should stay external to the server bundle.
  serverExternalPackages: ["@prisma/adapter-pg", "pg"],
  // Don't auto-generate AGENTS.md / CLAUDE.md.
  agentRules: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
