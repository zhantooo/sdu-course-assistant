# User stories — student features (final iterations)

These two stories replace the original Advisor Console and Registrar Console
stories. The project's theme is a **student-facing** registration assistant, so
the last two iterations deliver student value instead. (The advisor and
registrar consoles still exist in the codebase, but are kept out of the
student demo.)

---

## Story — Degree Progress Tracker

**Title:** Degree Progress Tracker

**As a** student,
**I want** to see how far I am from graduating — credits earned versus required,
my GPA, and what is left broken down by course level —
**so that** I can judge how many terms remain and plan my course load with
confidence.

**Acceptance criteria**

- Shows a completion percentage, credits earned / required, and credits remaining.
- Shows GPA, with an indicator when it clears the honors threshold (which unlocks the 45-ECTS load).
- Breaks earned credits down by course level (100 / 200 / 300 / 400).
- Lists completed courses with their grades, grouped by level.
- Estimates the number of terms remaining at a normal load.
- Reachable from the main navigation (**Progress**).

**Where it lives:** `app/(app)/progress/`, `components/progress/degree-progress.tsx`,
`lib/registration/progress.ts` (pure, unit-tested). No new data source — it is
computed from the profile and transcript the app already has.

**Status:** Done.

---

## Story — Printable Registration Plan

**Title:** Printable / Shareable Registration Plan

**As a** student,
**I want** to print my planned schedule or save it as a clean PDF — with my
weekly timetable and the course details —
**so that** I can keep it, share it with my advisor, or bring it to
registration.

**Acceptance criteria**

- One click produces a print / Save-as-PDF view of the current plan.
- Shows a letterhead: name, student number, program, term, and the date generated.
- Shows a weekly timetable grid plus a course list (section, instructor, meeting times, rooms, credits).
- Flags a timetable clash and an over-the-limit credit load.
- Hides the app chrome (top bar, assistant) in the printout.
- Reachable from the planner (the **Print** action on *Your plan*).

**Where it lives:** `app/(app)/plan/`, `components/plan/printable-plan.tsx`,
plus the `@media print` rules in `app/globals.css`. It reuses the existing
timetable layout, colour and conflict logic.

**Status:** Done.
