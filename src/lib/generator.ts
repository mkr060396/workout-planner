// ---------------------------------------------------------------------------
// The strength program generator.
//
// This is a PURE, framework-agnostic TypeScript module: no React, no Next, no
// browser APIs beyond the harmless `crypto`/`Date` used for ids/timestamps.
// That keeps it easy to unit-test and reusable (e.g. a future React Native app).
//
// Given the user's settings it produces one full `Program`: 7 days, lift days
// populated with exercises + sets/reps, the rest left as rest days.
//
// `seed` controls the "deterministically-but-varied" exercise rotation: the same
// (settings, seed) always yields the same week (great for tests), but the store
// passes a fresh seed on each regenerate so the user gets a slightly different —
// still valid — week each time.
// ---------------------------------------------------------------------------

import {
  availableExercises,
  exercisesInCategory,
} from "./exercises";
import type {
  BodyRegion,
  Day,
  Exercise,
  ExerciseCategory,
  ExerciseInstance,
  Experience,
  LiftFocus,
  LiftSession,
  Program,
  ProgramSettings,
  Weekday,
} from "./types";
import { WEEKDAYS } from "./types";

// --- Rule 1: lift-day placement --------------------------------------------
// Fixed spread so lift days aren't bunched together. Keyed by daysPerWeek.
const PLACEMENT: Record<number, Weekday[]> = {
  2: ["tue", "thu"],
  3: ["mon", "wed", "fri"],
  4: ["mon", "tue", "thu", "fri"],
  5: ["mon", "tue", "wed", "fri", "sat"],
  6: ["mon", "tue", "wed", "thu", "fri", "sat"],
};

// --- Rule 3: which category slots make up each kind of day ------------------
// Each "slot" is a list of candidate categories; the selector picks ONE distinct
// exercise from them. Order matters: fewer-exercise days (beginner) take the
// first N slots, so the earliest slots are the most important compound lifts.
const SLOTS: Record<LiftFocus, ExerciseCategory[][]> = {
  // Full-body: a lower squat + a lower hinge + an upper push + an upper pull +
  // a glute movement + core. The 5th slot used to be an "arms" accessory, but
  // full-body days came out upper-heavy (only squat + hinge were legs), so it's
  // now a dedicated GLUTE slot — every full-body day gets a hip-thrust-type
  // move, and intermediate/advanced weeks lean toward legs instead of arms.
  full: [
    ["squat"],
    ["hinge"],
    ["push-h", "push-v"],
    ["pull-h", "pull-v"],
    ["glute"],
    ["core"],
  ],
  // Upper: push + pull in both planes, then arms, then core (advanced extra).
  upper: [["push-h"], ["push-v"], ["pull-h"], ["pull-v"], ["arms"], ["core"]],
  // Lower: squat + hinge + glute + lunge + calf + core. The glute slot (3rd) is
  // new, so hip thrusts / bridges show up on the Upper–Lower "lower" day too.
  lower: [
    ["squat"],
    ["hinge"],
    ["glute"],
    ["lunge"],
    ["calf"],
    ["core"],
  ],
};

// --- Rule 4: how many exercises per day, by experience ----------------------
const EXERCISE_COUNT: Record<Experience, number> = {
  beginner: 4,
  intermediate: 5,
  advanced: 6,
};

/** The preferred body region for fallback picks, per focus (null = any). */
const FOCUS_REGION: Record<LiftFocus, BodyRegion | null> = {
  full: null,
  upper: "upper",
  lower: "lower",
};

/**
 * The subset of settings a SINGLE session actually needs. A session only cares
 * about who's training (experience → exercise count + sets/reps) and what they
 * have (equipment → which moves are allowed). `daysPerWeek` and `splitStyle`
 * are week-level concerns, so they're deliberately left out.
 *
 * `Pick<T, K>` is a built-in TypeScript helper that makes a new type with only
 * the listed keys of T. A full `ProgramSettings` still fits wherever a
 * `SessionSettings` is expected (it has those keys, plus extras), so
 * `generateProgram` can keep passing its settings straight through.
 */
export type SessionSettings = Pick<ProgramSettings, "experience" | "equipment">;

