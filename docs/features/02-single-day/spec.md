# Feature 2 — Single-day workout generation (S)

## Goal

"I want to train today, not plan a week." Pick a focus, equipment and experience,
get one generated strength session in seconds, and step straight into the guided
workout. It lives next to the week and never changes it.

## Done when

1. `generateSession(focus, settings, seed)` is exported from `src/lib/generator.ts`.
   It reuses `buildSession`, and the generator stays pure.
2. Tests show a valid session for **every** combination: 3 focuses × 3 experiences
   × 4 equipment = 36. A valid session means non-empty, the right exercise count,
   every move available for the equipment, and no duplicates. Same seed gives the
   same session, and a different seed gives a different one.
3. A "Quick workout" form (focus, experience, equipment) opens from the week view
   **and** from the empty state. Submitting it does **not** modify `program`.
4. Submitting opens the generated session in the existing `ActiveWorkout` overlay:
   set-by-set progress, undo, restart and the completion screen all work.
5. Back-compat: localStorage data saved before this feature still loads (no
   `quickWorkout` key → `null`), with a store test that proves it.
6. `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` are all green.

## Not doing

- Replacing or adding a day in the current week with the quick workout
- Counting quick workouts toward weekly targets
- Editing the quick session (swap/add/remove) before or during the workout. You
  can just generate a new one.
- History of past quick workouts / real logging (Parking lot)
- Rest timer (Parking lot)
- Runs in the quick workout (strength only)
- A separate route/page. The quick workout reuses the overlay pattern.

## Constraints (from AGENTS.md)

- **Generator stays pure:** no React/Next/DOM in `generator.ts`. Same seed ⇒ same
  session. The store passes `Date.now()` as the seed.
- **Store is the only state seam:** the quick session lives in the store, and
  components only call actions.
- **Persisted shapes stay back-compatible:** `quickWorkout` is a new *optional*
  persisted key. Old data has no such key and loads as `null`.
- **Sets/reps come from `computeSetsReps()`.** This works automatically via
  `buildSession` → `toInstance`.
- **Colours:** the quick workout is strength, so it's **pink**.
- **Hydration gate** in `page.tsx` stays untouched.

## Plan

Each step leaves `npm test` + `npx tsc --noEmit` green.

- [x] **1. Generator: export `generateSession`**
      `src/lib/generator.ts`, `src/lib/generator.test.ts`
  - Add `type SessionSettings = Pick<ProgramSettings, "experience" | "equipment">`.
    Narrow `buildSession` / `pickForSlot` to it (they never used `daysPerWeek` or
    `splitStyle`). `generateProgram` still passes a full `ProgramSettings`, which
    fits.
  - `export function generateSession(focus: LiftFocus, settings: SessionSettings, seed = 0): LiftSession`
    → `buildSession(focus, settings, 0, seed)`.
  - Tests: brute-force all 36 combos (checks as in done-criterion 2) + determinism
    + seed variety. The existing 120-combo week tests must stay unchanged and green.

- [x] **2. Store: a quick-workout slot + a widened workout target**
      *(Steps 2 + 3 had to land together to keep `tsc` green. Also fixed the store
      test setup: persist reads `window.localStorage`, so it was silently off in
      tests before.)*
      `src/store/useProgramStore.ts`, `src/store/useProgramStore.test.ts`
  - Add `export type WorkoutTarget = Weekday | "quick"`.
  - New state `quickWorkout: LiftSession | null`. Add it to `partialize` so a
    half-done quick workout resumes after reload.
  - New action `startQuickWorkout(focus, settings)`: generate with a `Date.now()`
    seed, store the session, and set `activeWorkout: "quick"`.
  - `activeWorkout`, `startWorkout`, `completeSet`, `undoSet` and
    `resetSessionProgress` take a `WorkoutTarget`. Add one helper,
    `updateTargetSession(state, target, fn)`, that routes to either a program day
    or `quickWorkout`. The existing week behaviour doesn't change, and `DayCard`
    call sites still type-check because a `Weekday` is a valid target.
  - Tests: starting a quick workout leaves `program` untouched. It also works when
    `program` is null. `completeSet("quick")` caps and auto-marks done. Rehydrating
    an old-shape localStorage blob gives `quickWorkout === null`.

