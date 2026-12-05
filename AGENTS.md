<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Weekly Workout Planner

Local-only PWA for planning a training week: generated strength + manual runs.
State lives in localStorage. `PLAN.md` = roadmap and current status (source of
truth). Learning project → **comment generously, favour clarity over
cleverness, explain the "why" when introducing something new.**

## Commands

```bash
npm run dev      # dev server (http://localhost:3000)
npm run build    # production build (must stay green)
npm test         # Vitest — generator + store unit tests
npm run lint     # ESLint
```

Deploy: push to `master` → Vercel auto-deploys.

## Workflow

One feature at a time, each on its own branch. Skills in `.claude/skills/`:

1. `/spec <feature>` — spec + recommended mode, one approval
2. `/implement [learn]` — build it (`learn` = the user writes the key parts)
3. `/verify` — checks, done-criteria with evidence, `reviewer` agent
4. `/finish` — update PLAN.md, draft commit + PR (the user approves git)

Anytime: `/research <topic>` before a new library/pattern. Every few features:
`/retro`. A Stop hook runs `tsc` + tests when `src/` has changed.
New ideas go in PLAN.md's Parking lot, not into the current feature.

## Architecture gotchas

- **Generator is pure** — `src/lib/generator.ts` has no React/Next/DOM imports
  (testable, reusable server-side later). Same seed ⇒ same week; the store
  passes a fresh seed on regenerate.
- **Store is the only state seam** — `src/store/useProgramStore.ts`. All
  Program mutations go through store actions; components never mutate state.
  This is the seam a backend will replace.
- **Hydration gate** — `hasHydrated` + the gate in `src/app/page.tsx` prevent
  an SSR mismatch (localStorage doesn't exist on the server). Don't remove it.
- Everything interactive is a **client component**.

## Don't break

- **Colours:** pink = strength/lifts, emerald = running. Everywhere.
- **Every exercise `category` keeps at least one bodyweight option**, so
  bodyweight-only programs stay valid. Equipment pools check their own tags in
  `EQUIPMENT_TIERS` — adding a `kettlebell` tag to a shared move doesn't change
  the full-gym/dumbbell pools.
- **Sets/reps come from `computeSetsReps()`** (experience + optional
  `loadType`). Extend its scheme table; never hardcode reps.
- **Persisted shapes:** old localStorage data must still load after a type change.
- **PWA:** icon paths in `manifest.ts` are fixed (swap the PNGs only).
  Status-bar colour = `viewport.themeColor` in `layout.tsx`.
- `npm test` + `npm run build` green before every commit. Tests assert a valid
  week for **all** input combinations.

## Git

The user runs git themselves: suggest commits and draft messages. Branch off `master`.
`.claude/settings.local.json` is gitignored.
