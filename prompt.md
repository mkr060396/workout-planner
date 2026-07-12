# Project Brief: Weekly Workout Planner (working title — rename freely)

You are building the following project. Treat this file as the complete
specification — everything needed to build it correctly is below.
Do not re-ask the questions that produced this brief unless something
here is genuinely ambiguous or missing.

> **Note on the user:** They're a frontend developer (~4 years, React-comfortable)
> deliberately learning full-stack/app architecture. Comment code generously and
> favor clarity over cleverness — this project is for learning as much as shipping.
> The user has ADHD; keep any explanations you give short, scannable, and chunked.

## Overview

A personal web app for planning a single training week that mixes **strength
training** and **running**. Its heart is a **rule-based strength program
generator**: the user answers a few questions (days/week, experience, equipment,
split style) and the app builds a sensible week of lift sessions with exercises
and sets/reps. Runs are **added manually** by the user onto the same weekly view,
and the user sets **weekly targets** (e.g. "3 lifts + 20 km") that the app tracks
progress toward. The app is for the user first, possibly shared with friends later.

**Success = both halves feel great:** the generator produces a plan the user
actually wants to follow, AND the weekly view is a clean, satisfying place to
live day-to-day (see the week, tick things off, hit the targets).

## Core Features (prioritized)

### Must-have (v1)
1. **Rule-based strength generator.** Inputs → a full week of lift days with
   exercises + sets/reps (rules specified below).
2. **Weekly view (the main screen).** A 7-day week (Mon–Sun). Each day is a card
   showing its lift session, any runs, or "rest".
3. **Manual runs.** User adds runs to any day: type (easy / tempo / intervals /
   long), distance (km), optional note.
4. **Edit the plan.** Swap an exercise (for another in the same category), change
   sets/reps, add/remove an exercise, move a session to a different day.
5. **Check off workouts.** Tick a lift session or run as done.
6. **Weekly targets + progress.** Set a target number of lifts and target km for
   the week; the app shows progress (lifts done vs target, km done vs target).
7. **Local persistence.** Everything survives a page reload (browser storage).

### Nice-to-have (later — design so these are easy to add, don't build now)
- Confirmation dialog before regenerating overwrites the current program
  (cheap safety win; see Edge Cases).
- Multi-week / progressive blocks (more weight/mileage over weeks).
- Per-day split control (choose full/upper/lower per day instead of one style).
- Actual logging (record real weights/reps/distance, not just check-off).
- History of past programs.
- Auto-generated running sessions toward a mileage goal.
- Accounts + cloud sync + friend sharing.
- Installable PWA / month calendar view.

## User Flows

### Flow A — Generate a week (first run / empty state)
1. User opens the app; no program exists → a clear **"Generate your week"** CTA.
2. User answers: **days per week** (2–6), **experience** (beginner / intermediate
   / advanced), **equipment** (full gym / dumbbells only / bodyweight),
   **split style** (Full-body / Upper–Lower).
3. App generates the week and shows the weekly view.

### Flow B — Live in the week
1. User sees the 7-day view: lift days populated with exercises + sets/reps,
   rest days, plus any runs they've added.
2. User adds runs where they want them (type + distance).
3. User tweaks lift sessions (swap/edit/add/remove exercises, adjust sets/reps),
   or drags/moves a session to another day.
4. As the week goes, user checks off completed sessions.
5. A targets widget shows: lifts done / target, km done / target.

### Flow C — Set targets
1. User sets weekly targets: number of lifts, total km.
2. Progress updates as sessions are checked off (km summed from runs marked done).

### Flow D — Regenerate
1. User triggers "Generate" again with new inputs.
2. The current program is **replaced** by the new one (one active program at a
   time). *(See Edge Cases — recommend adding a confirm step.)*

## Data Model

All data is local to one device (browser storage) in v1. Keep persistence behind
a thin storage layer so it can be swapped for a cloud backend later without
touching UI logic.

### Entities
- **Program** — the one active program.
  - `id`, `createdAt`
  - `settings`: `{ daysPerWeek, experience, equipment, splitStyle }`
  - `days`: array of 7 **Day** objects (Mon–Sun)
  - `weeklyTargets`: `{ liftsTarget: number, kmTarget: number }`

- **Day** — one calendar day.
  - `weekday` (mon–sun)
  - `liftSession?`: **LiftSession** (present on assigned lift days)
  - `runs`: array of **Run** (user-added; usually empty)
  - a day with no liftSession and no runs renders as **rest**

- **LiftSession**
  - `focus`: `"full" | "upper" | "lower"`
  - `exercises`: array of **ExerciseInstance**
  - `done`: boolean

- **ExerciseInstance** — an exercise as scheduled.
  - `exerciseId` (points into the library), `name` (denormalized for display)
  - `sets`, `reps` (reps may be a range string like "8–10")
  - `done?` optional (session-level `done` is enough for v1)

