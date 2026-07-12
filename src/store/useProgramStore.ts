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

import { computeSetsReps, generateProgram } from "@/lib/generator";
import type {
  Day,
  ExerciseInstance,
  Program,
  ProgramSettings,
  Run,
  RunType,
  Weekday,
  WeeklyTargets,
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

  // -- Program lifecycle --
  generate: (settings: ProgramSettings) => void;
  clear: () => void;

  // -- Targets --
  setTargets: (targets: Partial<WeeklyTargets>) => void;

  // -- Check-off --
  toggleLiftDone: (weekday: Weekday) => void;
  toggleRunDone: (weekday: Weekday, runId: string) => void;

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

// --- Store implementation ---------------------------------------------------

export const useProgramStore = create<ProgramState>()(
  persist(
    (set) => ({
      program: null,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),

      generate: (settings) => {
        // Fresh seed each time so regenerating with the same inputs yields a
        // slightly different (still valid) week. Date.now() is plenty of entropy.
        const seed = Date.now();
        set({ program: generateProgram(settings, seed) });
      },

      clear: () => set({ program: null }),

      setTargets: (targets) =>
        set((state) => {
          if (!state.program) return state;
          return {
            program: {
              ...state.program,
              weeklyTargets: { ...state.program.weeklyTargets, ...targets },
            },
          };
        }),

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
      // Only persist the program itself — hydration flags are runtime-only.
      partialize: (state) => ({ program: state.program }),
      // Called after rehydration finishes on the client.
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
