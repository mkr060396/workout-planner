"use client";

// ---------------------------------------------------------------------------
// One day of the week. Shows, in order:
//   1. The lift session (if any) — exercises + sets/reps, a done toggle, and an
//      "Edit" mode that reveals swap / adjust / add / remove / move controls.
//   2. Any runs — each with a done toggle, edit, and delete.
//   3. If there's neither a session nor runs → a "Rest day" state.
//
// A day can hold BOTH a lift session and runs (spec allows this).
// ---------------------------------------------------------------------------

import { useMemo, useState } from "react";

import { useProgramStore } from "@/store/useProgramStore";
import type { Day, Equipment, Run, Weekday } from "@/lib/types";
import { WEEKDAYS, WEEKDAY_LABELS, RUN_TYPE_LABELS } from "@/lib/types";
import { FOCUS_LABELS } from "@/lib/options";
import {
  availableExercises,
  exercisesInCategory,
} from "@/lib/exercises";
import { Modal } from "./Modal";
import { RunForm } from "./RunForm";
import { Select, type SelectOption } from "./Select";

interface DayCardProps {
  day: Day;
  /** The program's equipment level — needed to list valid swap/add choices. */
  equipment: Equipment;
}

export function DayCard({ day, equipment }: DayCardProps) {
  const [editing, setEditing] = useState(false);
  // Run modal: null = closed; "new" = add; a Run = edit that run.
  const [runModal, setRunModal] = useState<null | "new" | Run>(null);

  const hasLift = !!day.liftSession;
  const hasRuns = day.runs.length > 0;
  const isRest = !hasLift && !hasRuns;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-700 bg-slate-800 p-4 shadow-sm">
    <div className="mb-3">
      {/* Header: weekday + focus badge */}
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{WEEKDAY_LABELS[day.weekday]}</h3>
        {hasLift && (
          <span className="rounded-full bg-pink-900 px-2 py-0.5 text-xs font-medium text-pink-300">
            {FOCUS_LABELS[day.liftSession!.focus]}
          </span>
        )}
      </div>

      {/* --- Lift session --- */}
      {hasLift && (
        <LiftSectionView
          day={day}
          equipment={equipment}
          editing={editing}
          onToggleEditing={() => setEditing((v) => !v)}
        />
      )}

      {/* --- Runs --- */}
      {hasRuns && (
        <ul className="mt-3 space-y-2">
          {day.runs.map((run) => (
            <RunRow
              key={run.id}
              weekday={day.weekday}
              run={run}
              onEdit={() => setRunModal(run)}
            />
          ))}
        </ul>
      )}

      {/* --- Rest state --- */}
      {isRest && (
        <p className="py-6 text-center text-sm text-neutral-300">Rest day</p>
      )}
      </div>

      {/* Add-run button (always available — runs can go on any day) */}
      <button
        onClick={() => setRunModal("new")}
        className="mt-3 self-start rounded-lg border border-dashed border-emerald-400 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-950/40"
      >
        + Add run
      </button>

      {/* Run add/edit modal */}
      <Modal
        open={runModal !== null}
        title={runModal === "new" ? "Add a run" : "Edit run"}
        onClose={() => setRunModal(null)}
      >
        {runModal !== null && (
          <RunForm
            weekday={day.weekday}
            existing={runModal === "new" ? undefined : runModal}
            onDone={() => setRunModal(null)}
          />
        )}
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Lift session view (display + edit mode)
// ---------------------------------------------------------------------------

function LiftSectionView({
  day,
  equipment,
  editing,
  onToggleEditing,
}: {
  day: Day;
  equipment: Equipment;
  editing: boolean;
  onToggleEditing: () => void;
}) {
  const toggleLiftDone = useProgramStore((s) => s.toggleLiftDone);
  const startWorkout = useProgramStore((s) => s.startWorkout);
  const resetSessionProgress = useProgramStore((s) => s.resetSessionProgress);
  const session = day.liftSession!;
  const emptied = session.exercises.length === 0;

  // Has the user logged any sets in a guided workout for this session?
  const hasProgress = session.exercises.some((ex) => (ex.setsDone ?? 0) > 0);
  // Label the start button by state: fresh / mid-workout / already finished.
  const startLabel = session.done
    ? "↻ Restart workout"
    : hasProgress
      ? "▶ Resume workout"
      : "▶ Start workout";

  // Open the guided workout. A finished session has nothing left to log, so
  // "Restart" first wipes its progress — that way we reopen at set 1 instead of
  // landing straight on the "complete" screen (which had nothing to review).
  function handleStart() {
    if (session.done) resetSessionProgress(day.weekday);
    startWorkout(day.weekday);
  }

  return (
    <div>
      {/* Done toggle + edit toggle */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={session.done}
            onChange={() => toggleLiftDone(day.weekday)}
            className="h-4 w-4 accent-pink-600"
          />
          <span className={session.done ? "text-neutral-400 line-through" : ""}>
            Lift done
          </span>
        </label>
        <button
          onClick={onToggleEditing}
          className="rounded-md px-2 py-0.5 text-xs font-medium text-pink-500 hover:bg-pink-950/40"
        >
          {editing ? "Done editing" : "Edit"}
        </button>
      </div>

      {/* Start / resume the full-screen guided workout (not while editing). */}
      {!editing && !emptied && (
        <button
          onClick={handleStart}
          className="mb-3 w-full rounded-xl bg-pink-600 py-2 text-sm font-semibold text-white hover:bg-pink-500"
        >
          {startLabel}
        </button>
      )}

      {/* If the user removed every exercise, treat as an empty session. */}
      {emptied ? (
        <p className="py-3 text-center text-sm text-neutral-400">
          No exercises — add one below, or it counts as rest.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {session.exercises.map((ex, i) =>
            editing ? (
              <ExerciseEditRow
                key={`${ex.exerciseId}-${i}`}
                weekday={day.weekday}
                index={i}
                categoryId={ex.category}
                equipment={equipment}
                sets={ex.sets}
                reps={ex.reps}
                exerciseId={ex.exerciseId}
              />
            ) : (
              <li
                key={`${ex.exerciseId}-${i}`}
                className="flex items-baseline justify-between text-sm"
              >
                <span>{ex.name}</span>
                <span className="whitespace-nowrap text-neutral-400">
                  {ex.sets} × {ex.reps}
                </span>
              </li>
            ),
          )}
        </ul>
      )}

      {/* Edit-only controls: add exercise + move session */}
      {editing && (
        <div className="mt-3 space-y-2 border-t border-neutral-800 pt-3">
          <AddExerciseControl weekday={day.weekday} equipment={equipment} />
          <MoveSessionControl weekday={day.weekday} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// A single exercise in edit mode: swap select + sets/reps inputs + remove.
// ---------------------------------------------------------------------------

function ExerciseEditRow({
  weekday,
  index,
  categoryId,
  equipment,
  sets,
  reps,
  exerciseId,
}: {
  weekday: Weekday;
  index: number;
  categoryId: string;
  equipment: Equipment;
  sets: number;
  reps: string;
  exerciseId: string;
}) {
  const swapExercise = useProgramStore((s) => s.swapExercise);
  const updateExercise = useProgramStore((s) => s.updateExercise);
  const removeExercise = useProgramStore((s) => s.removeExercise);

  // Swap choices: other exercises in the SAME category, for this equipment.
  const swapChoices = useMemo(
    () =>
      exercisesInCategory(
        categoryId as Parameters<typeof exercisesInCategory>[0],
        equipment,
      ),
    [categoryId, equipment],
  );

  return (
    <li className="rounded-lg bg-slate-800/50 p-2">
      <div className="flex items-center gap-2">
        {/* Swap: pick another exercise in the same category */}
        <Select
          value={exerciseId}
          onChange={(v) => swapExercise(weekday, index, v)}
          options={swapChoices.map((ex) => ({ value: ex.id, label: ex.name }))}
          ariaLabel="Swap exercise"
          className="min-w-0 flex-1"
        />
        <button
          onClick={() => removeExercise(weekday, index)}
          aria-label="Remove exercise"
          className="rounded px-1.5 py-1 text-sm text-red-500 hover:bg-red-950/40"
        >
          ✕
        </button>
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-sm">
        <label className="flex items-center gap-1">
          <span className="text-neutral-300">Sets</span>
          <input
            type="number"
            min={1}
            value={sets}
            onChange={(e) =>
              updateExercise(weekday, index, {
                sets: Math.max(1, Number(e.target.value) || 1),
              })
            }
            className="w-14 rounded border border-slate-700 bg-slate-700 px-1.5 py-0.5"
          />
        </label>
        <label className="flex items-center gap-1">
          <span className="text-neutral-300">Reps</span>
          <input
            type="text"
            value={reps}
            onChange={(e) => updateExercise(weekday, index, { reps: e.target.value })}
            className="w-20 rounded border border-slate-700 bg-slate-700 px-1.5 py-0.5"
          />
        </label>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Add an exercise to the session (grouped dropdown of available movements).
// ---------------------------------------------------------------------------

function AddExerciseControl({
  weekday,
  equipment,
}: {
  weekday: Weekday;
  equipment: Equipment;
}) {
  const addExercise = useProgramStore((s) => s.addExercise);

  // Available exercises as flat options, grouped contiguously by category so
  // the Select shows one header per category (library order isn't grouped once
  // kettlebell moves are mixed in, so we bucket-then-flatten here).
  const options = useMemo<SelectOption[]>(() => {
    const groups: Record<string, SelectOption[]> = {};
    for (const ex of availableExercises(equipment)) {
      (groups[ex.category] ??= []).push({
        value: ex.id,
        label: ex.name,
        group: ex.category,
      });
    }
    return Object.values(groups).flat();
  }, [equipment]);

  return (
    <Select
      // value="" so it stays on the placeholder and acts as a one-shot picker.
      value=""
      onChange={(v) => addExercise(weekday, v)}
      options={options}
      placeholder="+ Add exercise…"
      ariaLabel="Add exercise"
      triggerClassName="border-dashed border-pink-400 text-pink-300"
    />
  );
}

// ---------------------------------------------------------------------------
// Move this session to another weekday.
// ---------------------------------------------------------------------------

function MoveSessionControl({ weekday }: { weekday: Weekday }) {
  const moveSession = useProgramStore((s) => s.moveSession);

  return (
    <Select
      value=""
      onChange={(v) => moveSession(weekday, v as Weekday)}
      options={WEEKDAYS.filter((w) => w !== weekday).map((w) => ({
        value: w,
        label: WEEKDAY_LABELS[w],
      }))}
      placeholder="Move session to…"
      ariaLabel="Move session to another day"
    />
  );
}

// ---------------------------------------------------------------------------
// A single run row.
// ---------------------------------------------------------------------------

function RunRow({
  weekday,
  run,
  onEdit,
}: {
  weekday: Weekday;
  run: Run;
  onEdit: () => void;
}) {
  const toggleRunDone = useProgramStore((s) => s.toggleRunDone);
  const removeRun = useProgramStore((s) => s.removeRun);

  return (
    <li className="flex items-center gap-2 rounded-lg bg-emerald-800/30 px-2.5 py-1.5 text-sm">
      <input
        type="checkbox"
        checked={run.done}
        onChange={() => toggleRunDone(weekday, run.id)}
        className="h-4 w-4 accent-emerald-600"
        aria-label="Run done"
      />
      <div className={"min-w-0 flex-1 " + (run.done ? "text-neutral-400 line-through" : "")}>
        <span className="font-medium">{RUN_TYPE_LABELS[run.type]}</span>{" "}
        <span>{run.distanceKm} km</span>
        {run.note && (
          <span className="block truncate text-xs text-neutral-500">
            {run.note}
          </span>
        )}
      </div>
      <button
        onClick={onEdit}
        aria-label="Edit run"
        className="rounded px-1 text-xs text-emerald-300 hover:underline"
      >
        edit
      </button>
      <button
        onClick={() => removeRun(weekday, run.id)}
        aria-label="Delete run"
        className="rounded px-1 text-red-500 hover:bg-red-950/40"
      >
        ✕
      </button>
    </li>
  );
}
