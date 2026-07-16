# Coding Conventions

**Analysis Date:** 2026-07-16

## Naming Patterns

**Files:**
- Components: PascalCase (e.g. `DayCard.tsx`, `GenerateForm.tsx`)
- Utilities/libraries: camelCase (e.g. `generator.ts`, `exercises.ts`)
- Types: camelCase (e.g. `types.ts`)
- Tests: `[filename].test.ts` suffix (e.g. `generator.test.ts`)

**Functions and Components:**
- React components: PascalCase (e.g. `GenerateForm`, `DayCard`, `StartWorkoutButton`)
- Helper functions: camelCase (e.g. `updateDay()`, `computeSetsReps()`, `pickForSlot()`)
- Event handlers: `handle*` prefix in camelCase (e.g. `handleSubmit()`, `handleStart()`)
- Custom hooks: `use*` prefix (e.g. `useProgramStore()`)

**Variables:**
- State and data: camelCase (e.g. `program`, `liftSession`, `exerciseId`)
- Boolean flags: descriptive names prefixed with `is*`, `has*`, `can*` (e.g. `isValid`, `hasHydrated`, `canStart`)
- Constants: UPPER_SNAKE_CASE for library constants (e.g. `PLACEMENT`, `EXERCISES`, `EXERCISE_COUNT`)

**Types:**
- Type aliases: PascalCase (e.g. `Weekday`, `Experience`, `Equipment`, `LoadType`)
- Interfaces: PascalCase (e.g. `ProgramSettings`, `ExerciseInstance`, `DayCardProps`)
- Interface props: `ComponentNameProps` convention (e.g. `GenerateFormProps`, `DayCardProps`)

## Code Style

**Formatting:**
- No `.prettierrc` configured — code follows ESLint/Next.js defaults
- Inferred style: 2-space indentation, semicolons (visible in type definitions and imports)
- Lines are allowed to exceed 80 characters for readability; Tailwind utility chains show this pattern
- Comments use dashes for visual section separators: `// -----------…`

**Linting:**
- ESLint config: `eslint.config.mjs` (Next.js v16+ flat config format)
- Rules: `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`
- Ignores: `.next/`, `out/`, `build/`, `next-env.d.ts`
- TypeScript strict mode enabled (`"strict": true` in `tsconfig.json`)

## Import Organization

**Order:**
1. External packages (React, third-party libraries)
2. Internal utilities (generators, type helpers)
3. Store/state hooks
4. Type imports via `import type`
5. Relative imports (components, submodules)

**Example from `DayCard.tsx`:**
```typescript
import { useMemo, useState } from "react";

import { useProgramStore } from "@/store/useProgramStore";
import type { Day, Equipment, Run, Weekday } from "@/lib/types";
import { WEEKDAYS, WEEKDAY_LABELS, RUN_TYPE_LABELS } from "@/lib/types";
import { FOCUS_LABELS } from "@/lib/options";
import { availableExercises, exercisesInCategory } from "@/lib/exercises";
import { Modal } from "./Modal";
```

**Path Aliases:**
- `@/*` maps to `./src/*` (configured in `tsconfig.json`, mirrored in `vitest.config.ts`)
- Preferred over relative paths for clarity and refactoring safety

## Error Handling

**Patterns:**
- Assertions in tests validate preconditions (e.g. `if (!p) throw new Error("expected a program")`)
- Browser API fallbacks for older environments (e.g. `uid()` in `useProgramStore.ts` checks for `crypto.randomUUID()` before falling back to `Date.now()`)
- Type-safe filtering: use optional chaining (`?.`) and assertions (`!`) only after validation
- No global error handlers; errors are caught at the component/action level

**Examples:**
- `useProgramStore.ts` line 77–81: `uid()` function shows graceful degradation
- `generator.test.ts` line 48: tests throw if preconditions fail rather than silently skip

## Logging

**Framework:** No centralized logging — only `console` if needed

**Patterns:**
- Comments explain intent (e.g. `// Close when clicking anywhere outside the component`)
- No debug logging in production code
- Tests use assertion messages for clarity (e.g. `expect(combos.length).toBe(5 * 3 * 4 * 2)`)

