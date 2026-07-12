# Weekly Workout Planner

A personal web app for planning one training week that mixes **strength** and
**running**. Answer four questions and a rule-based generator builds a sensible
week of lift sessions; you add runs, tweak everything, tick things off, and
track weekly targets. All data lives in your browser — no accounts, no backend.

## Run it

```bash
npm install     # first time only
npm run dev     # start the dev server
```

Open <http://localhost:3000>.

Other scripts:

```bash
npm run build   # production build
npm test        # run the unit tests (Vitest)
npm run lint    # ESLint
```

## What it does

- **Generate a week** — pick days/week (2–6), experience, equipment (full gym /
  dumbbells / bodyweight / **kettlebell**), and split (Full-body or Upper–Lower).
  The generator fills lift days with exercises + sets/reps and leaves the rest as
  rest days.
- **Kettlebell mode** — picking "Kettlebell" builds a week from KB + bodyweight
  moves (swings, cleans, snatches, get-ups, presses, carries…). Ballistic moves
  get their proper schemes (swings ~5×15–20, snatches per side, get-ups low reps,
  carries in metres) rather than a barbell strength scheme.
- **Weekly view** — a Mon–Sun grid of day cards (lift session / runs / rest).
- **Add runs** — type (easy/tempo/intervals/long) + distance + optional note, on
  any day (a day can hold a lift *and* runs).
- **Edit the plan** — swap an exercise (same category), change sets/reps,
  add/remove exercises, and move a session to another day.
- **Check off** lift sessions and runs as done.
- **Targets + progress** — set a target number of lifts and total km; progress
  updates as you check things off (km summed from runs marked done).
- **Persistence** — everything survives a page reload (browser localStorage).
- **Regenerate** — replaces the current week (with a warning before it does).

## How it's built

### Tech
Next.js (App Router) + TypeScript · Tailwind CSS v4 · Zustand (+ persist) ·
date-fns · Vitest for tests. No backend/auth in v1.

### The two pieces worth understanding

**1. The generator — `src/lib/generator.ts`**

A **pure, framework-agnostic** function: `generateProgram(settings, seed)` →
`Program`. No React, no Next, no browser assumptions. That keeps it easy to
unit-test and reusable (e.g. a future React Native app). It implements the spec
rules directly:

- *Placement* — a fixed spread of lift days per `daysPerWeek` (`PLACEMENT`).
- *Split* — Full-body = every day `full`; Upper–Lower = alternate upper/lower.
- *Selection* — each day is built from ordered category "slots" (`SLOTS`); it
  picks one available exercise per slot, filtered by your equipment.
- *Sets/reps* — vary by experience; the first two lifts of a day are the heavier
  "main lifts".
- *Sets/reps by load type* — a movement's optional `loadType`
  (swing/snatch/getup/carry) overrides the experience-based scheme, so kettlebell
  ballistics get realistic reps. `computeSetsReps()` is the shared helper.
- *Robustness* — if a category has no exercise for your equipment (e.g.
  bodyweight-only), it substitutes the nearest available movement rather than
  leaving a gap. Proven by tests across **all 120 input combinations**.
- *`seed`* — same seed ⇒ identical week (great for tests); the app passes a fresh
  seed on regenerate so you get a slightly different-but-valid week each time.

The exercise library it draws from is bundled seed data in
`src/lib/exercises.ts` (~40 exercises, every category covered at every equipment
tier — including a bodyweight option for each).

**2. The storage layer — `src/store/useProgramStore.ts`**

A **Zustand** store holds the single active `Program` and is the only place the
UI reads/writes state. The `persist` middleware transparently saves it to
`localStorage` and reloads it on startup — that's the whole persistence
requirement. It's also a clean **seam**: swapping to a cloud backend later means
changing this one file, not the UI.

*Next.js gotcha handled here:* `localStorage` doesn't exist on the server, so the
store is empty during SSR. A `hasHydrated` flag flips true once persist finishes
loading on the client; `src/app/page.tsx` shows a neutral placeholder until then,
avoiding a hydration mismatch.

### Layout

```
src/
  lib/
    types.ts        # domain types (Program, Day, LiftSession, Exercise, Run…)
    exercises.ts    # seeded exercise library + equipment/category selectors
    generator.ts    # the pure generator (the heart)
    options.ts      # form option lists + display labels
  store/
    useProgramStore.ts   # Zustand store + persist (the storage seam)
  components/
    EmptyState.tsx  · GenerateForm.tsx · WeeklyView.tsx · DayCard.tsx
    TargetsWidget.tsx · RunForm.tsx · Modal.tsx
  app/
    page.tsx        # hydration gate → EmptyState or WeeklyView
    layout.tsx · globals.css
```

Tests live next to their subjects (`*.test.ts`).

## Not in v1 (by design)

Accounts, cloud sync, multi-week progression, per-day split control, real
workout logging, program history, auto-generated runs, month view, PWA. The data
shapes leave room to add these later (e.g. a future `weekInBlock` field).
