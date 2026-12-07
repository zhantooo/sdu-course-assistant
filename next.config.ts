import type { NextConfig } from "next";

/**
 * Static security response headers, applied to every route (pages, API and
 * assets alike).
 *
 * The Content-Security-Policy is NOT here: it carries a fresh per-request script
 * nonce, so it is generated in `proxy.ts` instead. These headers never change per
 * request, so they stay static for the whole surface.
 */
const securityHeaders = [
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
