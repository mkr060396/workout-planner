// ---------------------------------------------------------------------------
// Store reducer tests.
//
// These exercise the store's actions at runtime (no React needed). Because the
// store uses `persist`, which touches localStorage, we install a tiny in-memory
// localStorage polyfill BEFORE importing the store.
// ---------------------------------------------------------------------------

import { beforeAll, beforeEach, describe, expect, it } from "vitest";

// --- Minimal in-memory localStorage so `persist` works under Node ---
class MemStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  clear() {
    this.map.clear();
  }
}

beforeAll(() => {
  // @ts-expect-error — assigning a stub onto the global for the test env.
  globalThis.localStorage = new MemStorage();
});

// Import AFTER the polyfill is in place.
const { useProgramStore } = await import("./useProgramStore");
import type { ProgramSettings, Weekday } from "@/lib/types";

const SETTINGS: ProgramSettings = {
  daysPerWeek: 3,
  experience: "intermediate",
  equipment: "full-gym",
  splitStyle: "full-body",
};

/** Convenience: current program, asserting it exists. */
function prog() {
  const p = useProgramStore.getState().program;
  if (!p) throw new Error("expected a program");
  return p;
}

/** First weekday that has a lift session. */
function firstLiftDay(): Weekday {
  return prog().days.find((d) => d.liftSession)!.weekday;
}

