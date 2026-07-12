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
      {/* Strength = pink, running = emerald — matching the rest of the UI. */}
      <ProgressCard
        label="Lifts"
        color="pink"
        done={liftsDone}
        target={liftsTarget}
        unit=""
        onTargetChange={(v) => setTargets({ liftsTarget: v })}
      />
      <ProgressCard
        label="Distance"
        color="emerald"
        done={round1(kmDone)}
        target={kmTarget}
        unit="km"
        onTargetChange={(v) => setTargets({ kmTarget: v })}
      />
    </div>
  );
}

/**
 * Per-metric colour classes. These are written as full literal class names
 * (not `bg-${color}-500`) so Tailwind's scanner keeps them in the build.
 */
const COLORS = {
  pink: {
    bar: "bg-pink-500",
    barHit: "bg-pink-600",
    text: "text-pink-600 dark:text-pink-400",
  },
  emerald: {
    bar: "bg-emerald-500",
    barHit: "bg-emerald-600",
    text: "text-emerald-600 dark:text-emerald-400",
  },
} as const;

function ProgressCard({
  label,
  color,
  done,
  target,
  unit,
  onTargetChange,
}: {
  label: string;
  color: keyof typeof COLORS;
  done: number;
  target: number;
  unit: string;
  onTargetChange: (value: number) => void;
}) {
  // Percentage for the bar, capped at 100% (target of 0 => empty bar).
  const pct = target > 0 ? Math.min(100, (done / target) * 100) : 0;
  const hit = target > 0 && done >= target;
  const c = COLORS[color];

  return (
    <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="flex items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-neutral-300">
          {label}
          {/* Explicit "done" cue when the target is reached — clearer than
              colour alone (and works regardless of colour perception). */}
          {hit && (
            <span
              role="img"
              aria-label="Target reached"
              title="Target reached"
              className={
                "inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white " +
                c.barHit
              }
            >
              ✓
            </span>
          )}
        </span>
        <span className="text-sm">
          {/* On hit, tint the number in the metric's own colour. */}
          <strong className={hit ? c.text : ""}>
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
            (hit ? c.barHit : c.bar)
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
