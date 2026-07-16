# Codebase Concerns

**Analysis Date:** 2026-07-16

## Tech Debt

**Empty exercise list edge case:**
- Issue: If a user removes all exercises from a lift session via the edit UI, the session becomes non-functional but remains in the day
- Files: `src/components/DayCard.tsx` (line 142), `src/lib/types.ts`
- Impact: An "empty" session cannot be marked done (no progress to log) and wastes a scheduled lift day; the UI shows "No exercises. Add one below, or it counts as rest" but doesn't auto-convert to a rest day or warn before saving
- Fix approach: Either auto-remove empty sessions on save, or add validation to prevent removing the last exercise (with a confirmation prompt). The PLAN.md notes this implicitly but doesn't address it explicitly.

**Session swap behavior on moveSession is non-obvious:**
- Issue: `moveSession()` in `useProgramStore.ts` (lines 408-434) swaps sessions between days rather than moving—if the target day already has a session, it exchanges them
- Files: `src/store/useProgramStore.ts` (moveSession action)
- Impact: Users expecting a move may be surprised that a session on the destination day gets pushed to the source day; no visual confirmation or warning before the swap
- Fix approach: Consider renaming the action to `swapSessions` to clarify intent, or add a confirmation dialog in `MoveSessionControl` (`src/components/DayCard.tsx`, line 395) to explain the swap behavior

**Reps input accepts any string length without validation:**
- Issue: In `ExerciseEditRow` (`src/components/DayCard.tsx`, line 341), the reps input is a plain text field with no length limits or format validation
- Files: `src/components/DayCard.tsx` (line 341)
- Impact: A user could enter 100+ characters, breaking the UI layout of the day card or active-workout display (lines wrapping in the exercise name area)
- Fix approach: Add `maxLength={20}` to the reps input and/or use pattern validation; document the expected format (e.g., "8–10" or "3–5 / side")

**Index-based exercise editing can become inconsistent:**
- Issue: Exercise indices are used to identify which exercise to edit/remove/swap (e.g., `index` parameter in store actions). If multiple edits happen in quick succession, an index could point to the wrong exercise
- Files: `src/store/useProgramStore.ts` (updateSessionExercise), `src/components/DayCard.tsx` (ExerciseEditRow)
- Impact: Unlikely in normal use (UI disables rapid clicks), but if a user edits an exercise, removes one above it, then tries to undo, the index reference breaks
- Fix approach: Switch to exercise-id-based identification instead of array indices (requires adding a mutable `id` field to `ExerciseInstance`, or deriving it from `exerciseId + order`). Lower priority since the current state is immutable.

**localStorage has no error handling:**
- Issue: If localStorage is unavailable (private browsing, quota exceeded, or sandboxed iframe), Zustand's persist will silently fail to save
- Files: `src/store/useProgramStore.ts` (persist middleware)
- Impact: User's program appears to save but resets on reload; no visible warning
- Fix approach: Add a try-catch around the persist onRehydrateStorage callback or monitor localStorage.setItem; show a toast/banner if persistence fails

## Known Bugs

**Hydration edge case with stale activeWorkout state:**
- Symptoms: If the browser reloads while a guided workout is open, the page loads with `activeWorkout` set to a weekday (from store state? No—`activeWorkout` is explicitly excluded from persist), so it should reset to null. Verify the exclude works correctly.
- Files: `src/store/useProgramStore.ts` (line 439, `partialize`), `src/components/ActiveWorkout.tsx` (line 31)
- Trigger: Open a guided workout, press F5 to reload, watch the overlay
- Workaround: None needed if the exclude is working; the overlay should not reappear
- Status: Not confirmed as a bug, but worth verifying the `partialize` correctly excludes the field

## Security Considerations

**localStorage is accessible to all scripts on the same origin:**
- Risk: If a third-party script (ad, analytics, compromised dependency) runs on the same domain, it can read/write the program data
- Files: `src/store/useProgramStore.ts` (localStorage key: `"workout-planner-v1"`)
- Current mitigation: App is local-only, no sensitive user data beyond personal workout preferences
- Recommendations: Mark localStorage key with a prefix if multi-tenant features are added later; consider adding a checksum to detect tampering; document data residency for users

