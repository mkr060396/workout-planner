"use client";

// ---------------------------------------------------------------------------
// Weekly targets + progress.
//
// Progress rules:
//  - lifts done   = number of lift sessions marked `done`.
//  - lifts target = number of lift days generated (program.weeklyTargets).
//  - km done      = sum of `distanceKm` for runs marked `done`.
//  - km target    = sum of `distanceKm` for ALL runs added this week.
//    i.e. the running goal is *derived* from what the user has planned — add a
//    run and the target grows; tick it off and the "done" side fills in. This
//    means the km bar reads "completed running / planned running".
//  - Progress can EXCEED the target — we show the real number and just cap the
//    visual bar at 100%.
//
// Targets are read-only here (not user-editable); they always reflect the
// current program.
// ---------------------------------------------------------------------------

import type { Program } from "@/lib/types";

export function TargetsWidget({ program }: { program: Program }) {
  // --- Compute progress from the program ---
  const liftsDone = program.days.filter(
    (d) => d.liftSession?.done,
  ).length;

  // All runs added this week, regardless of done state.
  const allRuns = program.days.flatMap((d) => d.runs);

  // Completed km = runs the user has ticked off.
  const kmDone = allRuns
    .filter((r) => r.done)
    .reduce((sum, r) => sum + r.distanceKm, 0);

  // Planned km = every run added → this is the derived running target.
  const kmTarget = allRuns.reduce((sum, r) => sum + r.distanceKm, 0);

  const { liftsTarget } = program.weeklyTargets;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {/* Strength = pink, running = emerald — matching the rest of the UI. */}
      <ProgressCard
        label="Lifts"
        color="pink"
        done={liftsDone}
        target={liftsTarget}
        unit=""
      />
      <ProgressCard
        label="Distance"
        color="emerald"
        done={round1(kmDone)}
        target={round1(kmTarget)}
        unit="km"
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
}: {
  label: string;
  color: keyof typeof COLORS;
  done: number;
  target: number;
  unit: string;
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
          <span>{target}</span>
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
