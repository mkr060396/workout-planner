"use client";

// ---------------------------------------------------------------------------
// ActiveWorkout — the full-screen "guided run-through" of a lift day.
//
// Flow: on a lift day the user taps "Start workout" (see DayCard), which sets
// `activeWorkout` in the store. This component watches that flag and, when set,
// takes over the whole screen. You step through the day's exercises ONE AT A
// TIME, tapping "Done set" for each set. Finishing an exercise auto-advances to
// the next; finishing the last set marks the whole session done (the store's
// completeSet recomputes that) and shows a "Workout complete" screen.
//
// Why an overlay (not a route)? It's the simplest thing that works on a phone:
// no dynamic route, no second hydration gate. Progress lives in the program
// (via setsDone), so it survives a reload — closing mid-workout and reopening
// resumes exactly where you were.
//
// It reads/writes state ONLY through store actions (project rule: components
// never mutate the program directly). `currentIndex` below is pure view state
// (which exercise is on screen) — not part of the saved program.
// ---------------------------------------------------------------------------

import { useEffect, useState } from "react";

import { useProgramStore } from "@/store/useProgramStore";
import { WEEKDAY_LABELS, type Weekday } from "@/lib/types";
import { FOCUS_LABELS } from "@/lib/options";

export function ActiveWorkout() {
  const program = useProgramStore((s) => s.program);
  const activeWorkout = useProgramStore((s) => s.activeWorkout);
  const completeSet = useProgramStore((s) => s.completeSet);
  const undoSet = useProgramStore((s) => s.undoSet);
  const resetSessionProgress = useProgramStore((s) => s.resetSessionProgress);
  const endWorkout = useProgramStore((s) => s.endWorkout);

  // Which exercise is currently on screen. View-only state.
  const [currentIndex, setCurrentIndex] = useState(0);
  // The workout we've already positioned `currentIndex` for. Lets us detect an
  // "open" (or a reopen) and jump to the right exercise — see below.
  const [initializedFor, setInitializedFor] = useState<Weekday | null>(null);

  // Locate the day + its lift session (may be null while closing).
  const day = program?.days.find((d) => d.weekday === activeWorkout) ?? null;
  const session = day?.liftSession ?? null;

  // When the open workout CHANGES (opened, closed, or reopened), position the
  // cursor on the first not-yet-finished exercise so a resumed session lands
  // where you left off. This is React's endorsed "adjust state during render
  // when a value changes" pattern — cheaper and less bug-prone than an effect,
  // and it fires before paint (no flash of the wrong exercise). The guard makes
  // it run once per change, not every render.
  if (activeWorkout !== initializedFor) {
    setInitializedFor(activeWorkout);
    if (activeWorkout && session) {
      const firstIncomplete = session.exercises.findIndex(
        (ex) => (ex.setsDone ?? 0) < ex.sets,
      );
      setCurrentIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
    } else {
      setCurrentIndex(0);
    }
  }

  // Close on Escape + lock the page scroll behind the overlay (mirrors Modal).
  useEffect(() => {
    if (!activeWorkout) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") endWorkout();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeWorkout, endWorkout]);

  // Nothing to show unless a workout with real exercises is open.
  if (!activeWorkout || !session || session.exercises.length === 0) return null;

  const exercises = session.exercises;
  const current = exercises[Math.min(currentIndex, exercises.length - 1)];
  const currentSetsDone = current.setsDone ?? 0;

  // Overall progress = completed sets across every exercise (for the top bar).
  const totalSets = exercises.reduce((n, ex) => n + ex.sets, 0);
  const doneSets = exercises.reduce(
    (n, ex) => n + Math.min(ex.setsDone ?? 0, ex.sets),
    0,
  );
  const allComplete = exercises.every((ex) => (ex.setsDone ?? 0) >= ex.sets);

  // Log one set. If that finishes the exercise and another follows, advance.
  function handleDoneSet() {
    const wasLastSet = currentSetsDone + 1 >= current.sets;
    completeSet(activeWorkout!, currentIndex);
    if (wasLastSet && currentIndex < exercises.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }

  function goPrev() {
    setCurrentIndex((i) => Math.max(0, i - 1));
  }
  function goNext() {
    setCurrentIndex((i) => Math.min(exercises.length - 1, i + 1));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-neutral-100"
      role="dialog"
      aria-modal="true"
      aria-label={`Workout — ${WEEKDAY_LABELS[activeWorkout]}`}
    >
      {/* Header: day + focus badge + close */}
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold">{WEEKDAY_LABELS[activeWorkout]}</h2>
          <span className="rounded-full bg-pink-900 px-2 py-0.5 text-xs font-medium text-pink-300">
            {FOCUS_LABELS[session.focus]}
          </span>
        </div>
        <button
          onClick={endWorkout}
          aria-label="Close workout"
          className="rounded-lg p-1 text-neutral-300 hover:bg-slate-800 hover:text-neutral-100"
        >
          ✕
        </button>
      </header>

      {/* Overall progress bar (sets logged across the whole session) */}
      <div className="px-4 pt-3">
        <div className="mb-1 flex justify-between text-xs text-neutral-400">
          <span>
            Exercise {currentIndex + 1} of {exercises.length}
          </span>
          <span>
            {doneSets}/{totalSets} sets
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-pink-500 transition-all"
            style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Body: either the current exercise, or the completion screen */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        {allComplete ? (
          <CompletionView
            onFinish={endWorkout}
            onRestart={() => {
              resetSessionProgress(activeWorkout!);
              setCurrentIndex(0);
            }}
          />
        ) : (
          <div className="w-full max-w-sm">
            <p className="text-sm uppercase tracking-wide text-neutral-500">
              {current.category}
            </p>
            <h3 className="mt-1 text-3xl font-bold">{current.name}</h3>
            <p className="mt-2 text-neutral-400">
              Target: {current.sets} × {current.reps}
            </p>

            {/* Set dots — one per target set, filled as you complete them */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {Array.from({ length: current.sets }).map((_, i) => (
                <span
                  key={i}
                  className={
                    "flex h-9 w-9 items-center justify-center rounded-full border text-sm font-medium " +
                    (i < currentSetsDone
                      ? "border-pink-500 bg-pink-500 text-white"
                      : "border-slate-700 text-neutral-500")
                  }
                >
                  {i + 1}
                </span>
              ))}
            </div>
            <p className="mt-3 text-sm text-neutral-400">
              {currentSetsDone} of {current.sets} sets done
            </p>

            {/* Primary action + undo */}
            <button
              onClick={handleDoneSet}
              disabled={currentSetsDone >= current.sets}
              className="mt-6 w-full rounded-2xl bg-pink-600 py-4 text-lg font-semibold text-white hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {currentSetsDone >= current.sets ? "Exercise done ✓" : "Done set"}
            </button>
            <button
              onClick={() => undoSet(activeWorkout!, currentIndex)}
              disabled={currentSetsDone === 0}
              className="mt-2 text-sm text-neutral-400 hover:text-neutral-200 disabled:opacity-40"
            >
              Undo last set
            </button>
          </div>
        )}
      </div>

      {/* Footer nav: step between exercises (hidden on completion screen) */}
      {!allComplete && (
        <footer className="flex items-center justify-between border-t border-slate-800 px-4 py-3">
          <button
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="rounded-lg px-3 py-2 text-sm text-neutral-300 hover:bg-slate-800 disabled:opacity-30"
          >
            ‹ Prev
          </button>
          <button
            onClick={goNext}
            disabled={currentIndex === exercises.length - 1}
            className="rounded-lg px-3 py-2 text-sm text-neutral-300 hover:bg-slate-800 disabled:opacity-30"
          >
            Next ›
          </button>
        </footer>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shown once every set of every exercise is logged.
// ---------------------------------------------------------------------------

function CompletionView({
  onFinish,
  onRestart,
}: {
  onFinish: () => void;
  onRestart: () => void;
}) {
  return (
    <div className="w-full max-w-sm">
      <p className="text-5xl">🎉</p>
      <h3 className="mt-3 text-2xl font-bold">Workout complete</h3>
      <p className="mt-2 text-neutral-400">
        Every set logged — this day is marked done in your week.
      </p>
      <button
        onClick={onFinish}
        className="mt-6 w-full rounded-2xl bg-pink-600 py-4 text-lg font-semibold text-white hover:bg-pink-500"
      >
        Finish
      </button>
      <button
        onClick={onRestart}
        className="mt-2 text-sm text-neutral-400 hover:text-neutral-200"
      >
        Restart workout
      </button>
    </div>
  );
}