- **Run** — user-added.
  - `id`, `type`: `"easy" | "tempo" | "intervals" | "long"`
  - `distanceKm`, `note?`, `done`: boolean

- **Exercise** (library entry — seeded, read-only data bundled in the app)
  - `id`, `name`
  - `category`: one of `squat | hinge | lunge | push-h | push-v | pull-h |
    pull-v | core | calf | arms`
  - `muscleGroups`: string[]
  - `equipment`: subset of `["barbell","dumbbell","machine","bodyweight"]`
  - `bodyRegion`: `"upper" | "lower" | "core"` (used for split filtering)

Persistence: single active `Program` persisted to browser storage; rehydrate on
load. Empty/missing → show the generate CTA.

## Generator Rules (the heart — implement concretely, don't hand-wave)

**Seed the exercise library** with a reasonable starter set (~30–50 exercises)
covering every `category` across all equipment tiers, so filtering by equipment
still leaves valid choices. Tag each with category, muscleGroups, equipment,
bodyRegion.

**1. Lift-day placement.** `daysPerWeek` lift days are spread across the week so
they're not all bunched together. Suggested mapping:
- 2 → Mon, Thu
- 3 → Mon, Wed, Fri
- 4 → Mon, Tue, Thu, Fri
- 5 → Mon, Tue, Wed, Fri, Sat
- 6 → Mon–Sat
Remaining days = rest (user can add runs anywhere).

**2. Split assignment.**
- **Full-body:** every lift day has `focus: "full"`.
- **Upper–Lower:** alternate `upper, lower, upper, lower…` across lift days in
  order. (Odd number of days → one extra upper.)

**3. Exercise selection per day** (filter library by chosen `equipment` first):
- **Full-body day (~5 exercises):** one each from `squat`/`hinge` (lower),
  a `push-h` or `push-v` (upper push), a `pull-h` or `pull-v` (upper pull),
  plus one `core` or accessory. Ensure lower + upper both represented.
- **Upper day (~5):** `push-h`, `push-v`, `pull-h`, `pull-v`, `arms`.
- **Lower day (~5):** `squat`, `hinge`, `lunge`, `calf`, `core`.
- Pick deterministically-but-varied (e.g. rotate choices) so regenerating with
  the same inputs can yield a slightly different but valid week. Never pick an
  exercise whose equipment isn't available.

**4. Sets/reps by experience:**
- **Beginner:** 3 × 8–10; ~4 exercises/day.
- **Intermediate:** 3–4 × 6–10; ~5 exercises/day.
- **Advanced:** main lifts 4 × 5–8, accessories 3 × 10–12; ~5–6 exercises/day.

**5. Progression:** none in v1 (single repeating week). Keep the data shape open
to a future `weekInBlock` field so multi-week is a clean add.

**6. Robustness:** the generator must always produce a valid, non-empty week for
any allowed input combination (including bodyweight-only + Upper–Lower). If a
category has no available exercise for the chosen equipment, substitute the
nearest available category rather than emitting an empty slot.

## Tech Stack & Environment

**Stack (user chose Next.js):**

- **Next.js (App Router) + TypeScript** — user's explicit choice. Note: this app
  is local-only with no backend in v1, so most of Next's server-side features
  (SSR, API routes, server components fetching data) go unused for now — that's
  fine. The payoff is learning value and a ready path to add a backend/accounts
  later. Build the interactive app as **client components**.
- **Tailwind CSS (v4)** — user's default styling preference.
- **Zustand + its `persist` middleware** for state, persisting to `localStorage`.
  This gives local persistence *and* a clean seam to swap for a cloud store later.
  (This doubles as a good learning piece for the user — explain the store setup.)
- **date-fns** for week/day handling (Mon–Sun logic).
- No backend, no server, no auth in v1.
- Runs in the **browser**, responsive enough to use on a phone browser, but
  desktop-first is fine. Single device (no sync) is acceptable for v1.
- Fresh repo (nothing to integrate into). Include a short README explaining how
  to run it and how the generator + storage layer work.

### Next.js-specific gotcha (important — get this right)
`localStorage` does not exist on the server. Any code that touches it (the Zustand
`persist` store, initial reads) must run **client-side only**:
- Mark interactive components with `"use client"`.
- Guard against **hydration mismatch**: don't render persisted state during SSR.
  A clean pattern is a `hasHydrated` flag on the store (Zustand persist exposes
  `onRehydrateStorage` / `persist.hasHydrated()`); render a neutral placeholder
  until the store has rehydrated on the client, then swap in the real data.
- Keep the **generator a pure, framework-agnostic TypeScript module** (no React,
  no Next imports). This keeps it testable and lets the user reuse it in a future
  React Native version.

