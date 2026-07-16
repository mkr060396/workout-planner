# Weekly Workout Planner

## What This Is

A personal, local-only web app (installable PWA) for planning one training week
that mixes **strength** (a rule-based generator) and **running** (added
manually). It now also includes a **guided active-workout** mode for doing a
session set-by-set. Single user, no backend, no auth — all state lives in the
browser (localStorage).

## Core Value

**Fast week generation** — from a few inputs, produce a sensible, varied
strength + running week in seconds. If everything else fell away, generating a
good week quickly is the thing that must stay excellent.

## Requirements

### Validated

<!-- Shipped and relied upon. Inferred from the existing codebase (see .planning/codebase/). -->

- ✓ Rule-based strength generator — days/experience/equipment/split → valid week — existing
- ✓ Exercise library with equipment tiers + bodyweight fallback per category — existing
- ✓ Kettlebell mode + special load-type rep schemes (swing/snatch/getup/carry) — existing
- ✓ Manual runs (add/edit/delete, any day) — existing
- ✓ Weekly editing — swap / adjust sets-reps / add / remove / move session — existing
- ✓ Targets + progress (lifts count; km derived from added runs) — existing
- ✓ Check-off + guided active-workout run-through (per-set progress, resume, auto-complete) — v1 + feature/active-workout
- ✓ localStorage persistence with SSR hydration gate — existing
- ✓ Installable PWA (manifest, icons, theme colour) — existing

### Active

<!-- Current milestone. Hypotheses until shipped. -->

- [ ] **Real logging** (Milestone 1) — record the actual weight/reps performed per
      set during the guided workout (real data, not just check-off), plus basic
      history of past sessions/weeks.

### Out of Scope

<!-- Explicit boundaries + reasoning. -->

- **Multi-week / progressive blocks** — future direction; deferred so Milestone 1
  stays focused. Best built on top of real logging. Data shapes leave room
  (e.g. a future `weekInBlock` field).
- **Accounts + cloud sync** — future direction; deliberately deferred because it
  pivots the app away from its current **local-only, no-backend** identity
  (backend + auth is a much larger lift). Revisit as its own milestone. The
  store is the seam that would be swapped (`src/store/useProgramStore.ts`).
- **Rest timer between sets** — parked follow-up to the guided workout; small,
  can slot into a later phase.
- **Per-day split control, auto-generated runs, month/calendar view** — parked
  nice-to-haves from the original brief; not part of current direction.

## Context

- **Existing, working app.** v1 is complete; a guided active-workout mode was
  just added and merged to `master`. Full reference in `.planning/codebase/`.
- **Learning project.** Built partly to learn web-app/full-stack architecture →
  favour clarity over cleverness, comment generously, explain the "why" when
  introducing something new.
- **Two load-bearing pieces:** the pure generator (`src/lib/generator.ts`, no
  React/Next imports — reusable, unit-tested) and the store/storage seam
  (`src/store/useProgramStore.ts` — the ONLY place the UI reads/writes state,
  and the seam for a future cloud backend).
- **Real logging fits naturally** onto the recently added `setsDone` per-set
  progress model in the guided workout.

## Constraints

- **Tech stack**: Next.js 16 (App Router) + TypeScript + Tailwind v4 + Zustand
  (+persist) + Vitest — established; stay consistent. Everything interactive is
  a client component.
- **Architecture**: Generator stays pure (no React/DOM imports). All Program
  mutations go through store actions — components never mutate state directly.
- **Compatibility**: Existing persisted localStorage programs must keep loading —
  new fields should be optional/back-compatible (as `setsDone` was).
- **Quality gate**: `npm test`, `npm run build`, and `npm run lint` stay green
  before committing. Generator tests assert a valid week for all input combos.
- **Solo / hobby**: one developer, no deadline, no budget — favour learning value
  and incremental, shippable slices.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Core value = fast week generation | Planning speed is the point; other features serve it | — Pending |
| Milestone 1 = real logging (before blocks/sync) | Foundational data layer; extends the new active-workout mode; blocks build on it | — Pending |
| Keep app local-only for now; defer cloud sync | Sync pivots the app's identity + adds backend/auth complexity; not worth it yet | ✓ Good |
| New persisted fields must be optional/back-compatible | Existing localStorage programs must keep loading | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-16 after initialization*
