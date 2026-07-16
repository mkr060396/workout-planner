# Plan / TODO — Weekly Workout Planner

Running notes so we can pick up between sessions.

## Status: v1 complete ✅

All Definition-of-Done items from `prompt.md` are built and verified:

- [x] Scaffold (Next.js App Router + TS + Tailwind v4)
- [x] Exercise library (`src/lib/exercises.ts`, ~40 exercises, all categories × tiers)
- [x] Pure generator (`src/lib/generator.ts`) + tests (all 90 input combos)
- [x] Zustand store + localStorage persistence + hydration gate
- [x] Weekly view (7-day grid) + empty-state CTA
- [x] Check-off (lifts + runs)
- [x] Targets + progress (lifts count, km from done runs; can exceed target)
- [x] Runs (add/edit/delete, any day)
- [x] Editing (swap / adjust sets-reps / add / remove / move session)
- [x] Regenerate with a replace warning
- [x] Input validation (generate disabled until all fields chosen)
- [x] README + tests (`npm test` → 105 passing)

### Verified by
`npm test` (137 pass) · `npx tsc --noEmit` · `npm run build` · `npm run lint` ·
dev server returns 200 and renders the hydration placeholder + empty state.

## Extension: Kettlebell mode ✅ (added after v1)

- [x] "Kettlebell" as a 4th equipment level (KB + bodyweight; other tiers unchanged)
- [x] Signature KB moves seeded (swing, one-arm swing, clean, snatch, high pull,
      row, strict press, clean & press, floor press, get-up, windmill, carry)
- [x] `loadType` on exercises → ballistic/grind/carry rep schemes via
      `computeSetsReps()` (shared by generator + manual add/swap in the store)
- [x] Tests: all 120 input combos valid; KB weeks only use KB/bodyweight; swings
      get 15–20 reps

## Extension: PWA / installable ✅

- [x] `src/app/manifest.ts` — installable web app (standalone, pink theme, dark bg)
- [x] Placeholder icons: `public/icon-192.png`, `icon-512.png`,
      `icon-512-maskable.png`, plus `src/app/icon.png` (favicon) &
      `src/app/apple-icon.png` (iOS). **Swap these files with the real logo —
      paths/manifest don't change.**
- [x] `viewport.themeColor` + `appleWebApp` metadata in `layout.tsx`
- Install: deploy (HTTPS) → iPhone Safari "Add to Home Screen" / Android Chrome
  "Install". Offline-launch service worker NOT added yet (optional later).

## Extension: Active workout (guided run-through) ✅

Branch `feature/active-workout`. Do-the-workout mode, full-screen.

- [x] `setsDone?: number` on `ExerciseInstance` (per-set progress; optional so
      old persisted programs still load; persisted → workouts resume on reload)
- [x] Store actions: `completeSet` / `undoSet` / `resetSessionProgress`
      (auto-mark `liftSession.done` when every set is logged) + non-persisted UI
      state `activeWorkout` / `startWorkout` / `endWorkout`
- [x] `src/components/ActiveWorkout.tsx` — full-screen overlay: step through
      exercises one at a time, tap "Done set", auto-advance, completion screen
- [x] "Start / Resume / Review workout" button on lift days in `DayCard`
- [x] Store tests for the new actions (all green)
- No rest timer yet (deliberately parked — see below).

## Nice-to-haves parked for later (from the brief)

Design already leaves room for these:

- [ ] Multi-week / progressive blocks — add a `weekInBlock` field; generator
      scales weight/mileage over weeks.
- [ ] Per-day split control (choose focus per day).
- [ ] Real logging (actual weights/reps/distance, not just check-off).
- [ ] History of past programs.
- [ ] Auto-generated runs toward a mileage goal.
- [ ] Rest timer between sets in the active-workout view (countdown after
      "Done set"). Deferred from the guided run-through v1.
- [ ] Accounts + cloud sync (swap the storage engine in `useProgramStore.ts`).
- [ ] PWA install / month calendar view.

## Handy pointers

- Generator rules & seed behaviour: `src/lib/generator.ts` (commented per rule).
- Storage seam / hydration: `src/store/useProgramStore.ts`, gate in `app/page.tsx`.
- Add/adjust exercises: edit `src/lib/exercises.ts` (keep a bodyweight option per
  category so bodyweight-only programs stay valid).
