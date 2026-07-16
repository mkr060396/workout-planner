# Testing Patterns

**Analysis Date:** 2026-07-16

## Test Framework

**Runner:**
- Vitest 4.1.10 (configured in `vitest.config.ts`)
- Config: `vitest.config.ts` — mirrors `@/*` path alias from tsconfig for test imports
- Speed: fast in-process test runner (no separate test environment)

**Assertion Library:**
- Vitest built-in `expect()` API (compatible with Jest)
- No additional assertion library

**Run Commands:**
```bash
npm run test        # Run all tests once (Vitest "run" mode)
npm run test -- --watch     # Watch mode (not in package.json but available)
npm run test -- --coverage  # Coverage report (via Vitest coverage flag)
```

Test command from `package.json`:
```json
"test": "vitest run"
```

## Test File Organization

**Location:**
- Co-located with implementation: `src/lib/generator.test.ts` next to `src/lib/generator.ts`
- Convention: `[filename].test.ts` for test files
- Only two test files currently: `generator.test.ts` and `useProgramStore.test.ts`

**Naming:**
- Matches source filename with `.test.ts` suffix
- Descriptive test names use parameters: e.g. `produces a valid week for ${label}` where label is constructed from settings

**Structure:**
```
src/
├── lib/
│   ├── generator.ts
│   └── generator.test.ts      # Tests for generator
├── store/
│   ├── useProgramStore.ts
│   └── useProgramStore.test.ts # Tests for store
└── components/
    └── [no test files — components tested implicitly through store/generator tests]
```

## Test Structure

**Suite Organization — generator.test.ts:**
```typescript
import { describe, expect, it } from "vitest";

// Setup: define all valid input values
const DAYS: DaysPerWeek[] = [2, 3, 4, 5, 6];
// ...

describe("generateProgram — robustness across all inputs", () => {
  const combos = allCombinations();
  
  it("covers 120 input combinations", () => {
    expect(combos.length).toBe(5 * 3 * 4 * 2);
  });
  
  for (const settings of combos) {
    const label = `${settings.daysPerWeek}d / ${settings.experience} / ...`;
    it(`produces a valid week for ${label}`, () => {
      // test body
    });
  }
});

describe("generateProgram — split assignment (Rule 2)", () => {
  // nested test suites for different concerns
});
```

**Patterns:**

1. **Brute-Force Input Coverage:**
   - `allCombinations()` generates Cartesian product of all valid inputs (120 combos)
   - One test per combo ensures generator never crashes and always produces valid output
   - File: `src/lib/generator.test.ts` lines 21–40

   ```typescript
   function allCombinations(): ProgramSettings[] {
     const combos: ProgramSettings[] = [];
     for (const daysPerWeek of DAYS)
       for (const experience of EXPERIENCES)
         for (const equipment of EQUIPMENTS)
           for (const splitStyle of SPLITS)
             combos.push({ daysPerWeek, experience, equipment, splitStyle });
     return combos;
   }
   ```

2. **Describe Blocks Organize by Concern:**
   - "robustness across all inputs" — smoke tests
   - "split assignment (Rule 2)" — specific rule validation
   - "lift-day placement (Rule 1)" — another rule
   - Each group tests a specific guarantee

3. **Setup with Helpers:**
   - `beforeAll()` once per suite: set up mocks/globals (e.g. localStorage in store tests)
   - `beforeEach()` per test: reset state (e.g. fresh program before each store test)
   - File: `useProgramStore.test.ts` lines 28–32 and 56–60

   ```typescript
   beforeAll(() => {
     globalThis.localStorage = new MemStorage(); // persist middleware needs this
   });
   
   beforeEach(() => {
     useProgramStore.getState().generate(SETTINGS); // fresh program
   });
   ```

## Mocking

**Framework:** Manual mocks for localStorage

**Pattern:**
```typescript
// Minimal in-memory localStorage so `persist` works under Node
class MemStorage {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}

beforeAll(() => {
  globalThis.localStorage = new MemStorage();
});
```

File: `useProgramStore.test.ts` lines 12–26

**What to Mock:**
- Browser APIs that don't exist in Node (localStorage, crypto) — only if needed for the code under test
- localStorage is mocked because Zustand's `persist` middleware reads/writes to it

**What NOT to Mock:**
- Pure functions (generator) — test them directly without mocks
- Store actions — exercise them against real (mocked) localStorage
- React hooks — Vitest/Zustand allow calling hooks directly in tests via `getState()`

## Fixtures and Factories

