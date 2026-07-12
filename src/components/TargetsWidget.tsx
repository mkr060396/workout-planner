"use client";

// ---------------------------------------------------------------------------
// Weekly targets + progress.
//
// Progress rules (from the spec):
//  - lifts done  = number of lift sessions marked `done`.
//  - km done     = sum of `distanceKm` for runs marked `done`.
//  - Progress can EXCEED the target — we show the real number and just cap the
//    visual bar at 100%.
//
// Targets are editable inline (two number inputs) and persist via the store.
// ---------------------------------------------------------------------------

import { useProgramStore } from "@/store/useProgramStore";
import type { Program } from "@/lib/types";

export function TargetsWidget({ program }: { program: Program }) {
  const setTargets = useProgramStore((s) => s.setTargets);

  // --- Compute progress from the program ---
  const liftsDone = program.days.filter(
    (d) => d.liftSession?.done,
  ).length;

  const kmDone = program.days
    .flatMap((d) => d.runs)
    .filter((r) => r.done)
    .reduce((sum, r) => sum + r.distanceKm, 0);

  const { liftsTarget, kmTarget } = program.weeklyTargets;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ProgressCard
        label="Lifts"
        done={liftsDone}
        target={liftsTarget}
        unit=""
        onTargetChange={(v) => setTargets({ liftsTarget: v })}
      />
      <ProgressCard
        label="Distance"
        done={round1(kmDone)}
        target={kmTarget}
        unit="km"
        onTargetChange={(v) => setTargets({ kmTarget: v })}
      />
    </div>
  );
}

function ProgressCard({
  label,
  done,
  target,
  unit,
  onTargetChange,
}: {
  label: string;
  done: number;
  target: number;
  unit: string;
  onTargetChange: (value: number) => void;
}) {
  // Percentage for the bar, capped at 100% (target of 0 => empty bar).
  const pct = target > 0 ? Math.min(100, (done / target) * 100) : 0;
  const hit = target > 0 && done >= target;

  return (
    <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
          {label}
        </span>
        <span className="text-sm">
          <strong className={hit ? "text-green-600 dark:text-green-400" : ""}>
            {done}
            {unit && ` ${unit}`}
          </strong>{" "}
          <span className="text-neutral-400">/</span>{" "}
          {/* Inline-editable target */}
          <input
            type="number"
            min={0}
            step={unit === "km" ? 0.5 : 1}
            value={target}
            onChange={(e) => onTargetChange(Number(e.target.value) || 0)}
            className="w-16 rounded border border-neutral-300 bg-transparent px-1 py-0.5 text-right dark:border-neutral-700"
            aria-label={`${label} target`}
          />
          {unit && <span className="ml-1 text-neutral-500">{unit}</span>}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div
          className={
            "h-full rounded-full transition-all " +
            (hit ? "bg-green-500" : "bg-blue-500")
          }
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Round to 1 decimal place (km can be fractional). */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