## Integrations & Auth

**None.** No accounts, no login, no external APIs, no external exercise database.
The exercise library is bundled seed data. (Auth + cloud are explicitly deferred.)

## Non-Functional Requirements

- **Scale:** one user, one device. No concurrency concerns.
- **Sensitive data:** only personal training data, stored locally in the browser.
  No special handling needed; do not send it anywhere.
- **Offline:** inherently works offline (no network calls). Don't add network
  dependencies that break this.
- **Performance:** trivial data volumes; no special optimization needed. Keep it
  snappy and simple.

## Edge Cases & Error Handling

- **Empty state (no program):** show a friendly "Generate your week" CTA, not a
  blank screen.
- **Regenerate = replace:** per the user's choice, generating replaces the active
  program directly. **Recommended:** add a small confirm dialog before overwriting
  so a stray tap can't wipe the week — implement this as the default behavior
  unless it adds meaningful complexity.
- **Invalid/empty inputs:** validate the generator form (days 2–6, all fields
  chosen) before generating; disable the button until valid.
- **Bodyweight-only equipment:** generator must still produce a full valid week
  (see Generator Rule 6).
- **Editing down to nothing:** if the user removes all exercises from a lift day,
  keep the day but show it as empty/rest rather than crashing.
- **Adding a run to a lift day:** allowed — a day can hold both a lift session and
  one or more runs.
- **Targets with no matching activity:** km progress = sum of `distanceKm` for
  runs marked `done`; lifts progress = count of lift sessions marked `done`.
  Progress can exceed target (show it, don't cap).

## Assumptions & Defaults Used

These were chosen to fill gaps the interview didn't cover. Flag any you disagree
with and they can be changed:

1. **Split model:** "choose one split style for the whole week" (Full-body OR
   Upper–Lower), not per-day. Per-day control is a documented later add.
2. **Split styles offered:** Full-body and Upper–Lower only (no Push/Pull/Legs)
   to keep v1 simple.
3. **`daysPerWeek` refers to strength/lift days.** Runs are added on top of these
   (or on rest days), not counted in that number.
4. **Lift-day placement** uses the fixed spread mapping above (user can move days).
5. **~4–6 exercises per day** with the sets/reps schemes above — tuned for a
   realistic-but-not-overwhelming session.
6. **Main weekly view is a single week (Mon–Sun)**, not a full month calendar.
   Month view is a later add.
7. **Stack: Next.js (App Router) + TS + Tailwind + Zustand+persist + date-fns** —
   Next.js is the user's explicit choice. The generator is kept as a pure TS
   module so it could be reused in a future React Native app.
8. **Confirm-before-regenerate** added as a safety default even though the user
   picked plain "replace."
9. **Working title only** — "Weekly Workout Planner." User will rename.

## Definition of Done

A tester (or the user) should be able to confirm ALL of these:
1. From an empty state, entering days/experience/equipment/split and generating
   produces a **valid, non-empty week** matching the chosen split.
2. The **weekly view** correctly shows lift days (exercises + sets/reps), rest
   days, and any runs added.
3. User can **add and edit runs** (type + distance + note) on any day.
4. User can **edit lift sessions**: swap an exercise (same category), change
   sets/reps, add/remove an exercise, move a session to another day.
5. User can **check off** lift sessions and runs as done.
6. User can **set weekly targets** and see **progress** update as things are
   checked off (lifts count; km summed from done runs).
7. **Reloading the page preserves everything** (local persistence works).
8. **Regenerating replaces** the active program (with a confirm step if added).
9. The generator produces a valid week for **every allowed input combination**,
   including bodyweight-only + Upper–Lower.

### Explicitly OUT OF SCOPE for v1
Accounts/login, cloud sync, multi-device, friend sharing, multi-week progression,
per-day split control, real workout logging (weights/reps history), program
history, auto-generated runs, month calendar, native mobile app, PWA install.

## Suggested Build Order (milestones, not a full plan)

1. **Scaffold** — `create-next-app` (App Router, TS) + Tailwind; app shell +
   empty state. Set up the client-component + hydration pattern early.
2. **Exercise library** — seed the tagged exercise data + a couple of helper
   selectors (filter by equipment/category).
3. **Generator** — pure function: inputs → Program. Unit-test it against the
   robustness rules. (No UI yet — verify in tests/console.)
4. **Store + persistence** — Zustand store holding the active Program, persisted
   to localStorage. Generate flow wired to the store.
5. **Weekly view** — render the 7-day week from the store (lift days, rest, runs).
6. **Check-off + targets** — done toggles; targets widget + progress.
7. **Runs** — add/edit run UI.
8. **Editing** — swap/edit/add/remove exercises; move sessions between days.
9. **Polish** — empty state, regenerate confirm, input validation, responsive
   pass, README.