/**
 * Special sets/reps for non-standard load types (kettlebell ballistics etc.).
 * Sets scale a little with experience; reps are fixed to the movement's nature.
 * A "/ side" or "m" suffix in the reps string is just displayed as-is.
 */
const SPECIAL_SCHEMES: Record<
  Exclude<Exercise["loadType"], "standard" | undefined>,
  { sets: Record<Experience, number>; reps: string }
> = {
  // Swings: high-rep ballistic power/conditioning work.
  swing: { sets: { beginner: 3, intermediate: 4, advanced: 5 }, reps: "15–20" },
  // Snatch: ballistic overhead, counted per side.
  snatch: {
    sets: { beginner: 3, intermediate: 4, advanced: 5 },
    reps: "8–10 / side",
  },
  // Get-up: slow, heavy "grind" — a few clean reps per side.
  getup: { sets: { beginner: 3, intermediate: 3, advanced: 4 }, reps: "3–5 / side" },
  // Loaded carry: programmed as distance, not reps.
  carry: { sets: { beginner: 2, intermediate: 3, advanced: 3 }, reps: "30–40 m" },
};

/**
 * Rule 4 (extended): sets/reps for an exercise.
 *
 * - Movements with a special `loadType` (swing/snatch/getup/carry) use the
 *   scheme table above, so a kettlebell swing never gets a "4 × 5–8" barbell
 *   scheme.
 * - Everything else is a "standard" strength lift and varies by experience;
 *   `isMain` (the first two slots of a day) means heavier/lower-rep work.
 *
 * Exported so the store can reuse it when the user manually adds/swaps a move.
 */
export function computeSetsReps(
  exercise: Exercise,
  experience: Experience,
  isMain: boolean,
): { sets: number; reps: string } {
  const loadType = exercise.loadType;
  if (loadType && loadType !== "standard") {
    const scheme = SPECIAL_SCHEMES[loadType];
    return { sets: scheme.sets[experience], reps: scheme.reps };
  }

  switch (experience) {
    case "beginner":
      return { sets: 3, reps: "8–10" };
    case "intermediate":
      return { sets: isMain ? 4 : 3, reps: "6–10" };
    case "advanced":
      return isMain ? { sets: 4, reps: "5–8" } : { sets: 3, reps: "10–12" };
  }
}

/** Turn a library Exercise into a scheduled ExerciseInstance. */
function toInstance(
  ex: Exercise,
  experience: Experience,
  slotIndex: number,
): ExerciseInstance {
  // The first two slots of a day are the heavier "main lifts".
  const { sets, reps } = computeSetsReps(ex, experience, slotIndex < 2);
  return {
    exerciseId: ex.id,
    name: ex.name,
    category: ex.category,
    sets,
    reps,
  };
}

/**
 * Pick one exercise for a slot.
 *
 * 1. Gather available exercises in the slot's categories, minus ones already
 *    used today, sorted by id for a stable base order.
 * 2. If none are left, fall back (Rule 6) to ANY available unused exercise,
 *    preferring the day's body region — so we substitute the nearest thing
 *    rather than leaving an empty slot.
 * 3. Rotate the choice by `seed`/`rotation` so regenerating varies the picks.
 *
 * Returns undefined only if the library is fully exhausted for the day.
 */
function pickForSlot(
  categories: ExerciseCategory[],
  focus: LiftFocus,
  settings: SessionSettings,
  usedIds: Set<string>,
  rotation: number,
): Exercise | undefined {
  // Candidates in the requested categories.
  let pool = categories
    .flatMap((cat) => exercisesInCategory(cat, settings.equipment))
    .filter((ex) => !usedIds.has(ex.id));

  // Rule 6 fallback: nothing in-category available → substitute nearest.
  if (pool.length === 0) {
    const region = FOCUS_REGION[focus];
    const all = availableExercises(settings.equipment).filter(
      (ex) => !usedIds.has(ex.id),
    );
    // Prefer same body region; if that's empty, accept anything left.
    const regional = region
      ? all.filter((ex) => ex.bodyRegion === region)
      : all;
    pool = regional.length > 0 ? regional : all;
  }

  if (pool.length === 0) return undefined;

  // De-duplicate (a category list like [push-h, push-v] could overlap after
  // fallback) and sort by id so the base order is deterministic.
  const unique = Array.from(new Map(pool.map((ex) => [ex.id, ex])).values());
  unique.sort((a, b) => a.id.localeCompare(b.id));

  // Rotate the pick. Modulo keeps us in range; the seed shifts every choice.
  const index = ((rotation % unique.length) + unique.length) % unique.length;
  return unique[index];
}