describe("store", () => {
  beforeEach(() => {
    // Fresh program before each test.
    useProgramStore.getState().generate(SETTINGS);
  });

  it("generate creates a program with the right lift-day count", () => {
    expect(prog().days.filter((d) => d.liftSession)).toHaveLength(3);
  });

  it("toggleLiftDone flips a session's done flag", () => {
    const wd = firstLiftDay();
    useProgramStore.getState().toggleLiftDone(wd);
    expect(prog().days.find((d) => d.weekday === wd)!.liftSession!.done).toBe(true);
    useProgramStore.getState().toggleLiftDone(wd);
    expect(prog().days.find((d) => d.weekday === wd)!.liftSession!.done).toBe(false);
  });

  it("addRun / toggleRunDone / removeRun work", () => {
    const s = useProgramStore.getState();
    s.addRun("sun", { type: "long", distanceKm: 12, note: "  weekend  " });
    let sunday = prog().days.find((d) => d.weekday === "sun")!;
    expect(sunday.runs).toHaveLength(1);
    expect(sunday.runs[0].note).toBe("weekend"); // trimmed

    const runId = sunday.runs[0].id;
    s.toggleRunDone("sun", runId);
    expect(prog().days.find((d) => d.weekday === "sun")!.runs[0].done).toBe(true);

    s.removeRun("sun", runId);
    sunday = prog().days.find((d) => d.weekday === "sun")!;
    expect(sunday.runs).toHaveLength(0);
  });

  it("lift target = generated lift days; progress can exceed it", () => {
    // Lift target is derived at generation (one per lift day), no longer editable.
    const liftDays = prog().days.filter((d) => d.liftSession).map((d) => d.weekday);
    expect(prog().weeklyTargets.liftsTarget).toBe(liftDays.length);

    // Marking every lift done gives progress === target; nothing caps it.
    liftDays.forEach((wd) => useProgramStore.getState().toggleLiftDone(wd));
    const done = prog().days.filter((d) => d.liftSession?.done).length;
    expect(done).toBe(liftDays.length);
  });

  it("editing: swap keeps sets/reps, update changes them, remove/add adjust count", () => {
    const s = useProgramStore.getState();
    const wd = firstLiftDay();
    const before = prog().days.find((d) => d.weekday === wd)!.liftSession!;
    const originalCount = before.exercises.length;
    const originalSets = before.exercises[0].sets;

    // Swap the first exercise to a different squat variant (full-gym has several).
    s.swapExercise(wd, 0, "goblet-squat");
    let session = prog().days.find((d) => d.weekday === wd)!.liftSession!;
    expect(session.exercises[0].exerciseId).toBe("goblet-squat");
    expect(session.exercises[0].sets).toBe(originalSets); // sets/reps preserved

    // Update sets/reps.
    s.updateExercise(wd, 0, { sets: 5, reps: "3–5" });
    session = prog().days.find((d) => d.weekday === wd)!.liftSession!;
    expect(session.exercises[0].sets).toBe(5);
    expect(session.exercises[0].reps).toBe("3–5");

    // Remove then add.
    s.removeExercise(wd, 0);
    expect(prog().days.find((d) => d.weekday === wd)!.liftSession!.exercises).toHaveLength(
      originalCount - 1,
    );
    s.addExercise(wd, "plank");
    session = prog().days.find((d) => d.weekday === wd)!.liftSession!;
    expect(session.exercises).toHaveLength(originalCount);
    expect(session.exercises.at(-1)!.exerciseId).toBe("plank");
  });

  it("moveSession moves a session to a rest day", () => {
    const s = useProgramStore.getState();
    // 3-day full-body places lifts Mon/Wed/Fri; Tue is rest.
    expect(prog().days.find((d) => d.weekday === "tue")!.liftSession).toBeUndefined();
    s.moveSession("mon", "tue");
    expect(prog().days.find((d) => d.weekday === "mon")!.liftSession).toBeUndefined();
    expect(prog().days.find((d) => d.weekday === "tue")!.liftSession).toBeDefined();
  });

  it("completeSet logs sets and caps at the exercise's target", () => {
    const s = useProgramStore.getState();
    const wd = firstLiftDay();
    const target = prog().days.find((d) => d.weekday === wd)!.liftSession!
      .exercises[0].sets;

    s.completeSet(wd, 0);
    let ex = prog().days.find((d) => d.weekday === wd)!.liftSession!.exercises[0];
    expect(ex.setsDone).toBe(1);
    expect(ex.done).toBe(false); // not all sets yet (targets are >= 3)

    // Log way past the target — it must cap, not overshoot.
    for (let i = 0; i < target + 3; i++) s.completeSet(wd, 0);
    ex = prog().days.find((d) => d.weekday === wd)!.liftSession!.exercises[0];
    expect(ex.setsDone).toBe(target);
    expect(ex.done).toBe(true);
  });

  it("undoSet steps back down and floors at zero", () => {
    const s = useProgramStore.getState();
    const wd = firstLiftDay();
    s.completeSet(wd, 0);
    s.completeSet(wd, 0);
    s.undoSet(wd, 0);
    let ex = prog().days.find((d) => d.weekday === wd)!.liftSession!.exercises[0];
    expect(ex.setsDone).toBe(1);
    // Undo below zero is a no-op.
    s.undoSet(wd, 0);
    s.undoSet(wd, 0);
    ex = prog().days.find((d) => d.weekday === wd)!.liftSession!.exercises[0];
    expect(ex.setsDone).toBe(0);
  });

  it("finishing every set auto-marks the session done; reset clears it", () => {
    const s = useProgramStore.getState();
    const wd = firstLiftDay();
    const session = prog().days.find((d) => d.weekday === wd)!.liftSession!;

    // Log every set of every exercise.
    session.exercises.forEach((ex, i) => {
      for (let n = 0; n < ex.sets; n++) s.completeSet(wd, i);
    });
    expect(prog().days.find((d) => d.weekday === wd)!.liftSession!.done).toBe(true);

    // Reset wipes progress and un-marks the session.
    s.resetSessionProgress(wd);
    const after = prog().days.find((d) => d.weekday === wd)!.liftSession!;
    expect(after.done).toBe(false);
    expect(after.exercises.every((ex) => (ex.setsDone ?? 0) === 0)).toBe(true);
  });

  it("startWorkout / endWorkout toggle the active-workout UI flag", () => {
    const s = useProgramStore.getState();
    const wd = firstLiftDay();
    s.startWorkout(wd);
    expect(useProgramStore.getState().activeWorkout).toBe(wd);
    s.endWorkout();
    expect(useProgramStore.getState().activeWorkout).toBeNull();
  });

  it("clear resets to the empty state", () => {
    useProgramStore.getState().clear();
    expect(useProgramStore.getState().program).toBeNull();
  });
});
