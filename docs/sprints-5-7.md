# Sprints 5–7 — what was built and what changed

Documentation of the recent iterations of the **Intelligent Course Registration
Assistant** (a student-facing service for Suleyman Demirel University).

Sprints 1–4 delivered the foundation: the project skeleton, the SDU integration
service (mock and live adapters), the database-backed catalog and student
records, the planner dashboard, and the core rules engine — credit limit, live
seat status, time-conflict detection, prerequisite checking, course
recommendations, the **adaptive credit load** (standard 40 ECTS; 45 for a GPA ≥
3.0; a lighter advised target below 2.5) and the **schedule optimizer**
(one-click balanced, conflict-free plan). Sprints 5–7 are described below.

---

## Sprint 5 — Smart scheduling: alternatives & waitlist

**Goal.** Help the student react when a section does not fit — it clashes or is
full — instead of leaving them stuck, and make the plan durable.

**What was built**

- **Smart Alternative Section.** When a chosen section clashes with the plan or
  is full, the app finds the best *open, clash-free* other section of the same
  course and shows it right in the course card (not only as a toast), with a
  one-click **Take §N**. Ranking: earliest start, then most open seats.
- **Smart Waitlist.**
  - *Join* a full section's waitlist; the shown **position** reflects the real
    place in the queue (behind everyone already waiting), not always 1.
  - *Leave* the waitlist (the entry is marked cancelled, kept for history).
  - *Auto-enroll*: when a seat opens **and** the section still fits the
    student's schedule and credit limit, the student is enrolled automatically
    and removed from the waitlist — checked on load and after each seat change.
  - Taking another section of the same course automatically cancels the
    waitlist entry.
- **Plan persistence.** The planning cart is mirrored from the browser into the
  database table `staged_selections` through `POST /api/plan`, so the plan is
  visible in the database and no longer lives only in the browser.
- **Readable database.** Human-readable columns (`studentNo`, `course`) were
  added to `staged_selections`, `enrollments` and `waitlist_entries` so the data
  is legible in the database viewer instead of raw identifiers.

**Key changes.** `lib/registration/evaluate.ts` (`suggestAlternativeSection`),
`lib/registration/waitlist.ts` (`canAutoEnroll`), `app/api/waitlist/{join,leave,process}`,
`app/api/plan`, `components/dashboard/course-result-card.tsx`,
`components/dashboard/registration-workspace.tsx`, and two Prisma migrations for
the readable columns.

---

## Sprint 6 — Degree Progress (student insight)

> **Scope change.** The originally-planned **Advisor Console** was replaced by a
> student-facing feature, because the product is a student assistant. (The
> advisor and registrar consoles still exist in the codebase but are kept out of
> the student demo.)

**Goal.** Let a student see, at a glance, how far they are from graduating and
plan their load with confidence.

**What was built — the Degree Progress page (`/progress`)**

- A completion ring and progress bar: percentage complete, credits earned vs.
  required, and credits remaining.
- GPA, with an **Honors** indicator when it clears 3.0 (which unlocks the
  45-ECTS load).
- A breakdown of earned credits **by course level** (100 / 200 / 300 / 400).
- The list of **completed courses with grades**, grouped by level.
- An estimate of the **terms remaining** at a normal load.
- Reachable from the main navigation (**Progress**) and from the dashboard's
  "Degree progress" card.

It adds **no new data source** — everything is computed from the profile and
transcript the app already has, by a pure, unit-tested function.

**Key changes.** `lib/registration/progress.ts` (+ `progress.test.ts`),
`components/progress/degree-progress.tsx`, `app/(app)/progress/`, and the nav
link in `components/layout/nav-links.tsx`.

---

## Sprint 7 — Printable / Shareable registration plan

> **Scope change.** Replaced the originally-planned **Registrar Console**, again
> to deliver student value.

**Goal.** Let a student keep or share their planned schedule.

**What was built — the printable plan (`/plan`)**

- A clean, print/PDF-ready sheet: a letterhead (name, student number, program,
  term, date generated), a **weekly timetable grid** and a **course list**
  (section, instructor, meeting times, rooms, credits).
- It flags a timetable clash and an over-the-limit credit load.
- One click (**Print / Save as PDF**) prints it; a dedicated print stylesheet
  hides the app chrome (top bar, assistant) so only the sheet prints.
- Reached from the planner via a clear **Print / Save as PDF** button on
  *Your plan*; the page itself explains that it is a print preview.

It reuses the existing timetable layout, colour and conflict logic, and reads
the same plan the planner holds.

**Key changes.** `components/plan/printable-plan.tsx`, `app/(app)/plan/`, the
`@media print` rules in `app/globals.css`, and the Print action in
`components/dashboard/plan-panel.tsx`.

---

## Cross-cutting: experience & delivery

Work that spanned the above sprints rather than belonging to one.

**UX / UI clarity pass.** The interface was reworked so actions are obvious and
labels consistent:

- The **Print** action became a clearly labelled button instead of a small link.
- The planner now leads with the **weekly timetable and the plan** (the primary
  workspace), with recommendations moved below.
- A clashing section now shows the reason **inline**, naming the conflicting
  course (e.g. "Overlaps CSS 232 on Monday 11:00–11:50") instead of a bare,
  hover-only "Time clash".
- An empty plan shows a short **three-step onboarding** guide.
- Consistent terminology (e.g. "Credit load" on both the stat card and the plan).
- The **course assistant** renders Markdown (headings, lists, bold) instead of
  raw asterisks, and gained a cleaner panel (avatar, New-chat and close buttons,
  focus-on-open and Escape-to-close).
- Verified on desktop and at phone width (375 px).

**Deployment robustness.** The demo opens reliably on Vercel:

- Database migrations and seeding run during the build over a **direct**
  (non-pooled) Neon connection — the usual reason a build succeeds but the
  database stays empty.
- A runtime guard (`isDbReady`) falls back to the mock data source when the
  database is empty or unreachable, so the demo accounts always open instead of
  failing with a 500 or a sign-in error.

**What changed from the original plan.** The last two planned iterations
(Advisor and Registrar consoles) were repurposed into student-facing features
(Degree Progress and the Printable Plan). The staff consoles remain in the
codebase but are hidden from the student demo sign-in.