/** Build one lift session for a given focus. */
function buildSession(
  focus: LiftFocus,
  settings: SessionSettings,
  dayIndex: number,
  seed: number,
): LiftSession {
  const slots = SLOTS[focus];
  const targetCount = EXERCISE_COUNT[settings.experience];
  const usedIds = new Set<string>();
  const exercises: ExerciseInstance[] = [];

  for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
    if (exercises.length >= targetCount) break;

    // Rotation mixes the seed, the day, and the slot so different days/seeds
    // land on different exercises within the same category.
    const rotation = seed + dayIndex * 7 + slotIndex;
    const pick = pickForSlot(
      slots[slotIndex],
      focus,
      settings,
      usedIds,
      rotation,
    );

    if (pick) {
      usedIds.add(pick.id);
      exercises.push(toInstance(pick, settings.experience, slotIndex));
    }
  }

  return { focus, exercises, done: false };
}

/**
 * Generate ONE standalone lift session: the "quick workout" (feature 2).
 *
 * This is a thin public wrapper around the private `buildSession`, so a quick
 * workout follows exactly the same rules as a day in the week: same slots per
 * focus, same exercise count per experience, same equipment filtering +
 * fallback, and sets/reps from `computeSetsReps()`. No new rules means nothing
 * new to keep in sync.
 *
 * `dayIndex` is fixed at 0: it only exists so different days in a WEEK pick
 * different exercises. For a single session the seed alone gives the variety
 * (the store passes `Date.now()`).
 *
 * @param focus    full-body, upper or lower
 * @param settings experience + equipment (week-level settings aren't needed)
 * @param seed     rotation seed; same seed ⇒ same session (default 0)
 */
export function generateSession(
  focus: LiftFocus,
  settings: SessionSettings,
  seed = 0,
): LiftSession {
  return buildSession(focus, settings, 0, seed);
}

/**
 * Rule 2: assign a focus to each lift day.
 * - full-body  → every day is "full".
 * - upper-lower → alternate upper, lower, upper… (odd count → one extra upper).
 */
function focusForLiftDay(
  splitStyle: ProgramSettings["splitStyle"],
  liftDayIndex: number,
): LiftFocus {
  if (splitStyle === "full-body") return "full";
  return liftDayIndex % 2 === 0 ? "upper" : "lower";
}

/**
 * Generate the single active program from the user's settings.
 *
 * @param settings user's answers (days/experience/equipment/split)
 * @param seed     rotation seed for varied-but-deterministic picks (default 0)
 */
export function generateProgram(
  settings: ProgramSettings,
  seed = 0,
): Program {
  const liftDays = PLACEMENT[settings.daysPerWeek];

  // Build all 7 days. Non-lift days get no session (they render as rest).
  let liftDayIndex = 0;
  const days: Day[] = WEEKDAYS.map((weekday, dayIndex) => {
    const isLiftDay = liftDays.includes(weekday);
    if (!isLiftDay) {
      return { weekday, runs: [] };
    }
    const focus = focusForLiftDay(settings.splitStyle, liftDayIndex);
    liftDayIndex++;
    return {
      weekday,
      liftSession: buildSession(focus, settings, dayIndex, seed),
      runs: [],
    };
  });

  return {
    id: makeId(seed),
    createdAt: new Date().toISOString(),
    settings,
    days,
    // Lift target = one per generated lift day. The running target isn't stored
    // here — it's derived from the runs the user adds (see TargetsWidget).
    weeklyTargets: {
      liftsTarget: settings.daysPerWeek,
    },
  };
}

/** Small id helper. Uses crypto.randomUUID when available, else a seed string. */
function makeId(seed: number): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `prog_${crypto.randomUUID()}`;
  }
  return `prog_${seed}`;
}