## Comments

**When to Comment:**
- Explain architectural decisions and WHY code exists (not WHAT it does)
- Mark sections with dashed separators for large files (e.g. `// --- Rule 1: lift-day placement ---`)
- Explain non-obvious business logic (e.g. ballistic kettlebell schemes vs. standard strength)
- Explain trade-offs (e.g. "Rule 6 fallback: nothing in-category available → substitute nearest")

**JSDoc/TSDoc:**
- Used on exported types and functions that need clarification
- Example from `types.ts`:
  ```typescript
  /**
   * A movement "category". A generated day is built by asking for one exercise
   * from each of several categories (e.g. a lower day wants a squat + a hinge…).
   */
  export type ExerciseCategory = ...
  ```
- Comments on parameters rarely needed (TypeScript types are self-documenting)

**Style:**
- First line of multi-line comments explains purpose
- Subsequent lines add context or edge cases
- No redundant comments (don't repeat what the code clearly says)

## Function Design

**Size:** Functions stay small and focused — large files are split into co-located helpers

**Examples:**
- `DayCard.tsx` extracts `LiftSectionView()`, `StartWorkoutButton()`, `SetPips()`, etc. as file-local helpers
- `generator.ts` breaks logic into `computeSetsReps()`, `toInstance()`, `pickForSlot()`, etc.
- Test files extract helpers like `allCombinations()` and `exerciseIds()` for reuse

**Parameters:**
- Typed interfaces for component props (destructured in function signature)
- Callback props named `on*` (e.g. `onDone`, `onEdit`, `onChange`)
- Large settings objects destructured at entry point to avoid deep property access

**Return Values:**
- Functions return data, not `void` (mutations update parent state via callbacks/actions)
- Store actions mutate state immutably and return nothing (side-effect via Zustand)
- Pure generator function (`generateProgram()`) returns a complete `Program` object

## Module Design

**Exports:**
- Components exported as named exports: `export function ComponentName()`
- Types and interfaces exported for reuse: `export type`, `export interface`
- Constants exported for library access: `export const EXERCISES = [...]`
- Helper functions file-scoped (not exported) unless explicitly reused elsewhere

**Barrel Files:**
- Not used; imports are specific (e.g. `import { generateProgram } from "@/lib/generator"` not from a barrel)
- Each module's purpose is clear from its filename

**Store Actions:**
- All program mutations are store actions (no direct state mutations in components)
- Pattern: `useProgramStore((s) => s.actionName)` in components
- Store is the single source of truth for all program data

## Client Components

**Pattern:**
- All interactive components are client components (`"use client"` at the top)
- Enforced by Next.js App Router: event handlers, hooks, interactivity require client
- Layout/page wrappers can be server components, but anything interactive is client

**Example from `GenerateForm.tsx`:**
```typescript
"use client";

import { useState } from "react";
// ...
export function GenerateForm({ isRegenerate, onDone }: GenerateFormProps) {
  // component is now interactive
}
```

## Color Mapping

**Strength/Lifts:**
- Primary: pink (`#ec4899`, Tailwind `pink-600`)
- Used in buttons, badges, highlights for lift-related UI

**Running:**
- Primary: emerald (Tailwind `emerald-*`)
- Used in run cards, add-run buttons, run progress indicators

This mapping is **consistent across all components** — any lift UI is pink, any run UI is emerald.

## Data Structure Patterns

**Immutable Updates:**
- Store helper `updateDay()` spreads objects: `{ ...program, days: [...] }`
- Array maps preserve order: `map((d) => d.weekday === target ? updated : d)`
- Zustand state is replaced, not mutated — this triggers re-renders correctly

**Type Safety:**
- Use `type Foo = "a" | "b"` over enums (simpler, serializable)
- Optional fields use `?:` (e.g. `note?: string`, `loadType?: LoadType`)
- Assertions only after validation (e.g. `liftSession!` after `if (hasLift)`)

---

*Convention analysis: 2026-07-16*
