// ---------------------------------------------------------------------------
// Domain types for the Weekly Workout Planner.
//
// These describe the *shape* of our data. Keeping them in one framework-agnostic
// file means the generator, the store, and the UI all agree on the same model —
// and the pure generator can be reused later (e.g. a React Native version)
// without dragging any React/Next types along.
// ---------------------------------------------------------------------------

/** The seven weekdays, Monday-first (matches the weekly view order). */
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export const WEEKDAYS: Weekday[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
];

/** Human-friendly labels for each weekday, used in the UI. */
export const WEEKDAY_LABELS: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

// --- Generator inputs -------------------------------------------------------

/** How many strength days per week. Runs are added on top, not counted here. */
export type DaysPerWeek = 2 | 3 | 4 | 5 | 6;

export type Experience = "beginner" | "intermediate" | "advanced";

export type Equipment =
  | "full-gym"
  | "dumbbells"
  | "bodyweight"
  | "kettlebell";

export type SplitStyle = "full-body" | "upper-lower";

/** The answers the user gives in the generate form. */
export interface ProgramSettings {
  daysPerWeek: DaysPerWeek;
  experience: Experience;
  equipment: Equipment;
  splitStyle: SplitStyle;
}

// --- Exercise library -------------------------------------------------------

/**
 * A movement "category". A generated day is built by asking for one exercise
 * from each of several categories (e.g. a lower day wants a squat + a hinge…).
 */
export type ExerciseCategory =
  | "squat"
  | "hinge"
  | "lunge"
  | "glute" // glute-dominant work (hip thrusts, bridges, kickbacks)
  | "push-h" // horizontal push (bench, push-up)
  | "push-v" // vertical push (overhead press)
  | "pull-h" // horizontal pull (row)
  | "pull-v" // vertical pull (pull-up, pulldown)
  | "core"
  | "calf"
  | "arms";

/** Which body region a movement trains — used to filter by split focus. */
export type BodyRegion = "upper" | "lower" | "core";

/**
 * The equipment tiers a movement can use. We tag each exercise with every tier
 * it *could* be performed with, so filtering by the user's available equipment
 * still leaves valid choices.
 */
export type EquipmentTag =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "bodyweight"
  | "kettlebell";

/**
 * How a movement is loaded/programmed. This drives the sets/reps the generator
 * assigns — kettlebell ballistics want very different schemes from a barbell
 * strength lift.
 *  - "standard"  → normal strength scheme (varies by experience). The default.
 *  - "swing"     → ballistic, high reps (e.g. 5 × 15–20).
 *  - "snatch"    → ballistic overhead, moderate reps per side.
 *  - "getup"     → slow "grind", low reps per side (e.g. Turkish get-up).
 *  - "carry"     → loaded carry, programmed as distance (e.g. 30–40 m).
 */
export type LoadType = "standard" | "swing" | "snatch" | "getup" | "carry";

/** A library entry: read-only seed data bundled with the app. */
export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscleGroups: string[];
  equipment: EquipmentTag[];
  bodyRegion: BodyRegion;
  /** Optional — omitted means "standard". Drives the sets/reps scheme. */
  loadType?: LoadType;
}

// --- The generated program --------------------------------------------------

/** Whether a lift day trains everything, the upper body, or the lower body. */
export type LiftFocus = "full" | "upper" | "lower";

/** One exercise as it appears *in a plan* (a snapshot, not the library entry). */
export interface ExerciseInstance {
  exerciseId: string;
  /** Denormalized name so the UI never has to look back into the library. */
  name: string;
  category: ExerciseCategory;
  sets: number;
  /** Reps can be a range like "8–10", so we store it as a string. */
  reps: string;
  done?: boolean; // optional; session-level `done` is enough for the week view
  /**
   * How many of `sets` are completed during a guided workout (0..sets).
   * Absent/undefined means "none done yet" — the active-workout view treats
   * `undefined` as 0, so older persisted programs (saved before this feature)
   * still load fine. Persisted, so a half-finished workout can be resumed.
   */
  setsDone?: number;
}

export interface LiftSession {
  focus: LiftFocus;
  exercises: ExerciseInstance[];
  done: boolean;
}

export type RunType = "easy" | "tempo" | "intervals" | "long";

export const RUN_TYPE_LABELS: Record<RunType, string> = {
  easy: "Easy",
  tempo: "Tempo",
  intervals: "Intervals",
  long: "Long",
};

export interface Run {
  id: string;
  type: RunType;
  distanceKm: number;
  note?: string;
  done: boolean;
}

/** One calendar day. No liftSession + no runs => rendered as "rest". */
export interface Day {
  weekday: Weekday;
  liftSession?: LiftSession;
  runs: Run[];
}

export interface WeeklyTargets {
  liftsTarget: number;
  // Note: there is no stored km target. The running target is *derived* from
  // the runs the user has added to the week (sum of their distances), so the
  // goal always matches whatever they've actually planned. See TargetsWidget.
}

/** The single active program. Everything the app persists lives in here. */
export interface Program {
  id: string;
  createdAt: string; // ISO timestamp
  settings: ProgramSettings;
  days: Day[]; // always 7, Mon–Sun
  weeklyTargets: WeeklyTargets;
}
