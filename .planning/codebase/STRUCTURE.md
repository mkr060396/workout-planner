# Codebase Structure

**Analysis Date:** 2026-07-16

## Directory Layout

```
workout-planner/
├── src/                         # All application code
│   ├── app/                     # Next.js App Router root
│   │   ├── layout.tsx           # RootLayout: fonts, metadata, viewport
│   │   ├── page.tsx             # Home: hydration gate, renders EmptyState or WeeklyView
│   │   ├── manifest.ts          # PWA manifest configuration
│   │   ├── globals.css          # Tailwind directives + CSS variables
│   │   ├── icon.png             # App icon (192×192)
│   │   └── apple-icon.png       # iOS home screen icon
│   │
│   ├── components/              # React client components
│   │   ├── ActiveWorkout.tsx    # Full-screen guided workout view
│   │   ├── DayCard.tsx          # One day card (lifts + runs, edit buttons)
│   │   ├── EmptyState.tsx       # "No program" screen with generate CTA
│   │   ├── GenerateForm.tsx     # Settings form (generate / regenerate)
│   │   ├── Modal.tsx            # Reusable overlay container
│   │   ├── RunForm.tsx          # Add/edit run modal
│   │   ├── Select.tsx           # Dropdown input component
│   │   ├── TargetsWidget.tsx    # Header: lifts target, runs total KM
│   │   └── WeeklyView.tsx       # Main screen: header, targets, 7-day grid
│   │
│   ├── lib/                     # Business logic, pure functions, types
│   │   ├── types.ts             # Domain types: Program, Day, Exercise, Run, Settings
│   │   ├── generator.ts         # Pure strength program generator
│   │   ├── generator.test.ts    # Unit tests for generator (all input combos)
│   │   ├── exercises.ts         # Exercise library + selector functions
│   │   └── options.ts           # UI option lists + label mappings
│   │
│   └── store/                   # Zustand state management
│       ├── useProgramStore.ts   # Zustand store (state + actions + persist)
│       └── useProgramStore.test.ts # Store mutation unit tests
│
├── public/                      # Static assets (manifest links)
│
├── .planning/codebase/          # This planning directory
│   ├── ARCHITECTURE.md          # System design, data flow, patterns
│   └── STRUCTURE.md             # This file
│
├── package.json                 # Dependencies (next, react, zustand, tailwindcss)
├── package-lock.json            # Locked dependency versions
├── tsconfig.json                # TypeScript configuration
├── next.config.ts               # Next.js configuration
├── tailwind.config.js           # Tailwind CSS configuration
├── postcss.config.mjs           # PostCSS configuration (for Tailwind)
├── eslint.config.mjs            # ESLint rules
├── vitest.config.ts             # Vitest (test runner) configuration
│
├── CLAUDE.md                    # Project instructions (refers to AGENTS.md)
├── AGENTS.md                    # Project context & architecture notes
├── README.md                    # User-facing project overview
├── PLAN.md                      # Current roadmap and task tracking
└── prompt.md                    # Initial project prompt (kept for reference)
```

## Directory Purposes

**src/app:**
- Purpose: Next.js App Router root and layout
- Contains: Root layout, home page, manifest, CSS globals, app icons
- Key files: `layout.tsx` (sets metadata, fonts, viewport), `page.tsx` (entry point with hydration gate), `manifest.ts` (PWA metadata)

**src/components:**
- Purpose: React client components that render the UI and dispatch store actions
- Contains: Page screens (EmptyState, WeeklyView), day/exercise cards, forms, utilities (Modal, Select)
- Key files: All are "use client" components; import and call store hooks

**src/lib:**
- Purpose: Framework-agnostic business logic, types, and pure functions
- Contains: Domain types, the pure strength generator, exercise library, UI helpers
- Key files: `types.ts` (all data shapes), `generator.ts` (core algorithm), `exercises.ts` (library + selectors), `options.ts` (UI mappings)

**src/store:**
- Purpose: Central state container (Zustand) and all mutations
- Contains: Store hook, actions, persistence middleware, rehydration logic
- Key files: `useProgramStore.ts` (the only place the UI reads/writes state)

## Key File Locations

**Entry Points:**
- `src/app/page.tsx`: Home component (client-side hydration gate); first screen shown
- `src/app/layout.tsx`: Root layout (metadata, fonts, viewport color)
- `src/app/manifest.ts`: PWA manifest (app name, icons, theme)

**Configuration:**
- `tsconfig.json`: TypeScript strict mode, path aliases (@/lib, @/components, @/store)
- `next.config.ts`: Next.js config (minimal)
- `tailwind.config.js`: Tailwind CSS config (defaults, custom colors via CSS variables)
- `eslint.config.mjs`: ESLint config (next.js + typescript rules)
- `vitest.config.ts`: Vitest config (lib tests, no E2E)

**Core Logic:**
- `src/lib/types.ts`: All domain types (Program, Day, Exercise, Run, etc.)
- `src/lib/generator.ts`: Deterministic week generator (rules, exercise picking, sets/reps)
- `src/lib/exercises.ts`: ~40 exercises (squat, hinge, push, pull, etc. across equipment tiers)
- `src/store/useProgramStore.ts`: Zustand store with all mutations and localStorage persistence

**Testing:**
- `src/lib/generator.test.ts`: Unit tests for generator with various settings/experience combos
- `src/store/useProgramStore.test.ts`: Unit tests for store mutations (exercise swaps, runs, progress)

