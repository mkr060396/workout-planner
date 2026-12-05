// ---------------------------------------------------------------------------
// Store reducer tests.
//
// These exercise the store's actions at runtime (no React needed). Because the
// store uses `persist`, which touches localStorage, we install a tiny in-memory
// localStorage polyfill BEFORE importing the store.
// ---------------------------------------------------------------------------

import { beforeEach, describe, expect, it } from "vitest";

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

// Two gotchas, both of which made Zustand SILENTLY skip persistence before
// (so `useProgramStore.persist` was undefined and nothing was ever saved):
//  1. Zustand v5's persist reads `window.localStorage`, not bare
//     `localStorage`, and Node has no `window`. So we expose the SAME storage
//     object both ways: Zustand writes via `window.localStorage`, and tests
//     read it back via `localStorage`.
//  2. It's installed at the TOP LEVEL, not in `beforeAll`: top-level module
//     code (like the `await import` below) runs BEFORE any `beforeAll` hook,
//     so the store would otherwise be created before the polyfill existed.
const memStorage = new MemStorage();
// @ts-expect-error — assigning a stub onto the global for the test env.
globalThis.localStorage = memStorage;
// @ts-expect-error — a minimal fake `window` with only what persist needs.
globalThis.window = { localStorage: memStorage };

// Import AFTER the polyfill is in place.
const { useProgramStore, selectCanResumeQuick } = await import(
  "./useProgramStore"
);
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

// ---------------------------------------------------------------------------
// Quick workout (feature 2): a standalone session that lives next to the week.
// ---------------------------------------------------------------------------

