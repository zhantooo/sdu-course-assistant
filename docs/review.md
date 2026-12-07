# Review — structure, UI/UX, design & security

A full pass over the project. Gaps found during the review were fixed in the
same change; remaining items are minor and noted below.

**Health:** TypeScript typecheck clean · 78 unit tests pass · production build
(`next build`, Next 16.4.6) succeeds · `npm audit` down from 10 (2 critical) to
3 high (all non-runtime, see below).

---

## 1. Structure — OK

- **Next.js App Router** with route groups: `(app)` (student), `(auth)` (login),
  `(staff)` (advisor/registrar), and the API under `app/api/*`. A single
  `proxy.ts` is the auth gate.
- **Ports & Adapters.** The SDU backend sits behind an interface
  (`services/sdu`, mock and live adapters); `lib/data` serves the app's own
  database and falls back to the mock when it is not ready; `lib/domain` holds
  the shared types. The rules engine (`lib/registration`: credit limit, seat
  status, conflicts, prerequisites, optimizer, waitlist, progress) and
  recommendations (`lib/recommendation`) are shared by the student and staff
  sides, so they never disagree.
- **Database.** Prisma schema with mapped table names, migrations, and a seed
  that runs the real sync code so seed and production data travel the same path.
- Separation is clean; no raw/ad-hoc data access outside `lib/data`.

## 2. UI / UX — OK

- A consistent design system; after the clarity pass the primary actions are
  obvious: the Print button, the planner leading with the timetable and the
  plan, inline clash reasons that name the conflicting course, a three-step
  onboarding, and consistent labels ("Credit load").
- **Responsive** — verified at phone width (375 px): stat cards, course list,
  timetable, plan and the printable sheet all read cleanly.
- The **course assistant** renders Markdown and has a cleaner panel (avatar,
  new-chat and close buttons, focus-on-open, Escape-to-close).
- **Accessibility:** icon-only buttons carry `aria-label` (21 uses), landmarks
  are semantic (`banner` / `nav` / `main` / `complementary`), the credit meter
  uses `role="meter"`, and there are no raster `<img>` tags (icons are inline
  SVG).

## 3. Design rules — OK (notes)

- **Colour: tokens only.** Zero hardcoded hex values in components outside the
  intentional course-colour palette; everything else uses the accent/zinc
  tokens defined in `app/globals.css` (`@theme`).
- **Fonts** are self-hosted through `next/font` (Onest, JetBrains Mono) with
  Cyrillic subsets so Kazakh names render in-font — and so the browser makes no
  cross-origin request.
- *Note:* the app is **light-theme only** by design (a monotone zinc system). A
  dark theme would be an additive next step, not a defect.

## 4. Security — OK (fixed + notes)

**Strengths (already in place).**

- **Authentication.** Session is a signed JWT (jose, HS256). `SESSION_SECRET`
  is *required* in production (the code throws without it). The cookie is
  `httpOnly`, `secure` in production, `sameSite=lax`, with an 8-hour lifetime.
- **Secrets.** None are committed. `.env` and `.env*.local` are gitignored;
  only `.env.example` is tracked, with empty placeholders. A scan of tracked
  files found no keys.
- **Input validation.** Every write endpoint validates its body with `zod`
  (plan, waitlist join/leave/process, chat, advisor override/review, registrar
  capacity, registration submit).
- **Authorization.** Staff APIs are role-gated (`403` for the wrong role); the
  proxy keeps each role in its own area; server components call
  `requireSession()`.
- **Injection.** Prisma is fully parameterized and there is **no** raw SQL
  (`$queryRawUnsafe` etc.). There is **no** `dangerouslySetInnerHTML`; React
  escapes output and the assistant's Markdown renderer builds React nodes (it
  never injects HTML), so the chat is not an XSS vector.
- **CSRF.** `sameSite=lax` cookies — a cross-site POST does not carry the
  session.
- **Dev tooling.** The `/api/dev/capture` fixture endpoint returns `403` in
  production and sanitizes the filename (no path traversal).

**Fixed in this review.**

- **Dependency CVEs.** Upgraded Next.js 16.3.5 → **16.4.6** (clears the critical
  Next advisories — the app uses no `next/image`, `next/og` or Server Actions,
  so the RCE/SSRF ones never applied, but staying patched is correct), Prisma
  7.10.0 → 7.10.1, zod → 4.6.7, and `npm audit fix` for cross-spawn and
  fast-uri. Vulnerabilities went from 10 (2 critical) to 3 high.
- **Security response headers** on every route (`next.config.ts`): a tight
  **Content-Security-Policy** (everything `'self'`, no framing, no plugins),
  **X-Frame-Options: DENY**, **X-Content-Type-Options: nosniff**,
  **Referrer-Policy**, **Permissions-Policy** and **HSTS**. Verified against a
  production build — pages render with no CSP violations.
- **Proxy gate.** `/progress` and `/plan` were added to the matcher so
  signed-out visitors are redirected and each role stays in its area (the pages
  already enforced the session; this restores the pre-gate for consistency).

**Noted (low risk / by design).**

- The 3 remaining `npm audit` highs are all `effect` (a ReDoS in its template
  parser), pulled in only by the **Prisma 7 CLI** (`@prisma/config`). It is not
  reachable at runtime, and the only offered fix is a downgrade to Prisma 6 (a
  breaking change), so it is left for an upstream Prisma 7 patch.
- **No API rate limiting.** Fine for a coursework demo; add a limiter before any
  real production use.
- The demo sign-in by `student_id` works only in **mock mode** (the Vercel
  demo, fake data); live SDU mode routes through CAS instead.
- The CSP allows `'unsafe-inline'` scripts (Next's hydration bootstrap without a
  nonce). Acceptable given there are no XSS vectors; a nonce-based CSP is the
  stricter next step.
