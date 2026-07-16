<!-- refreshed: 2026-07-16 -->
# Architecture

**Analysis Date:** 2026-07-16

## System Overview

```text
┌────────────────────────────────────────────────────────────────┐
│                    Next.js App Router                           │
│              `src/app/layout.tsx`, `src/app/page.tsx`           │
│                   (client-side entry point)                      │
└───────────────────────┬────────────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
        ▼               ▼               ▼
┌──────────────┐ ┌────────────────┐ ┌──────────────┐
│  EmptyState  │ │ WeeklyView (+  │ │ ActiveWorkout│
│ "Generate"   │ │  Modal/Form)   │ │ (full-screen │
│   screen     │ │ `src/components│ │   workout)   │
│              │ │  /WeeklyView.  │ │              │
└──────────────┘ │  tsx`           │ └──────────────┘
                 └────────────────┘
                        ▲
                        │ (all read/write state)
                        ▼
        ┌───────────────────────────────┐
        │  Zustand Store (Single source  │
        │  of truth)                    │
        │  `src/store/useProgramStore.ts`│
        │  (hydrated from localStorage)  │
        └───────────────┬───────────────┘
                        │
         ┌──────────────┼──────────────┐
         │              │              │
         ▼              ▼              ▼
    ┌─────────┐  ┌──────────────┐  ┌────────┐
    │Generator │  │  Exercise    │  │ Options│
    │ (pure)   │  │  Library     │  │ (maps) │
    │`lib/     │  │ `lib/        │  │`lib/   │
    │generator │  │ exercises.ts`│  │options │
    │.ts`      │  │              │  │.ts`    │
    └─────────┘  └──────────────┘  └────────┘
        │              │
        └──────┬───────┘
               │
               ▼
         ┌──────────────┐
         │ Domain Types │
         │ (immutable)  │
         │`lib/types.ts`│
         └──────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| **Home** | Hydration gate; show EmptyState or WeeklyView | `src/app/page.tsx` |
| **EmptyState** | "No program" screen with generate CTA | `src/components/EmptyState.tsx` |
| **WeeklyView** | Main screen: header, targets, day-card grid, modals | `src/components/WeeklyView.tsx` |
| **DayCard** | One day: lift session + runs, edit/delete, start workout button | `src/components/DayCard.tsx` |
| **ActiveWorkout** | Full-screen guided lift session (set-by-set progress) | `src/components/ActiveWorkout.tsx` |
| **GenerateForm** | Settings form for initial generation or regenerate | `src/components/GenerateForm.tsx` |
| **RunForm** | Modal for adding/editing a run on a day | `src/components/RunForm.tsx` |
| **TargetsWidget** | Header: lifts target (from settings), runs target (derived) | `src/components/TargetsWidget.tsx` |
| **Modal** | Reusable overlay container (for forms) | `src/components/Modal.tsx` |
| **Select** | Reusable dropdown input | `src/components/Select.tsx` |

## Pattern Overview

**Overall:** Unidirectional data flow with a single Zustand store as the central state container.

**Key Characteristics:**
- **Framework-agnostic generator:** The pure strength generator (`lib/generator.ts`) has no React/Next imports, making it testable and reusable (e.g., a future React Native app).
- **Store-driven mutations:** All state changes flow through Zustand store actions. Components read state via hooks and dispatch mutations via actions — never mutate directly.
- **Client-only app:** Everything is a client component (top-level "use client" gate in `page.tsx`). No server rendering of persisted state — localStorage only exists on the client.
- **Hydration-safe design:** The store includes a `hasHydrated` flag + rehydration hook to avoid server/client mismatches when localStorage loads async.
- **Immutable program tree:** The `Program` is immutable; mutations return new objects. Store actions (e.g., `updateDay`, `updateSessionExercise`) create copies rather than mutating in place.

## Layers

**Presentation Layer (Components):**
- Purpose: Render the UI and dispatch store actions in response to user input
- Location: `src/components/`
- Contains: React client components (DayCard, WeeklyView, GenerateForm, etc.)
- Depends on: Zustand store, domain types (`lib/types.ts`), option helpers (`lib/options.ts`)
- Used by: Next.js App Router

**State Management (Zustand Store):**
- Purpose: Hold the single active `Program` and all mutations; persist to localStorage
- Location: `src/store/useProgramStore.ts`
- Contains: Store shape, actions, middleware (persist)
- Depends on: Generator, exercise library, domain types
- Used by: All components via hooks

**Core Logic (Pure Generator):**
- Purpose: Build a `Program` from settings (deterministic; same seed → same week)
- Location: `src/lib/generator.ts`
- Contains: Rule-based day placement, lift focus assignment, exercise selection, sets/reps computation
- Depends on: Exercise library, domain types
- Used by: Store's `generate` action

**Data (Exercise Library):**
- Purpose: Seed library of 40+ exercises with equipment, categories, body regions, load types
- Location: `src/lib/exercises.ts`
- Contains: `EXERCISES` array + selector functions (`availableExercises`, `exercisesInCategory`)
- Depends on: Domain types
- Used by: Generator (for picking), store actions (for swapping), components (for lists)

**Types & Options:**
- Purpose: Immutable domain definitions and UI option helpers
- Location: `src/lib/types.ts`, `src/lib/options.ts`
- Contains: Program, Day, Run, Exercise shapes + UI labels/mappings
- Depends on: None
- Used by: Generator, store, components

## Data Flow

### Primary Request Path: Generate a Program

1. User clicks "Generate" in EmptyState or "Regenerate" in WeeklyView modal
2. GenerateForm collects settings (daysPerWeek, experience, equipment, splitStyle)
3. Form calls `store.generate(settings)`
4. Store action:
   - Generates a fresh seed (Date.now()) for deterministic-but-varied output
   - Calls pure `generateProgram(settings, seed)` 
   - Sets `program` in state (persisted to localStorage via middleware)
5. Component re-renders with the new program (hydration gate already passed)
6. WeeklyView mounts and displays 7 DayCards from `program.days`

**Files involved:** `src/app/page.tsx` (entry) → `src/components/GenerateForm.tsx` → `src/store/useProgramStore.ts` → `src/lib/generator.ts` → `src/lib/exercises.ts`

### Secondary Flow: Guided Workout (Set-by-Set Progress)

1. User opens a lift day by clicking "Start workout" on a DayCard
2. DayCard calls `store.startWorkout(weekday)` → sets `activeWorkout` in store
3. ActiveWorkout component (always mounted in WeeklyView) detects `activeWorkout` is set
4. ActiveWorkout renders full-screen with the day's exercises, one at a time
5. User taps "Done set" → calls `store.completeSet(weekday, index)`
6. completeSet action:
   - Finds the exercise, increments `setsDone` (capped at `sets`)
   - Recomputes session's `done` flag (true if all exercises have all sets done)
   - Returns new program
7. When last set of last exercise is logged, session `done` becomes true
8. ActiveWorkout shows "Workout complete" and waits for "Close"
9. User closes → calls `store.endWorkout()` → resets `activeWorkout` to null
10. Progress (`setsDone`) is persisted; closing mid-workout and reopening resumes where you left off

**Files involved:** `src/components/DayCard.tsx` → `src/components/ActiveWorkout.tsx` → `src/store/useProgramStore.ts`

### Tertiary Flow: Add/Edit Runs

1. User clicks "Add run" on a DayCard
2. RunForm modal opens (read-only list of run types, input for distance/note)
3. Form calls `store.addRun(weekday, { type, distanceKm, note })`
4. addRun action creates a new `Run` (with uid), appends to day's `runs` array
5. Component re-renders, run appears in the day's list
6. User can edit: calls `store.updateRun(weekday, runId, patch)` (updates type/distance/note)
7. User can delete: calls `store.removeRun(weekday, runId)`
8. Runs are persisted to localStorage as part of the program

**Files involved:** `src/components/DayCard.tsx` → `src/components/RunForm.tsx` → `src/store/useProgramStore.ts`

### State Management:

- **Persistent state:** The entire `Program` (settings, days with exercises/runs, targets) is saved to localStorage via Zustand's `persist` middleware under key `"workout-planner-v1"`
- **Transient state:** `activeWorkout` (which day's workout is open) and `hasHydrated` (rehydration flag) are NOT persisted — they reset on page reload
- **Initialization:** On first load, Zustand calls the store's `onRehydrateStorage` hook, which sets `hasHydrated` to true. The `Home` component uses this flag to render a loading placeholder until the store is ready

## Key Abstractions

**Exercise Instance (in a day):**
- Purpose: A snapshot of an exercise as scheduled in the program (name, sets, reps, progress)
- Examples: `src/lib/types.ts` → `ExerciseInstance` interface
- Pattern: Exercises are denormalized into the Day so the UI never needs to look back into the library; the `exerciseId` links back if swapping is needed

**Load Type Scheme:**
- Purpose: Special sets/reps for non-standard movements (kettlebell swings, snatches, Turkish get-ups, loaded carries)
- Examples: `src/lib/generator.ts` → `SPECIAL_SCHEMES` + `computeSetsReps()`
- Pattern: When adding/swapping an exercise with a special load type, the store detects it and applies the correct scheme (no strength rep range for a swing)

**Session Completion:**
- Purpose: A lift session is marked `done` when every exercise has every set logged (via `setsDone`)
- Examples: `src/store/useProgramStore.ts` → `updateSessionExercise()` helper
- Pattern: The `done` flag is derived from the exercises' progress; it's not a separate toggle. Finishing the last set auto-marks the session complete

## Entry Points

**Web (Browser):**
- Location: `src/app/page.tsx` (Home component, client-side)
- Triggers: User opens the app in a browser; next-dev or next start serves it
- Responsibilities: Hydration gate (wait for localStorage), render EmptyState or WeeklyView

**PWA (Home Screen):**
- Location: `src/app/manifest.ts`, `src/app/icon.png`, `src/app/apple-icon.png`
- Triggers: User "Add to Home Screen" on iOS/Android
- Responsibilities: Manifest defines app name, icons, theme color; iOS appleWebApp metadata enables standalone mode

## Architectural Constraints

- **Client-only state:** No backend, no accounts. All data lives in the browser (localStorage). Sharing or syncing requires manual export/import later.
- **Single active program:** The store holds exactly one `Program` at a time. Users can clear and regenerate, but there's no "program history" or "multi-week view" yet.
- **Generator determinism:** Same `(settings, seed)` → same `Program`. This is intentional so regenerating is predictable, but it also means the exercise library and generator rules are tightly coupled.
- **No circular imports:** Core libs (`types.ts`, `generator.ts`, `exercises.ts`) don't import from components or store; the dependency graph is strictly downward.
- **Immutable program tree:** Mutations create new objects (spread operator) so React re-renders correctly. No in-place mutations of `program` or `day`.
- **Hydration safety:** Server doesn't know about localStorage. The Home component explicitly gates rendering behind `hasHydrated` to prevent hydration mismatches.

## Anti-Patterns

### Direct Mutation of Program

**What happens:** A component does `day.liftSession.done = true` or modifies an array in place

**Why it's wrong:** React won't detect the change (it's not a new object), so the UI won't re-render. localStorage won't update because Zustand didn't see the mutation.

**Do this instead:** Call a store action, e.g., `store.toggleLiftDone(weekday)`. All mutations go through store actions that return a new `Program` object.

### Calling Generator with No Seed

**What happens:** Code does `generateProgram(settings)` without passing a seed, so it defaults to 0

**Why it's wrong:** Every time the app reloads, it generates the same week (since seed is always 0), so "regenerate" never produces variety.

**Do this instead:** The store's `generate` action passes a fresh seed: `const seed = Date.now()`. Always regenerate with a new seed so users see different exercises.

### Adding Exercising Directly to a Day

**What happens:** Code does `day.liftSession.exercises.push(newExercise)` instead of using store actions

**Why it's wrong:** Same as direct mutation — React won't see it, localStorage won't save it.

**Do this instead:** Use `store.addExercise(weekday, exerciseId)`. The action creates the instance with the correct sets/reps (based on experience + load type), appends it, and returns a new day.

## Error Handling

**Strategy:** Defensive, with silent failures and no-ops.

**Patterns:**
- **Unknown exercise ID:** If a swap/add references a non-existent exercise, the store action returns the state unchanged (no-op)
- **Invalid weekday:** Trying to start a workout on a rest day is prevented by the UI (DayCard only shows "Start workout" if a lift session exists)
- **No program:** If the store is in its empty state (`program === null`), most mutations are guarded with `if (!state.program) return state` to prevent crashes
- **Hydration timing:** Rendering is gated by `hasHydrated` so components never try to read from an uninitialized store

## Cross-Cutting Concerns

**Logging:** None — the app is entirely deterministic and client-side. No error tracking or analytics yet.

**Validation:** 
- **Settings validation:** The GenerateForm only allows valid enum values (via `Select` dropdowns)
- **Exercise library coverage:** `exercises.ts` is checked at build time (no TypeScript errors if a category is missing bodyweight options)

**Authentication:** Not applicable — this is a local, single-user app.

---

*Architecture analysis: 2026-07-16*
