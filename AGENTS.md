<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Weekly Workout Planner

Project context for AI agents. See `PLAN.md` for current status/roadmap and
`README.md` for the full write-up.

## What this is

A personal, local-only web app for planning one training week that mixes
**strength** (a rule-based generator) and **running** (added manually). No
backend, no auth — all state lives in the browser (localStorage). Installable as
a PWA. Built partly as a learning project → **comment generously, favour clarity
over cleverness, and explain the "why" when introducing something new.**

## Commands

```bash
npm run dev      # dev server (http://localhost:3000)
npm run build    # production build (must stay green)
npm test         # Vitest — generator + store unit tests
npm run lint     # ESLint
```

Deploy: push to `master` → Vercel auto-deploys. Installable via "Add to Home
Screen".

## Stack

Next.js (App Router) + TypeScript · Tailwind CSS v4 · Zustand (+ persist) ·
date-fns · Vitest. Everything interactive is a **client component**.

## Architecture (the two load-bearing pieces)

1. **Pure generator — `src/lib/generator.ts`**
   `generateProgram(settings, seed) → Program`. No React/Next imports — keep it
   framework-agnostic and testable (could be reused in a future RN app). Same
   seed ⇒ same week; the store passes a fresh seed on regenerate for variety.
2. **Store / storage seam — `src/store/useProgramStore.ts`**
   Zustand holds the single active `Program`; `persist` saves to localStorage.
   This is the ONLY place the UI reads/writes state, and the seam to swap for a
   cloud backend later. A `hasHydrated` flag + the gate in `src/app/page.tsx`
   avoid an SSR hydration mismatch (localStorage doesn't exist on the server).

## Key files

```
src/lib/types.ts        # domain types (Program, Day, LiftSession, Exercise, Run…)
src/lib/exercises.ts    # seeded library + equipment/category selectors
src/lib/generator.ts    # the pure generator + computeSetsReps()
src/lib/options.ts      # form option lists + labels
src/store/useProgramStore.ts   # state + persistence (all mutations live here)
src/components/         # DayCard, WeeklyView, GenerateForm, TargetsWidget,
                        #   RunForm, Modal, Select, EmptyState
src/app/manifest.ts     # PWA manifest;  public/icon-*.png = app icons
```

## Conventions & "don't break" notes

- **Colours:** pink (`#ec4899`, Tailwind `pink`) = strength/lifts; emerald =
  running. Keep that mapping consistent across the UI.
- **Generator stays pure** — no React/DOM imports in `generator.ts`.
- **Exercise library:** every `category` must keep at least one **bodyweight**
  option so bodyweight-only programs stay valid. Equipment tiers live in
  `EQUIPMENT_TIERS`; adding a `kettlebell` tag to a shared move does NOT change
  the full-gym/dumbbell pools (they check their own tags).
- **Sets/reps** come from `computeSetsReps()`, keyed off experience + an
  exercise's optional `loadType` (swing/snatch/getup/carry get special schemes).
  Extend the scheme table there rather than hardcoding reps.
- **All Program mutations go through store actions** — components never mutate
  state directly.
- **PWA icons** are replaceable PNGs; manifest paths are fixed. Status-bar
  colour is set in `layout.tsx` `viewport.themeColor` (matches the background).
- Keep `npm test` + `npm run build` green before committing. Tests assert the
  generator produces a valid week for **all** input combinations.

## Git

Suggest commits; the user runs git themselves unless asked. Branch off `master`
for non-trivial work. `.claude/settings.local.json` is gitignored/untracked.

## Out of scope (v1)

Accounts, cloud sync, multi-week progression, per-day split control, real
logging, program history, auto-generated runs, month view. Data shapes leave
room for these (e.g. a future `weekInBlock` field).