**No validation of exercise IDs on load:**
- Risk: If an exercise is deleted from `EXERCISES` but an old program persists a reference to it, `getExerciseById()` returns undefined
- Files: `src/lib/exercises.ts`, `src/store/useProgramStore.ts` (swapExercise, line 306)
- Current mitigation: Swap action checks `if (!lib) return state;` and silently no-ops; UI would show "unknown exercise" or a broken state
- Recommendations: Add a migration on hydration to remove dangling exercise IDs or replace them with a fallback; log a warning

## Performance Bottlenecks

**All 7 days render unconditionally in the weekly grid:**
- Problem: Even rest days render fully. With complex React trees, this could lag on older phones
- Files: `src/components/WeeklyView.tsx` (line 57)
- Cause: No virtualization or lazy rendering; the grid is only 7 items, so it's not a bottleneck *now*
- Improvement path: Not urgent, but if day cards become more complex (e.g., workout histograms), consider lazy-rendering below the fold

**Deep nesting in DayCard — multiple render triggers:**
- Problem: `DayCard` has local state (`editing`, `runModal`) that causes re-renders of children like `StartWorkoutButton` and `LiftSectionView` on every toggle
- Files: `src/components/DayCard.tsx` (lines 34-36)
- Cause: Each state change re-renders the whole card, including re-memoizing `swapChoices` in `ExerciseEditRow` (line 293)
- Improvement path: Low priority (a week has only 7 cards), but could wrap child components in `React.memo()` to prevent unnecessary re-renders when `editing` changes but the exerciseid/equipment don't

## Fragile Areas