- [x] **3. ActiveWorkout: render either target**
      `src/components/ActiveWorkout.tsx`, `src/components/WeeklyView.tsx`, `src/app/page.tsx`
  - Resolve the session from the target: a day's `liftSession` or `quickWorkout`.
  - Header label: "Quick workout" instead of the weekday. Completion copy: drop
    "marked done in your week" for quick workouts.
  - Move the `<ActiveWorkout />` mount from `WeeklyView` to `page.tsx` (after the
    hydration gate) so it also works from the empty state.

- [x] **4. Quick-workout form + entry points**
      new `src/components/QuickWorkoutForm.tsx`, `src/components/GenerateForm.tsx`,
      `src/lib/options.ts`, `src/components/WeeklyView.tsx`, `src/components/EmptyState.tsx`
  - Add `FOCUS_OPTIONS` to `options.ts`, built from the existing `FOCUS_LABELS`.
  - Export `Field` + `SegmentedGroup` from `GenerateForm.tsx` so both forms share
    them. This is a small extraction, not a redesign.
  - Form: focus / experience / equipment. When a week exists, pre-fill experience
    and equipment from it. Submit → `startQuickWorkout` → close the modal.
  - Entry points (both open a `Modal`):
    - Week view: a "⚡ Quick workout" button in the header, next to Regenerate.
    - Landing page (empty state): a "⚡ Quick workout" **button** directly under the
      "Generate my week" button. Style it as a secondary button so "Generate my
      week" stays the main action.

- [x] **4b. Fixes from `/verify`** (see `verify.md`)
      *(Changed after review by the user: "Resume quick workout" REPLACES the
      "Quick workout" button while one is unfinished (shared rule:
      `selectCanResumeQuick` in the store). The overlay got an "End workout"
      button, for quick workouts only, with a confirm step. It discards the
      session via `discardQuickWorkout`.)*
  - **Must fix:** a "Resume quick workout" button (pink) in both entry points, shown
    when `quickWorkout && !quickWorkout.done`, that calls `startWorkout("quick")`.
  - **Should fix:** gate `ActiveWorkout`'s Escape/scroll-lock effect on "the overlay
    is actually showing", and correct the stale comments.
  - **Nits:** add a test that `completeSet(weekday)` leaves `quickWorkout` untouched,
    and comment that `clear()` intentionally leaves `quickWorkout`.

- [ ] **5. Manual check + full checks**
  - In `npm run dev`: start a quick workout from both entry points, finish it,
    reload mid-workout and resume, and confirm the week is unchanged.
  - [x] Run `npm run lint` + `npm run build` (both green; 1 lint warning in
        `RunForm.tsx` was already there before this feature)
  - [ ] Manual check in the browser (the user does this)

## Risks

- **Widening `activeWorkout`** touches the guided-workout logic, which has no
  component tests (known tech debt). The store tests cover the actions. The
  overlay itself needs the manual check in step 5.
- **The `initializedFor` "adjust state during render" trick** in `ActiveWorkout`
  compares targets by value. `"quick"` → `"quick"` (generating a second quick
  workout) won't re-position the cursor. This is fine because you can't generate
  while the overlay is open, but keep it in mind.
- **Header crowding on mobile** with two buttons. Keep the labels short.
- **Persisted key:** adding `quickWorkout` to `partialize` is safe for old data,
  but don't rename the storage key (`workout-planner-v1`).

## Recommended mode

**`normal`.** The generator change is a thin wrapper, and the rest is store + UI
patterns already in this codebase. If you want an interview-worthy bit to write
yourself, take the `WorkoutTarget` routing helper in step 2.
