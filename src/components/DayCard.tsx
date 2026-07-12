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
    <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      {/* Header: weekday + focus badge */}
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{WEEKDAY_LABELS[day.weekday]}</h3>
        {hasLift && (
          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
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
        <p className="py-6 text-center text-sm text-neutral-400">Rest day</p>
      )}

      {/* Add-run button (always available — runs can go on any day) */}
      <button
        onClick={() => setRunModal("new")}
        className="mt-3 self-start rounded-lg border border-dashed border-emerald-400 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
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
  const session = day.liftSession!;
  const emptied = session.exercises.length === 0;

  return (
    <div>
      {/* Done toggle + edit toggle */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={session.done}
            onChange={() => toggleLiftDone(day.weekday)}
            className="h-4 w-4 accent-blue-600"
          />
          <span className={session.done ? "text-neutral-400 line-through" : ""}>
            Lift done
          </span>
        </label>
        <button
          onClick={onToggleEditing}
          className="rounded-md px-2 py-0.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
        >
          {editing ? "Done editing" : "Edit"}
        </button>
      </div>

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
                <span className="whitespace-nowrap text-neutral-500">
                  {ex.sets} × {ex.reps}
                </span>
              </li>
            ),
          )}
        </ul>
      )}

      {/* Edit-only controls: add exercise + move session */}
      {editing && (
        <div className="mt-3 space-y-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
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
    <li className="rounded-lg bg-neutral-50 p-2 dark:bg-neutral-800/50">
      <div className="flex items-center gap-2">
        {/* Swap: pick another exercise in the same category */}
        <select
          value={exerciseId}
          onChange={(e) => swapExercise(weekday, index, e.target.value)}
          className="min-w-0 flex-1 rounded border border-neutral-300 bg-transparent px-1.5 py-1 text-sm dark:border-neutral-700"
          aria-label="Swap exercise"
        >
          {swapChoices.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => removeExercise(weekday, index)}
          aria-label="Remove exercise"
          className="rounded px-1.5 py-1 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          ✕
        </button>
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-sm">
        <label className="flex items-center gap-1">
          <span className="text-neutral-500">Sets</span>
          <input
            type="number"
            min={1}
            value={sets}
            onChange={(e) =>
              updateExercise(weekday, index, {
                sets: Math.max(1, Number(e.target.value) || 1),
              })
            }
            className="w-14 rounded border border-neutral-300 bg-transparent px-1.5 py-0.5 dark:border-neutral-700"
          />
        </label>
        <label className="flex items-center gap-1">
          <span className="text-neutral-500">Reps</span>
          <input
            type="text"
            value={reps}
            onChange={(e) => updateExercise(weekday, index, { reps: e.target.value })}
            className="w-20 rounded border border-neutral-300 bg-transparent px-1.5 py-0.5 dark:border-neutral-700"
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

  // Group available exercises by category for a tidy <optgroup> list.
  const grouped = useMemo(() => {
    const groups: Record<string, { id: string; name: string }[]> = {};
    for (const ex of availableExercises(equipment)) {
      (groups[ex.category] ??= []).push({ id: ex.id, name: ex.name });
    }
    return groups;
  }, [equipment]);

  return (
    <select
      // Controlled back to "" so it acts as a one-shot picker.
      value=""
      onChange={(e) => {
        if (e.target.value) addExercise(weekday, e.target.value);
      }}
      className="w-full rounded-lg border border-dashed border-blue-400 bg-transparent px-2 py-1.5 text-sm text-blue-700 dark:text-blue-300"
      aria-label="Add exercise"
    >
      <option value="">+ Add exercise…</option>
      {Object.entries(grouped).map(([category, items]) => (
        <optgroup key={category} label={category}>
          {items.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

// ---------------------------------------------------------------------------
// Move this session to another weekday.
// ---------------------------------------------------------------------------

function MoveSessionControl({ weekday }: { weekday: Weekday }) {
  const moveSession = useProgramStore((s) => s.moveSession);

  return (
    <select
      value=""
      onChange={(e) => {
        if (e.target.value) moveSession(weekday, e.target.value as Weekday);
      }}
      className="w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1.5 text-sm dark:border-neutral-700"
      aria-label="Move session to another day"
    >
      <option value="">Move session to…</option>
      {WEEKDAYS.filter((w) => w !== weekday).map((w) => (
        <option key={w} value={w}>
          {WEEKDAY_LABELS[w]}
        </option>
      ))}
    </select>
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
    <li className="flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-sm dark:bg-emerald-950/30">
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
        className="rounded px-1 text-xs text-emerald-700 hover:underline dark:text-emerald-300"
      >
        edit
      </button>
      <button
        onClick={() => removeRun(weekday, run.id)}
        aria-label="Delete run"
        className="rounded px-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
      >
        ✕
      </button>
    </li>
  );
}
