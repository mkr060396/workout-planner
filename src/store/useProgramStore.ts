// ---------------------------------------------------------------------------
// The app's single source of truth: a Zustand store holding the one active
// Program, persisted to localStorage via Zustand's `persist` middleware.
//
// Why Zustand + persist?
//  - Zustand is a tiny state library: `create()` returns a hook you call from
//    any component. No providers, no boilerplate.
//  - `persist` transparently saves the store to localStorage and reloads it on
//    startup — that's our whole "local persistence" requirement for free.
//  - It's a clean SEAM: to move to a cloud backend later we swap the storage
//    engine here, and the UI never changes.
//
// Hydration note (Next.js gotcha): localStorage doesn't exist on the server, so
// on first render the store is empty. `hasHydrated` flips to true once persist
// has rehydrated on the client. The UI waits for it before rendering persisted
// data, which avoids a server/client hydration mismatch.
// ---------------------------------------------------------------------------

import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  computeSetsReps,
  generateProgram,
  generateSession,
  type SessionSettings,
} from "@/lib/generator";
import type {
  Day,
  ExerciseInstance,
  LiftFocus,
  LiftSession,
  Program,
  ProgramSettings,
  Run,
  RunType,
  Weekday,
} from "@/lib/types";
import { getExerciseById } from "@/lib/exercises";

// --- Small immutable helpers ------------------------------------------------

/** Return a new program with `fn` applied to the day matching `weekday`. */
function updateDay(
  program: Program,
  weekday: Weekday,
  fn: (day: Day) => Day,
): Program {
  return {
    ...program,
    days: program.days.map((d) => (d.weekday === weekday ? fn(d) : d)),
  };
}

/**
 * Which session the guided workout is running:
 *  - a `Weekday` → that day's lift session inside the week (`program`)
 *  - `"quick"`   → the standalone quick workout (`quickWorkout`)
 *
 * This is a UNION type: a value is either one of the seven weekday strings or
 * the literal string "quick". Because every `Weekday` is still a valid
 * `WorkoutTarget`, existing callers like `DayCard` (which pass a weekday) keep
 * compiling without any change.
 */
export type WorkoutTarget = Weekday | "quick";

/**
 * Update one exercise in a session, then recompute the session's `done` flag
 * from its exercises. A session counts as done once EVERY exercise has all of
 * its sets logged, so finishing the last set of the guided workout
 * automatically ticks the same "Lift done" state the week view already uses.
 *
 * Works on a bare `LiftSession` (not a program), so the same logic serves both
 * a day in the week and the quick workout.
 */
function updateExerciseInSession(
  session: LiftSession,
  index: number,
  fn: (ex: ExerciseInstance) => ExerciseInstance,
): LiftSession {
  const exercises = session.exercises.map((ex, i) =>
    i === index ? fn(ex) : ex,
  );
  const allDone =
    exercises.length > 0 &&
    exercises.every((ex) => (ex.setsDone ?? 0) >= ex.sets);
  return { ...session, exercises, done: allDone };
}

/**
 * The ROUTING helper: apply `fn` to whichever session `target` points at, and
 * return the bit of state that changed (a "partial" state for Zustand's `set`).
 *
 * This is the one place that knows where each kind of session lives. The
 * guided-workout actions (completeSet / undoSet / resetSessionProgress) just
 * say *what* to change and let this decide *where*, so they don't each need an
 * `if (target === "quick")` branch.
 *
 * Returning `{}` means "nothing to change" (e.g. no session there), and Zustand
 * treats that as a no-op.
 */
function updateTargetSession(
  state: Pick<ProgramState, "program" | "quickWorkout">,
  target: WorkoutTarget,
  fn: (session: LiftSession) => LiftSession,
): Partial<ProgramState> {
  if (target === "quick") {
    // Inside this branch TypeScript knows target is "quick" (type narrowing).
    return state.quickWorkout ? { quickWorkout: fn(state.quickWorkout) } : {};
  }
  // …and here it knows target is a Weekday.
  if (!state.program) return {};
  return {
    program: updateDay(state.program, target, (day) =>
      day.liftSession ? { ...day, liftSession: fn(day.liftSession) } : day,
    ),
  };
}

