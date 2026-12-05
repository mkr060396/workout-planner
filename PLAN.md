# Plan / TODO — Workout Planner

Running notes so we can pick up between sessions. **One feature at a time:**
own branch → merge → only then start the next. Ideas that aren't the current
feature go in "Parking lot" at the bottom and stay there.

**Core value:** fast generation. From a few inputs, a sensible, varied workout
in seconds. If everything else fell away, that must stay excellent.

Sizes: **S** = 1–2 evenings · **M** = 1–2 weeks of evenings · **L** = several weeks.

---

## Roadmap v2 (decided 2026-12-05)

| # | Feature | Size | Status |
|---|---------|------|--------|
| 1 | AI harness | S (time-boxed) | ✅ Done 2026-12-05 |
| 2 | Single-day workout generation | S | ✅ Done 2026-12-05 |
| 3 | Exercise library + custom exercises (local first) | M | ⬜ Next up |
| 4 | Design refresh | M (time-boxed) | ⬜ |
| 5 | Backend + API + auth | L | ⬜ |
| 6 | Chatbot that generates workouts (maybe) | M | ⬜ |

Why this order: quick wins first (1–2), then the core generator change (3),
design once every screen exists (4), then the backend that features 3 and 6
actually need (5), and the chatbot last because it needs auth + a server-side
API key (6). Building the library on localStorage first means storage is
written twice — accepted, because `useProgramStore.ts` is the seam and the
second time is small.

### 1. AI harness — S, hard time-box: max 1 day
Done when I can start feature 2 with it. Stop there.

- [x] Port my own workflow as skills in `.claude/skills/<name>/SKILL.md`:
      `/spec` → `/implement [learn]` → `/verify` → `/finish` (+ `/research`, `/retro`)
- [x] Trim `AGENTS.md` to commands, conventions and gotchas (keep `CLAUDE.md` → `@AGENTS.md`)
- [x] `Stop` hook in `.claude/settings.json` that runs `npx tsc --noEmit` + `npm test`
      (smoke-tested: skips when `src/` is clean, blocks on a failing test, loop guard works)
- [x] Optional: read-only `reviewer` (+ `researcher`) subagent in `.claude/agents/`
- [x] Remove GSD (`.planning/` deleted 2026-12-05; useful bits moved into this file)
- Moved to Parking lot: clean out one-off permissions in `.claude/settings.local.json`

### 2. Single-day workout generation — S
- [x] Export `generateSession(focus, settings, seed)` from `generator.ts`
      (wraps the existing private `buildSession`; generator stays pure)
- [x] Tests: valid session for every input combination (36 combos + seed tests)
- [x] "Quick workout" form (focus, equipment, experience) — standalone quick
      workout, does NOT replace a day in the current week. Opens from the week
      view and the empty state.
- [x] Send the result straight into the existing `ActiveWorkout` mode
      (+ resume after reload, "End workout" for quick workouts)
- Spec + verify: `docs/features/02-single-day/`

### 3. Exercise library + custom exercises — M
- [ ] Generator takes the library as a parameter:
      `generateProgram(settings, seed, library)` instead of importing `EXERCISES`
- [ ] Update tests to pass a fixed library
- [ ] Library page: browse + filter by category / equipment / muscle
- [ ] "Add exercise" form (name, category, equipment tags, bodyRegion,
      loadType, muscleGroups) → custom exercises in the store (localStorage)
- [ ] Custom exercises show up in generation + swap/add
- [ ] Deleting a custom exercise doesn't break existing programs (today
      `getExerciseById()` returns undefined for a missing id and swap silently no-ops)
- [ ] Add a test that every category has at least one bodyweight exercise
      (the rule is documented but not enforced — custom exercises make it matter)
- [ ] Keep the rule: every category has a bodyweight option
- [ ] Optional: seed more exercises from free-exercise-db (Unlicense) —
      curate + map to our categories, don't import all 800

### 4. Design refresh — M, time-boxed
"Done" = tokens + the 3 main screens (week, quick workout, library). Ship that.

- [ ] One evening: pick a direction (moodboard / mockups)
- [ ] Tokens in `globals.css` `@theme`: colours, type scale, radius, spacing
- [ ] Restyle screen by screen

### 5. Backend + API + auth — L
Supersedes the old "keep the app local-only" decision (made July 2026 because a
backend + auth felt too big then; features 3 and 6 now justify it).

- [ ] Neon Postgres + Drizzle: schema + migrations (programs, custom exercises, users)
- [ ] Route Handlers with Zod validation
- [ ] Better Auth (users stored in our own DB)
- [ ] Swap the storage engine in `useProgramStore.ts`
- [ ] Migrate existing localStorage data on first login
- [ ] Surface save failures (today persist fails silently if localStorage is
      unavailable or full)
- [ ] Generator runs on the server unchanged

### 6. Chatbot (maybe) — M
The model never writes workouts as free text: it fills in parameters, the
tested generator builds the workout.

- [ ] AI SDK 7 + Claude (Haiku) in a Route Handler
- [ ] `generateWorkout` tool with a Zod input schema → calls our generator
- [ ] Login required, rate limit per user, token cap, spend limit in the
      Anthropic Console, API key server-side only
- [ ] Later: more tools (swap exercise, add custom exercise)

---

## Parking lot (not now)

- Real logging (actual weight/reps per set) + workout history — the old
  "Milestone 1", parked 2026-12-05. Revisit after #6.
- Rest timer between sets in the active-workout view
- Multi-week / progressive blocks (`weekInBlock`)
- Per-day split control
- Auto-generated runs toward a mileage goal
- Month calendar view
- Offline service worker for the PWA
- Chore: clean out one-off permissions in `.claude/settings.local.json`
  (gitignored, not blocking; good fit for a `/retro`)

### Known tech debt (from the July codebase review)
- Removing every exercise from a session leaves an empty lift day that can't be
  completed — block removing the last one, or turn it into a rest day
- `moveSession()` swaps with the target day's session rather than moving — rename
  it or warn in the UI
- Reps input has no length limit (`maxLength`) and can break the card layout
- Exercise edits are identified by array index, not id
- No component tests at all; `ActiveWorkout`'s step-through logic is the riskiest
  untested part

---

## Done (history)

### v1 ✅
Scaffold (Next.js App Router + TS + Tailwind v4) · exercise library (~40) ·
pure generator + tests · Zustand store + localStorage + hydration gate ·
weekly view + empty state · check-off · targets + progress · runs ·
editing (swap / adjust / add / remove / move) · regenerate with warning ·
input validation · README.

### Kettlebell mode ✅
4th equipment level, signature KB moves, `loadType` → ballistic/grind/carry
rep schemes via `computeSetsReps()`, tests for all 120 input combos.

### PWA ✅
`manifest.ts`, placeholder icons (swap the PNGs for a real logo — paths don't
change), `viewport.themeColor` + `appleWebApp`. No offline service worker yet.

### Active workout ✅
Full-screen guided run-through, per-set progress (`setsDone`), resume after
reload, auto-complete, store tests.

## Handy pointers

- Generator rules & seed behaviour: `src/lib/generator.ts`
- Storage seam / hydration: `src/store/useProgramStore.ts`, gate in `app/page.tsx`
- Exercises: `src/lib/exercises.ts` (keep a bodyweight option per category)