**Test Data:**
```typescript
// Reusable settings for multiple tests
const SETTINGS: ProgramSettings = {
  daysPerWeek: 3,
  experience: "intermediate",
  equipment: "full-gym",
  splitStyle: "full-body",
};

// Helper to extract data from generated output
function allCombinations(): ProgramSettings[] {
  const combos: ProgramSettings[] = [];
  for (const daysPerWeek of DAYS)
    for (const experience of EXPERIENCES)
      for (const equipment of EQUIPMENTS)
        for (const splitStyle of SPLITS)
          combos.push({ daysPerWeek, experience, equipment, splitStyle });
  return combos;
}

// Helper to flatten structure for comparison
function exerciseIds(program: ReturnType<typeof generateProgram>): string[] {
  return program.days
    .filter((d) => d.liftSession)
    .flatMap((d) => d.liftSession!.exercises.map((e) => e.exerciseId));
}
```

**Location:**
- Test constants at file top: `const DAYS: DaysPerWeek[] = [...]`
- Helper functions co-located in same test file
- Extracted helpers are file-scoped (not exported) — kept together with tests

**Utility Helpers in Tests:**
- `prog()`: safely extract current program or throw (useProgramStore.test.ts line 45–49)
- `firstLiftDay()`: find first day with a lift session (line 52–54)

## Coverage

**Requirements:** Not enforced in `package.json` (no coverage threshold set)

**View Coverage:**
```bash
npm run test -- --coverage
```

Currently no coverage config in `vitest.config.ts`, so coverage defaults to v8 format.

**Test Coverage as of 2026-07-16:**
- `src/lib/generator.ts` — heavily tested (120 combo smoke tests + rule-specific tests)
- `src/store/useProgramStore.ts` — heavily tested (all store actions exercised)
- `src/components/` — no unit tests (interactive UI tested implicitly via store/generator tests, would require React Testing Library if explicit tests were needed)

## Test Types

**Unit Tests:**
- **Pure generator (`generator.test.ts`):** Tests the `generateProgram()` function in isolation
  - Scope: All 120 valid input combinations
  - Approach: Deterministic (same seed = same output); brute-force all combos
  - Validates: Program shape, exercise validity, rule compliance (lift placement, split focus, equipment filtering)
  - File: `src/lib/generator.test.ts` (215 lines, ~50 test cases)

- **Store actions (`useProgramStore.test.ts`):** Tests Zustand store mutations
  - Scope: Each store action (generate, toggle, add/remove, swap, edit, etc.)
  - Approach: Call actions directly via `getState()`, inspect resulting state
  - Validates: State shape, localStorage persistence, action side effects
  - File: `src/store/useProgramStore.test.ts` (205 lines, ~15 test cases)

**Integration Tests:**
- Implicit: generator tests exercise `getExerciseById()` and `isAvailable()` from `exercises.ts`
- No explicit integration tests; the store tests call real generator to produce programs

**E2E Tests:**
- Not used — this is a client-only app with no backend; manual testing in the browser is sufficient

## Common Patterns

**Async Testing:**
Not needed — the app is synchronous (no async/await in tests)

**Error Testing:**
```typescript
// Constructor pattern: throw if precondition fails
function prog() {
  const p = useProgramStore.getState().program;
  if (!p) throw new Error("expected a program");
  return p;
}

// Usage in test:
// If this line runs, program must exist; if not, test fails with a clear error
const program = prog();
```

File: `useProgramStore.test.ts` lines 44–49

**Deterministic Seeding:**
```typescript
// Same seed = same output (great for reproducible tests)
it("is deterministic for the same seed", () => {
  const a = generateProgram(settings, 42);
  const b = generateProgram(settings, 42);
  expect(exerciseIds(a)).toEqual(exerciseIds(b));
});

// Different seed = different (but still valid) output
it("varies the picks for a different seed", () => {
  const a = generateProgram(settings, 1);
  const b = generateProgram(settings, 2);
  expect(exerciseIds(a)).not.toEqual(exerciseIds(b));
});
```

File: `src/lib/generator.test.ts` lines 187–207

**Assertions on Data Structure:**
- Check property existence and type: `expect(program.days).toHaveLength(7)`
- Check nested properties: `expect(session.exercises[0].sets).toBeGreaterThan(0)`
- Check collections: `expect(ids.length).toBe(expected)` or `expect(new Set(ids).size).toBe(ids.length)` (no dupes)

**Test Isolation:**
- `beforeEach()` generates a fresh program for each test
- No shared state between tests — localStorage is cleared if needed
- Each test can assume a known starting state

---

*Testing analysis: 2026-07-16*