/** Generate a client-side unique id (used for runs). */
function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // Fallback (shouldn't happen in modern browsers).
  return `id_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
}

// --- Store shape ------------------------------------------------------------

interface ProgramState {
  /** The single active program, or null when the app is in its empty state. */
  program: Program | null;

  /** True once persist has rehydrated from localStorage on the client. */
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;

  /**
   * The standalone "quick workout" (feature 2), or null if none yet.
   * Lives OUTSIDE `program` on purpose: it never changes the week and doesn't
   * count toward weekly targets. Persisted (see `partialize`) so a half-done
   * quick workout can be resumed after a reload. One slot: the next quick
   * workout replaces it.
   */
  quickWorkout: LiftSession | null;
  /** Generate a quick workout and open it straight in the guided view. */
  startQuickWorkout: (focus: LiftFocus, settings: SessionSettings) => void;
  /** "End workout": throw the quick workout away (and close it if open). */
  discardQuickWorkout: () => void;

  /**
   * UI-only: which guided workout is open full-screen (a weekday or "quick"),
   * or null. This is transient navigation state, NOT saved data, so it's
   * deliberately excluded from `partialize` (it resets on reload).
   */
  activeWorkout: WorkoutTarget | null;
  startWorkout: (target: WorkoutTarget) => void;
  endWorkout: () => void;

  // -- Program lifecycle --
  generate: (settings: ProgramSettings) => void;
  clear: () => void;

  // -- Check-off --
  toggleLiftDone: (weekday: Weekday) => void;
  toggleRunDone: (weekday: Weekday, runId: string) => void;

  // -- Guided workout (per-set progress) --
  /** Mark one more set of an exercise complete (caps at its `sets`). */
  completeSet: (target: WorkoutTarget, index: number) => void;
  /** Undo the last completed set of an exercise (floors at 0). */
  undoSet: (target: WorkoutTarget, index: number) => void;
  /** Clear all set-progress for a session's exercises (restart the workout). */
  resetSessionProgress: (target: WorkoutTarget) => void;

  // -- Runs --
  addRun: (
    weekday: Weekday,
    run: { type: RunType; distanceKm: number; note?: string },
  ) => void;
  updateRun: (
    weekday: Weekday,
    runId: string,
    patch: Partial<Pick<Run, "type" | "distanceKm" | "note">>,
  ) => void;
  removeRun: (weekday: Weekday, runId: string) => void;

  // -- Lift-session editing --
  /** Swap an exercise for another (typically same-category) library entry. */
  swapExercise: (weekday: Weekday, index: number, newExerciseId: string) => void;
  updateExercise: (
    weekday: Weekday,
    index: number,
    patch: Partial<Pick<ExerciseInstance, "sets" | "reps">>,
  ) => void;
  addExercise: (weekday: Weekday, exerciseId: string) => void;
  removeExercise: (weekday: Weekday, index: number) => void;
  /** Move a whole lift session from one day to another. */
  moveSession: (from: Weekday, to: Weekday) => void;
}

// --- Selectors --------------------------------------------------------------

/**
 * Is there an unfinished quick workout to resume?
 *
 * A SELECTOR is a plain function that reads something from the store's state.
 * Components use it as `useProgramStore(selectCanResumeQuick)`, and Zustand
 * re-renders them only when its result changes (here: true ↔ false).
 * Defining it once means the week header and the landing page can't disagree
 * on when to show "Resume" instead of "Quick workout".
 */
export const selectCanResumeQuick = (state: ProgramState): boolean =>
  state.quickWorkout !== null && !state.quickWorkout.done;

// --- Store implementation ---------------------------------------------------

export const useProgramStore = create<ProgramState>()(
  persist(
    (set) => ({
      program: null,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),

      quickWorkout: null,
      startQuickWorkout: (focus, settings) =>
        // Same fresh-seed trick as `generate`: every quick workout differs.
        // One `set` call updates both fields at once, so the overlay opens
        // with the new session already in place.
        set({
          quickWorkout: generateSession(focus, settings, Date.now()),
          activeWorkout: "quick",
        }),
      discardQuickWorkout: () =>
        set((state) => ({
          quickWorkout: null,
          // Close the overlay only if it's showing the quick workout. A week
          // workout that happens to be open is none of this action's business.
          activeWorkout:
            state.activeWorkout === "quick" ? null : state.activeWorkout,
        })),

      activeWorkout: null,
      startWorkout: (target) => set({ activeWorkout: target }),
      endWorkout: () => set({ activeWorkout: null }),

      generate: (settings) => {
        // Fresh seed each time so regenerating with the same inputs yields a
        // slightly different (still valid) week. Date.now() is plenty of entropy.
        const seed = Date.now();
        set({ program: generateProgram(settings, seed) });
      },

      // Clears the WEEK only. `quickWorkout` is deliberately left alone: it
      // lives next to the week, not inside it, so an unfinished quick workout
      // can still be resumed from the empty state.
      clear: () => set({ program: null }),

      toggleLiftDone: (weekday) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: updateDay(state.program, weekday, (day) =>
              day.liftSession
                ? {
                    ...day,
                    liftSession: {
                      ...day.liftSession,
                      done: !day.liftSession.done,
                    },
                  }
                : day,
            ),
          };
        }),

      toggleRunDone: (weekday, runId) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: updateDay(state.program, weekday, (day) => ({
              ...day,
              runs: day.runs.map((r) =>
                r.id === runId ? { ...r, done: !r.done } : r,
              ),
            })),
          };
        }),

      // The three guided-workout actions below only describe WHAT changes in a
      // session; `updateTargetSession` decides WHERE (a week day or the quick
      // workout). That's why they work for both without any branching.

      completeSet: (target, index) =>
        set((state) =>
          updateTargetSession(state, target, (session) =>
            updateExerciseInSession(session, index, (ex) => {
              // +1 set, capped at the exercise's target. `done` mirrors
              // "all sets logged" so it stays in sync with the week view.
              const setsDone = Math.min((ex.setsDone ?? 0) + 1, ex.sets);
              return { ...ex, setsDone, done: setsDone >= ex.sets };
            }),
          ),
        ),

      undoSet: (target, index) =>
        set((state) =>
          updateTargetSession(state, target, (session) =>
            updateExerciseInSession(session, index, (ex) => {
              const setsDone = Math.max((ex.setsDone ?? 0) - 1, 0);
              return { ...ex, setsDone, done: setsDone >= ex.sets };
            }),
          ),
        ),

      resetSessionProgress: (target) =>
        set((state) =>
          updateTargetSession(state, target, (session) => ({
            ...session,
            exercises: session.exercises.map((ex) => ({
              ...ex,
              setsDone: 0,
              done: false,
            })),
            done: false,
          })),
        ),

      addRun: (weekday, run) =>
        set((state) => {
          if (!state.program) return state;
          const newRun: Run = {
            id: uid(),
            type: run.type,
            distanceKm: run.distanceKm,
            note: run.note?.trim() ? run.note.trim() : undefined,
            done: false,
          };
          return {
            program: updateDay(state.program, weekday, (day) => ({
              ...day,
              runs: [...day.runs, newRun],
            })),
          };
        }),

      updateRun: (weekday, runId, patch) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: updateDay(state.program, weekday, (day) => ({
              ...day,
              runs: day.runs.map((r) =>
                r.id === runId
                  ? {
                      ...r,
                      ...patch,
                      // Normalise an empty note back to undefined.
                      note:
                        patch.note !== undefined
                          ? patch.note.trim() || undefined
                          : r.note,
                    }
                  : r,
              ),
            })),
          };
        }),

      removeRun: (weekday, runId) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: updateDay(state.program, weekday, (day) => ({
              ...day,
              runs: day.runs.filter((r) => r.id !== runId),
            })),
          };
        }),

      swapExercise: (weekday, index, newExerciseId) =>
        set((state) => {
          if (!state.program) return state;
          const lib = getExerciseById(newExerciseId);
          if (!lib) return state; // unknown id → no-op
          // If the new movement has a special scheme (e.g. swapping in a KB
          // swing), apply it so it doesn't inherit a strength rep range.
          // Standard-to-standard swaps keep whatever sets/reps the user had.
          const special =
            lib.loadType && lib.loadType !== "standard"
              ? computeSetsReps(lib, state.program.settings.experience, false)
              : null;
          return {
            program: updateDay(state.program, weekday, (day) => {
              if (!day.liftSession) return day;
              const exercises = day.liftSession.exercises.map((ex, i) =>
                i === index
                  ? {
                      // Change which movement it is; keep sets/reps unless the
                      // new move needs a special scheme.
                      ...ex,
                      exerciseId: lib.id,
                      name: lib.name,
                      category: lib.category,
                      ...(special ?? {}),
                    }
                  : ex,
              );
              return {
                ...day,
                liftSession: { ...day.liftSession, exercises },
              };
            }),
          };
        }),

      updateExercise: (weekday, index, patch) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: updateDay(state.program, weekday, (day) => {
              if (!day.liftSession) return day;
              const exercises = day.liftSession.exercises.map((ex, i) =>
                i === index ? { ...ex, ...patch } : ex,
              );
              return {
                ...day,
                liftSession: { ...day.liftSession, exercises },
              };
            }),
          };
        }),

      addExercise: (weekday, exerciseId) =>
        set((state) => {
          if (!state.program) return state;
          const lib = getExerciseById(exerciseId);
          if (!lib) return state;
          // Give the added move a scheme that fits it (ballistics get high reps,
          // etc.) at the program's experience level, treated as an accessory.
          const { sets, reps } = computeSetsReps(
            lib,
            state.program.settings.experience,
            false,
          );
          const newInstance: ExerciseInstance = {
            exerciseId: lib.id,
            name: lib.name,
            category: lib.category,
            sets,
            reps,
          };
          return {
            program: updateDay(state.program, weekday, (day) => {
              if (!day.liftSession) return day;
              return {
                ...day,
                liftSession: {
                  ...day.liftSession,
                  exercises: [...day.liftSession.exercises, newInstance],
                },
              };
            }),
          };
        }),

      removeExercise: (weekday, index) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: updateDay(state.program, weekday, (day) => {
              if (!day.liftSession) return day;
              return {
                ...day,
                liftSession: {
                  ...day.liftSession,
                  exercises: day.liftSession.exercises.filter(
                    (_, i) => i !== index,
                  ),
                },
              };
            }),
          };
        }),

      moveSession: (from, to) =>
        set((state) => {
          if (!state.program || from === to) return state;
          const fromDay = state.program.days.find((d) => d.weekday === from);
          const session = fromDay?.liftSession;
          if (!session) return state; // nothing to move

          const toDay = state.program.days.find((d) => d.weekday === to);
          const existing = toDay?.liftSession;

          return {
            program: {
              ...state.program,
              days: state.program.days.map((d) => {
                if (d.weekday === from) {
                  // Source keeps its runs; if the target already had a session,
                  // swap it here so nothing is lost. Otherwise source becomes rest.
                  return { ...d, liftSession: existing };
                }
                if (d.weekday === to) {
                  return { ...d, liftSession: session };
                }
                return d;
              }),
            },
          };
        }),
    }),
    {
      name: "workout-planner-v1", // localStorage key
      // Persist only real data: the program and the quick workout. Hydration
      // flags and `activeWorkout` are runtime-only.
      //
      // Back-compat: data saved before feature 2 has no `quickWorkout` key.
      // On load, persist MERGES the saved object over the initial state, so a
      // missing key simply keeps its initial value (`null`). No migration
      // needed, and the storage key below must stay the same.
      partialize: (state) => ({
        program: state.program,
        quickWorkout: state.quickWorkout,
      }),
      // Called after rehydration finishes on the client.
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