describe("store — quick workout", () => {
  const QUICK = { experience: "beginner", equipment: "bodyweight" } as const;

  /** Convenience: current quick workout, asserting it exists. */
  function quick() {
    const q = useProgramStore.getState().quickWorkout;
    if (!q) throw new Error("expected a quick workout");
    return q;
  }

  beforeEach(() => {
    useProgramStore.getState().generate(SETTINGS);
    useProgramStore.setState({ quickWorkout: null, activeWorkout: null });
  });

  it("startQuickWorkout creates a session and opens it, leaving the week untouched", () => {
    const weekBefore = prog(); // same object reference if nothing changed
    useProgramStore.getState().startQuickWorkout("upper", QUICK);

    expect(quick().focus).toBe("upper");
    expect(quick().exercises.length).toBe(4); // beginner → 4
    expect(useProgramStore.getState().activeWorkout).toBe("quick");
    // `toBe` checks identity: the program object wasn't even replaced.
    expect(useProgramStore.getState().program).toBe(weekBefore);
  });

  it("works with no week at all (from the landing page)", () => {
    useProgramStore.getState().clear();
    useProgramStore.getState().startQuickWorkout("full", QUICK);
    expect(quick().exercises.length).toBeGreaterThan(0);
    expect(useProgramStore.getState().program).toBeNull();
  });

  it("completeSet('quick') logs sets, caps, and auto-marks the session done", () => {
    const s = useProgramStore.getState();
    s.startQuickWorkout("lower", QUICK);
    const weekBefore = prog();

    // Over-log every exercise: each must cap at its own target.
    quick().exercises.forEach((ex, i) => {
      for (let n = 0; n < ex.sets + 2; n++) s.completeSet("quick", i);
    });
    expect(quick().exercises.every((ex) => ex.setsDone === ex.sets)).toBe(true);
    expect(quick().done).toBe(true);
    // Progress went to the quick workout, not into the week.
    expect(useProgramStore.getState().program).toBe(weekBefore);
  });

  it("undoSet / resetSessionProgress work on the quick workout", () => {
    const s = useProgramStore.getState();
    s.startQuickWorkout("full", QUICK);
    s.completeSet("quick", 0);
    s.completeSet("quick", 0);
    s.undoSet("quick", 0);
    expect(quick().exercises[0].setsDone).toBe(1);

    s.resetSessionProgress("quick");
    expect(quick().exercises.every((ex) => (ex.setsDone ?? 0) === 0)).toBe(true);
    expect(quick().done).toBe(false);
  });

  it("progress on a week day doesn't leak into the quick workout", () => {
    // The reverse direction of the test above: logging a set on a WEEKDAY
    // target must leave the quick workout exactly as it was.
    const s = useProgramStore.getState();
    s.startQuickWorkout("full", QUICK);
    const quickBefore = quick();

    s.completeSet(firstLiftDay(), 0);

    expect(useProgramStore.getState().quickWorkout).toBe(quickBefore); // same object
  });

  it("clear() empties the week but keeps an unfinished quick workout", () => {
    const s = useProgramStore.getState();
    s.startQuickWorkout("upper", QUICK);
    s.clear();
    expect(useProgramStore.getState().program).toBeNull();
    expect(useProgramStore.getState().quickWorkout).not.toBeNull();
  });

  it("discardQuickWorkout deletes it and closes the overlay", () => {
    const s = useProgramStore.getState();
    s.startQuickWorkout("full", QUICK);
    s.completeSet("quick", 0);
    const weekBefore = prog();

    s.discardQuickWorkout();

    expect(useProgramStore.getState().quickWorkout).toBeNull();
    expect(useProgramStore.getState().activeWorkout).toBeNull();
    expect(useProgramStore.getState().program).toBe(weekBefore); // week untouched
  });

  it("discardQuickWorkout leaves an open WEEK workout open", () => {
    const s = useProgramStore.getState();
    s.startQuickWorkout("full", QUICK);
    const wd = firstLiftDay();
    s.startWorkout(wd);
    s.discardQuickWorkout();
    expect(useProgramStore.getState().activeWorkout).toBe(wd);
  });

  it("selectCanResumeQuick: only true for an unfinished quick workout", () => {
    const can = () => selectCanResumeQuick(useProgramStore.getState());
    const s = useProgramStore.getState();

    expect(can()).toBe(false); // none yet

    s.startQuickWorkout("upper", QUICK);
    expect(can()).toBe(true); // started, nothing logged

    // Finish every set → done → nothing left to resume.
    quick().exercises.forEach((ex, i) => {
      for (let n = 0; n < ex.sets; n++) s.completeSet("quick", i);
    });
    expect(can()).toBe(false);
  });

  it("restarting a completed quick workout makes it resumable again", () => {
    const s = useProgramStore.getState();
    s.startQuickWorkout("lower", QUICK);
    quick().exercises.forEach((ex, i) => {
      for (let n = 0; n < ex.sets; n++) s.completeSet("quick", i);
    });
    expect(selectCanResumeQuick(useProgramStore.getState())).toBe(false); // done

    // "Restart workout" on the completion screen calls this.
    s.resetSessionProgress("quick");
    expect(selectCanResumeQuick(useProgramStore.getState())).toBe(true);
  });

  it("discardQuickWorkout with nothing saved is a harmless no-op", () => {
    const weekBefore = prog();
    useProgramStore.getState().discardQuickWorkout();
    expect(useProgramStore.getState().quickWorkout).toBeNull();
    expect(useProgramStore.getState().activeWorkout).toBeNull();
    expect(useProgramStore.getState().program).toBe(weekBefore);
  });

  it("set actions on 'quick' are a no-op when there's no quick workout", () => {
    const s = useProgramStore.getState();
    s.completeSet("quick", 0);
    expect(useProgramStore.getState().quickWorkout).toBeNull();
  });

  it("persists the quick workout so it can be resumed after a reload", () => {
    useProgramStore.getState().startQuickWorkout("upper", QUICK);
    const saved = JSON.parse(localStorage.getItem("workout-planner-v1")!);
    expect(saved.state.quickWorkout.focus).toBe("upper");
    // activeWorkout is UI state and must NOT be saved.
    expect(saved.state.activeWorkout).toBeUndefined();
  });

  it("loads data saved before this feature (no quickWorkout key) as null", async () => {
    // Start from a clean in-memory state, like a fresh page load. (Done FIRST:
    // setState makes persist write to storage, which would overwrite the
    // fake old save below.)
    useProgramStore.setState({ quickWorkout: null });

    // Simulate an old save: the shape persist wrote before feature 2 existed.
    const oldSave = { state: { program: prog() }, version: 0 };
    localStorage.setItem("workout-planner-v1", JSON.stringify(oldSave));

    // Re-read from storage, like a page reload does.
    await useProgramStore.persist.rehydrate();

    expect(useProgramStore.getState().quickWorkout).toBeNull();
    expect(useProgramStore.getState().program?.id).toBe(oldSave.state.program.id);
  });
});