**ActiveWorkout state machine has multiple moving parts:**
- Files: `src/components/ActiveWorkout.tsx`
- Why fragile: 
  - `currentIndex` tracks which exercise is on screen; `setsDone` on the exercise tracks progress
  - Auto-advance logic (line 99) assumes if the last set is logged, the next exercise is ready, but doesn't guard against the exercise list shrinking mid-workout
  - Render-time index positioning (lines 53-63) uses a separate `initializedFor` flag to detect re-opens; if the state flow changes, this could desync
  - If an exercise is removed by another tab/instance mid-workout, `currentIndex` could be out of bounds (mitigated by line 84's `Math.min`, but logic is fragile)
- Safe modification: Always increment/decrement `currentIndex` defensively (use `Math.max/min`); add a guard in `handleDoneSet` to ensure the next exercise index is valid; test workout state changes (e.g., editing mid-workout)
- Test coverage: No E2E or component tests for ActiveWorkout; only high-level store tests cover the set logging logic, not the UI state machine

**Generator's fallback selection (Rule 6) can cascade:**
- Files: `src/lib/generator.ts` (lines 183-194, pickForSlot fallback)
- Why fragile:
  - If a category has no exercises for the chosen equipment AND the fallback regional search is empty, the fallback falls back to ANY available exercise (line 193)
  - On a bodyweight-only week with 6 exercises, if categories exhaust fast (e.g., arms has only 2 bodyweight moves), the last few slots could all pick the same fallback (e.g., a squat or plank), violating the "no duplicates per day" rule
  - Tests check that no duplicates exist (line 79 of generator.test.ts), so this would fail, but the rule is implicit and undocumented in the code
- Safe modification: Add a comment explaining the de-duplication (line 200) and why it's critical; consider adding an explicit invariant assertion after exercise selection
- Test coverage: Comprehensive (all 120 combos tested), but test doesn't explain the duplicate risk

**Exercise library has implicit constraints that aren't enforced:**
- Files: `src/lib/exercises.ts` (lines 6-8, AGENTS.md)
- Why fragile:
  - Every category MUST have at least one bodyweight option (documented but not validated)
  - Kettlebell tier is a parallel track: adding a kettlebell tag to a shared exercise doesn't change full-gym/dumbbell pools (line 467 comment)
  - If someone adds an exercise to a category without a bodyweight option, bodyweight-only programs could fail
- Safe modification: Add a build-time check (or test assertion) that every category has at least one bodyweight exercise; document the kettlebell tier's isolation in a code comment
- Test coverage: Generator tests would catch the breakage, but the library itself has no validation

## Test Coverage Gaps

**No UI component tests:**
- What's not tested: DayCard, WeeklyView, RunForm, GenerateForm, ActiveWorkout, TargetsWidget rendering and interactions
- Files: All `src/components/*.tsx`
- Risk: UI state bugs (e.g., modal close timing, form submission edge cases) ship undetected; the edit session flow is complex but only tested indirectly via store mutations
- Priority: High — the most user-facing code path (editing exercises) has no integration tests

**ActiveWorkout state machine untested:**
- What's not tested: Auto-advance on final set, resuming mid-workout, navigating between exercises, completion screen
- Files: `src/components/ActiveWorkout.tsx`
- Risk: Bugs in the render-time index positioning (lines 53-63) or the auto-advance logic (line 99) only surface in real use
- Priority: High — this is the "do the workout" feature, the core UX

**Modal and Select components untested:**
- What's not tested: Modal open/close, Escape key close, Select option selection and grouping
- Files: `src/components/Modal.tsx`, `src/components/Select.tsx`
- Risk: Low probability (these are simple), but a11y bugs or interaction bugs could slip through
- Priority: Medium

**Edge cases in store actions:**
- What's not tested:
  - Calling `completeSet` on an exercise with 0 sets (shouldn't exist, but no guard)
  - Updating a run on a day with no runs
  - Swapping an exercise to an invalid ID (guard exists, but behavior is silent)
  - Moving a session from/to a non-existent weekday (type system should prevent this)
- Files: `src/store/useProgramStore.ts`
- Risk: Low (input types mostly prevent invalid states), but edge cases could occur if data is corrupted or loaded from an older version
- Priority: Low

## Scaling Limits

**localStorage quota (~5-10 MB on most browsers):**
- Current capacity: A single week serializes to ~2-5 KB
- Limit: A week-by-week history (100 weeks) could reach ~500 KB, still well under quota; multi-week programs could hit the limit if persisted
- Scaling path: If history is added later (PLAN.md notes this is parked), archive old weeks to IndexedDB or move to a backend; implement quota monitoring and cleanup

## Dependencies at Risk

**Next.js 16 & React 19 are bleeding-edge:**
- Risk: No LTS; new versions may introduce breaking changes faster than typical
- Current state: App builds and runs with these versions; AGENTS.md notes that breaking changes are possible and advises reading Next.js docs before writing code
- Impact: Future npm updates could require code rewrites
- Migration plan: Keep Next.js up-to-date within the 16.x line; when 17.x lands, review breaking changes and test thoroughly before upgrading; consider locking to a minor version (`"next": "~16.2.0"`) if stability is preferred

**Zustand 5 is still relatively new:**
- Risk: API surface is small (unlikely to break), but plugin ecosystem is less mature than Redux
- Current state: Only using `create` + `persist`, both stable APIs
- Impact: Low risk; the store abstraction in `useProgramStore.ts` is a clean seam, so swapping libraries is straightforward if needed
- Migration plan: No action needed; if persist breaks, the fallback is manual localStorage wrapper

## Missing Features

**No undo/redo for exercise edits:**
- Problem: If a user accidentally removes an exercise or changes sets/reps, there's no way to undo short of regenerating the whole week
- Blocks: Users can't safely experiment with edits
- Current workaround: Regenerate and start over; exercise IDs make swaps idempotent (same swap twice = original state)

**No validation that a lift session has at least one exercise:**
- Problem: A session with 0 exercises can be "marked done" in the UI, which is nonsensical
- Blocks: Clean tracking of actual workouts completed
- Current workaround: The session renders "No exercises…" and the "Done set" button is unavailable in ActiveWorkout, so a user can't log sets, but the `toggleLiftDone` action has no guard

## Deployment & Ops Notes

**PWA placeholder icons should be replaced:**
- Files: `public/icon-*.png`, `src/app/icon.png`, `src/app/apple-icon.png`
- Notes: PLAN.md and README acknowledge this; paths and manifest don't change, just swap the PNGs

**GitHub deployment via Vercel is configured (inferred from AGENTS.md "push to master → Vercel auto-deploys"):**
- No CI/CD config files visible in the repo (expected for Vercel; it auto-detects Next.js)
- No pre-commit hooks or branch protection set up (user manages via GitHub settings)

---

*Concerns audit: 2026-07-16*