**Documentation:**
- `README.md`: User-facing overview of the app
- `AGENTS.md`: Project architecture notes for AI agents (don't break notes, conventions)
- `PLAN.md`: Roadmap and current work status
- `prompt.md`: Original project prompt (reference)

## Naming Conventions

**Files:**
- **React components:** PascalCase, one component per file, e.g., `DayCard.tsx`, `WeeklyView.tsx`
- **Utilities/hooks:** camelCase, e.g., `useProgramStore.ts`
- **Tests:** Add `.test.ts` suffix, e.g., `generator.test.ts`, `useProgramStore.test.ts`
- **Config files:** lowercase with file extensions (mjs, ts, js), e.g., `next.config.ts`, `eslint.config.mjs`

**Directories:**
- **src subdirs:** lowercase, singular or plural as appropriate (app, components, lib, store)
- **Component groups:** Organize by feature, not file type (all in `components/`, not components/pages/, components/hooks/)

**Functions:**
- **Store actions:** camelCase imperative, e.g., `generate()`, `toggleLiftDone()`, `addRun()`, `swapExercise()`
- **Pure functions:** camelCase, e.g., `generateProgram()`, `computeSetsReps()`, `exercisesInCategory()`
- **Selectors/helpers:** camelCase, e.g., `availableExercises()`, `getExerciseById()`

**Variables:**
- **Types/interfaces:** PascalCase, e.g., `Program`, `Day`, `ExerciseInstance`, `RunType`
- **Constants:** UPPER_SNAKE_CASE, e.g., `WEEKDAYS`, `PLACEMENT`, `EQUIPMENT_TIERS`, `SPECIAL_SCHEMES`
- **Local variables:** camelCase, e.g., `program`, `exercises`, `usedIds`, `seed`

**Types:**
- **Union types (enums):** lowercase, e.g., `type Weekday = "mon" | "tue" | ...`, `type Experience = "beginner" | ...`
- **Branded types:** PascalCase with Record mappings, e.g., `WEEKDAY_LABELS: Record<Weekday, string>`
- **Discriminated unions:** Use literal types for focus, e.g., `type LiftFocus = "full" | "upper" | "lower"`

## Where to Add New Code

**New Feature (e.g., weekly km target auto-calc):**
- **Logic:** `src/lib/` (pure functions, no React imports)
- **Store integration:** `src/store/useProgramStore.ts` (add action if it mutates state)
- **UI:** `src/components/` (hook into store, render, dispatch actions)
- **Tests:** `src/lib/*.test.ts` (unit tests for logic)
- Example: Add a `computeKmTarget()` function in `lib/`, call it from store or component

**New Component/Modal:**
- **Component file:** `src/components/YourComponent.tsx` (PascalCase, "use client" at top)
- **If it needs a form:** Add `src/components/YourForm.tsx` separately, import into parent
- **If it's a full-screen view:** Add to `src/components/`, mount in `WeeklyView.tsx` (if persistent) or via a state flag (if modal)
- Example: `src/components/ProgressModal.tsx` → import in `WeeklyView.tsx`, show when store state changes

**Utilities/Helpers:**
- **Shared logic across components:** `src/lib/` (pure functions, e.g., `src/lib/calculations.ts`)
- **React-specific hooks:** `src/store/` (e.g., custom selectors wrapping `useProgramStore`)
- **UI utilities (date formatting, labels):** Keep in `src/lib/options.ts` or expand to `src/lib/ui.ts`

**New Test:**
- **Generator or pure logic:** `src/lib/yourmodule.test.ts` (colocated with source)
- **Store mutations:** `src/store/useProgramStore.test.ts` (already exists, extend it)
- **Component rendering:** Not yet set up (can be added with React Testing Library if needed)

## Special Directories

**src/.next:**
- Purpose: Next.js build output (generated, not committed)
- Generated: Yes
- Committed: No

**node_modules:**
- Purpose: Installed npm dependencies
- Generated: Yes (by `npm install`)
- Committed: No (only package-lock.json is)

**.planning/codebase/**
- Purpose: AI-agent-readable codebase analysis documents
- Generated: Yes (by `/gsd-map-codebase`)
- Committed: Yes (these docs guide future development)

**public/:**
- Purpose: Static assets served at the root (icons, manifest)
- Generated: No (manually created PNG icons)
- Committed: Yes

## Imports & Path Aliases

**Configured aliases** (in tsconfig.json):
- `@/lib` → `src/lib`
- `@/components` → `src/components`
- `@/store` → `src/store`

**Import order convention** (observed in code):
1. React/Next imports (React, useState, etc.)
2. Third-party (zustand, date-fns)
3. Local imports (from @/)
4. Type imports (import type { ... })

**Avoid relative imports** — always use @/ aliases for clarity.

## Git & Build Artifacts

**Ignored in .gitignore:**
- `node_modules/`
- `.next/` (build output)
- `.env` (secrets, not committed)
- `.claude/settings.local.json` (user-local settings)

**Always committed:**
- `src/` (source code)
- `public/` (static assets)
- `package.json`, `package-lock.json` (dependencies)
- `tsconfig.json`, eslint/tailwind/vitest configs
- `CLAUDE.md`, `AGENTS.md`, `README.md`, `PLAN.md` (project docs)
- `.planning/codebase/` (AI analysis docs)

---

*Structure analysis: 2026-07-16*
