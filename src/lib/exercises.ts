// ---------------------------------------------------------------------------
// The exercise library — bundled, read-only seed data.
//
// Every `category` is covered across the equipment tiers so that filtering by
// the user's available equipment still leaves valid picks. In particular, EVERY
// category has at least one `bodyweight` option, so a bodyweight-only program
// can always be built without needing the generator's fallback (Rule 6).
// ---------------------------------------------------------------------------

import type {
  Equipment,
  EquipmentTag,
  Exercise,
  ExerciseCategory,
} from "./types";

/**
 * The seed library (~40 exercises). Ids are stable, human-readable slugs so
 * they survive across regenerations and are easy to debug.
 */
export const EXERCISES: Exercise[] = [
  // --- SQUAT (lower) --------------------------------------------------------
  {
    id: "back-squat",
    name: "Back Squat",
    category: "squat",
    muscleGroups: ["quads", "glutes"],
    equipment: ["barbell"],
    bodyRegion: "lower",
  },
  {
    id: "goblet-squat",
    name: "Goblet Squat",
    category: "squat",
    muscleGroups: ["quads", "glutes"],
    equipment: ["dumbbell", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "leg-press",
    name: "Leg Press",
    category: "squat",
    muscleGroups: ["quads", "glutes"],
    equipment: ["machine"],
    bodyRegion: "lower",
  },
  {
    id: "bodyweight-squat",
    name: "Bodyweight Squat",
    category: "squat",
    muscleGroups: ["quads", "glutes"],
    equipment: ["bodyweight"],
    bodyRegion: "lower",
  },

  // --- HINGE (lower) --------------------------------------------------------
  {
    id: "deadlift",
    name: "Deadlift",
    category: "hinge",
    muscleGroups: ["hamstrings", "glutes", "back"],
    equipment: ["barbell"],
    bodyRegion: "lower",
  },
  {
    id: "romanian-deadlift",
    name: "Romanian Deadlift",
    category: "hinge",
    muscleGroups: ["hamstrings", "glutes"],
    equipment: ["barbell", "dumbbell", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "hamstring-curl-machine",
    name: "Lying Hamstring Curl",
    category: "hinge",
    muscleGroups: ["hamstrings"],
    equipment: ["machine"],
    bodyRegion: "lower",
  },
  {
    id: "nordic-curl",
    name: "Nordic Hamstring Curl",
    category: "hinge",
    muscleGroups: ["hamstrings"],
    equipment: ["bodyweight"],
    bodyRegion: "lower",
  },

  // --- LUNGE (lower) --------------------------------------------------------
  {
    id: "walking-lunge",
    name: "Walking Lunge",
    category: "lunge",
    muscleGroups: ["quads", "glutes"],
    equipment: ["dumbbell", "bodyweight", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "bulgarian-split-squat",
    name: "Bulgarian Split Squat",
    category: "lunge",
    muscleGroups: ["quads", "glutes"],
    equipment: ["dumbbell", "bodyweight", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "reverse-lunge",
    name: "Reverse Lunge",
    category: "lunge",
    muscleGroups: ["quads", "glutes"],
    equipment: ["barbell", "dumbbell", "bodyweight", "kettlebell"],
    bodyRegion: "lower",
  },

  // --- GLUTE (lower) --------------------------------------------------------
  // Glute-dominant work. This whole category is new: the full-body day now
  // spends a slot here (replacing the old "arms" accessory) and the Upper–Lower
  // "lower" day gets a glute slot too, so legs/glutes are better represented.
  //
  // As with every category, there is at least one `bodyweight` option
  // (glute-bridge / single-leg-glute-bridge / frog-pump), so a bodyweight-only
  // program — and the kettlebell tier, which falls back to bodyweight — can
  // always fill the glute slot.
  {
    id: "barbell-hip-thrust",
    name: "Barbell Hip Thrust",
    category: "glute",
    muscleGroups: ["glutes", "hamstrings"],
    equipment: ["barbell"],
    bodyRegion: "lower",
  },
  {
    id: "db-hip-thrust",
    name: "Dumbbell Hip Thrust",
    category: "glute",
    muscleGroups: ["glutes", "hamstrings"],
    // Also loadable with a kettlebell held on the hips, so it covers the KB tier.
    equipment: ["dumbbell", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "machine-hip-thrust",
    name: "Machine Hip Thrust",
    category: "glute",
    muscleGroups: ["glutes", "hamstrings"],
    equipment: ["machine"],
    bodyRegion: "lower",
  },
  {
    id: "cable-kickback",
    name: "Cable Glute Kickback",
    category: "glute",
    muscleGroups: ["glutes"],
    equipment: ["machine"],
    bodyRegion: "lower",
  },
  {
    id: "glute-bridge",
    name: "Glute Bridge",
    category: "glute", // moved here from "hinge" — it's a glute-dominant move
    muscleGroups: ["glutes", "hamstrings"],
    equipment: ["bodyweight", "dumbbell", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "single-leg-glute-bridge",
    name: "Single-Leg Glute Bridge",
    category: "glute",
    muscleGroups: ["glutes", "hamstrings"],
    equipment: ["bodyweight"],
    bodyRegion: "lower",
  },
  {
    id: "frog-pump",
    name: "Frog Pump",
    category: "glute",
    muscleGroups: ["glutes"],
    equipment: ["bodyweight", "dumbbell"],
    bodyRegion: "lower",
  },

  // --- PUSH-H : horizontal push (upper) -------------------------------------
  {
    id: "bench-press",
    name: "Barbell Bench Press",
    category: "push-h",
    muscleGroups: ["chest", "triceps", "shoulders"],
    equipment: ["barbell"],
    bodyRegion: "upper",
  },
  {
    id: "db-bench-press",
    name: "Dumbbell Bench Press",
    category: "push-h",
    muscleGroups: ["chest", "triceps", "shoulders"],
    equipment: ["dumbbell"],
    bodyRegion: "upper",
  },
  {
    id: "chest-press-machine",
    name: "Machine Chest Press",
    category: "push-h",
    muscleGroups: ["chest", "triceps"],
    equipment: ["machine"],
    bodyRegion: "upper",
  },
  {
    id: "push-up",
    name: "Push-Up",
    category: "push-h",
    muscleGroups: ["chest", "triceps", "shoulders"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },

  // --- PUSH-V : vertical push (upper) ---------------------------------------
  {
    id: "overhead-press",
    name: "Overhead Press",
    category: "push-v",
    muscleGroups: ["shoulders", "triceps"],
    equipment: ["barbell", "dumbbell"],
    bodyRegion: "upper",
  },
  {
    id: "shoulder-press-machine",
    name: "Machine Shoulder Press",
    category: "push-v",
    muscleGroups: ["shoulders", "triceps"],
    equipment: ["machine"],
    bodyRegion: "upper",
  },
  {
    id: "pike-push-up",
    name: "Pike Push-Up",
    category: "push-v",
    muscleGroups: ["shoulders", "triceps"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },

  // --- PULL-H : horizontal pull (upper) -------------------------------------
  {
    id: "barbell-row",
    name: "Barbell Row",
    category: "pull-h",
    muscleGroups: ["back", "biceps"],
    equipment: ["barbell"],
    bodyRegion: "upper",
  },
  {
    id: "db-row",
    name: "Dumbbell Row",
    category: "pull-h",
    muscleGroups: ["back", "biceps"],
    equipment: ["dumbbell"],
    bodyRegion: "upper",
  },
  {
    id: "seated-cable-row",
    name: "Seated Cable Row",
    category: "pull-h",
    muscleGroups: ["back", "biceps"],
    equipment: ["machine"],
    bodyRegion: "upper",
  },
  {
    id: "inverted-row",
    name: "Inverted Row",
    category: "pull-h",
    muscleGroups: ["back", "biceps"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },

  // --- PULL-V : vertical pull (upper) ---------------------------------------
  {
    id: "pull-up",
    name: "Pull-Up",
    category: "pull-v",
    muscleGroups: ["back", "biceps"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },
  {
    id: "lat-pulldown",
    name: "Lat Pulldown",
    category: "pull-v",
    muscleGroups: ["back", "biceps"],
    equipment: ["machine"],
    bodyRegion: "upper",
  },
  {
    id: "chin-up",
    name: "Chin-Up",
    category: "pull-v",
    muscleGroups: ["back", "biceps"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },

  // --- CORE -----------------------------------------------------------------
  {
    id: "plank",
    name: "Plank",
    category: "core",
    muscleGroups: ["core"],
    equipment: ["bodyweight"],
    bodyRegion: "core",
  },
  {
    id: "hanging-leg-raise",
    name: "Hanging Leg Raise",
    category: "core",
    muscleGroups: ["core", "hip-flexors"],
    equipment: ["bodyweight"],
    bodyRegion: "core",
  },
  {
    id: "cable-crunch",
    name: "Cable Crunch",
    category: "core",
    muscleGroups: ["core"],
    equipment: ["machine"],
    bodyRegion: "core",
  },
  {
    id: "weighted-sit-up",
    name: "Weighted Sit-Up",
    category: "core",
    muscleGroups: ["core"],
    equipment: ["dumbbell", "bodyweight", "kettlebell"],
    bodyRegion: "core",
  },

  // --- CALF -----------------------------------------------------------------
  {
    id: "standing-calf-raise",
    name: "Standing Calf Raise",
    category: "calf",
    muscleGroups: ["calves"],
    equipment: ["barbell", "dumbbell", "bodyweight", "kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "calf-raise-machine",
    name: "Machine Calf Raise",
    category: "calf",
    muscleGroups: ["calves"],
    equipment: ["machine"],
    bodyRegion: "lower",
  },
  {
    id: "single-leg-calf-raise",
    name: "Single-Leg Calf Raise",
    category: "calf",
    muscleGroups: ["calves"],
    equipment: ["bodyweight"],
    bodyRegion: "lower",
  },

  // --- ARMS -----------------------------------------------------------------
  {
    id: "barbell-curl",
    name: "Barbell Curl",
    category: "arms",
    muscleGroups: ["biceps"],
    equipment: ["barbell"],
    bodyRegion: "upper",
  },
  {
    id: "db-curl",
    name: "Dumbbell Curl",
    category: "arms",
    muscleGroups: ["biceps"],
    equipment: ["dumbbell"],
    bodyRegion: "upper",
  },
  {
    id: "tricep-pushdown",
    name: "Tricep Pushdown",
    category: "arms",
    muscleGroups: ["triceps"],
    equipment: ["machine"],
    bodyRegion: "upper",
  },
  {
    id: "dips",
    name: "Dips",
    category: "arms",
    muscleGroups: ["triceps", "chest"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },
  {
    id: "diamond-push-up",
    name: "Diamond Push-Up",
    category: "arms",
    muscleGroups: ["triceps"],
    equipment: ["bodyweight"],
    bodyRegion: "upper",
  },

  // --- KETTLEBELL signature movements --------------------------------------
  // These are only reachable at the "kettlebell" equipment level. Ballistic and
  // grind moves carry a `loadType` so the generator gives them the right reps
  // (swings 15–20, snatches per side, get-ups low reps, carries in metres).
  {
    id: "kb-two-arm-swing",
    name: "Kettlebell Swing",
    category: "hinge",
    muscleGroups: ["glutes", "hamstrings", "back"],
    equipment: ["kettlebell"],
    bodyRegion: "lower",
    loadType: "swing",
  },
  {
    id: "kb-one-arm-swing",
    name: "One-Arm KB Swing",
    category: "hinge",
    muscleGroups: ["glutes", "hamstrings", "back"],
    equipment: ["kettlebell"],
    bodyRegion: "lower",
    loadType: "swing",
  },
  {
    id: "kb-clean",
    name: "Kettlebell Clean",
    category: "hinge",
    muscleGroups: ["glutes", "hamstrings", "shoulders"],
    equipment: ["kettlebell"],
    bodyRegion: "lower",
  },
  {
    id: "kb-snatch",
    name: "Kettlebell Snatch",
    category: "pull-v",
    muscleGroups: ["back", "shoulders", "glutes"],
    equipment: ["kettlebell"],
    bodyRegion: "upper",
    loadType: "snatch",
  },
  {
    id: "kb-high-pull",
    name: "Kettlebell High Pull",
    category: "pull-h",
    muscleGroups: ["back", "shoulders"],
    equipment: ["kettlebell"],
    bodyRegion: "upper",
  },
  {
    id: "kb-row",
    name: "Kettlebell Row",
    category: "pull-h",
    muscleGroups: ["back", "biceps"],
    equipment: ["kettlebell"],
    bodyRegion: "upper",
  },
  {
    id: "kb-strict-press",
    name: "KB Strict Press",
    category: "push-v",
    muscleGroups: ["shoulders", "triceps"],
    equipment: ["kettlebell"],
    bodyRegion: "upper",
  },
  {
    id: "kb-clean-and-press",
    name: "KB Clean & Press",
    category: "push-v",
    muscleGroups: ["shoulders", "triceps", "glutes"],
    equipment: ["kettlebell"],
    bodyRegion: "upper",
  },
  {
    id: "kb-floor-press",
    name: "KB Floor Press",
    category: "push-h",
    muscleGroups: ["chest", "triceps"],
    equipment: ["kettlebell"],
    bodyRegion: "upper",
  },
  {
    id: "kb-turkish-getup",
    name: "Turkish Get-Up",
    category: "core",
    muscleGroups: ["core", "shoulders", "full-body"],
    equipment: ["kettlebell"],
    bodyRegion: "core",
    loadType: "getup",
  },
  {
    id: "kb-windmill",
    name: "Kettlebell Windmill",
    category: "core",
    muscleGroups: ["core", "obliques", "shoulders"],
    equipment: ["kettlebell"],
    bodyRegion: "core",
  },
  {
    id: "kb-farmers-carry",
    name: "Farmer's Carry",
    category: "core",
    muscleGroups: ["core", "grip", "traps"],
    equipment: ["kettlebell"],
    bodyRegion: "core",
    loadType: "carry",
  },
];

// ---------------------------------------------------------------------------
// Helper selectors
// ---------------------------------------------------------------------------

/**
 * Which equipment *tags* are usable given the user's chosen equipment level.
 * Higher tiers include everything below them (a full gym can do bodyweight too).
 */
export const EQUIPMENT_TIERS: Record<Equipment, EquipmentTag[]> = {
  "full-gym": ["barbell", "dumbbell", "machine", "bodyweight"],
  dumbbells: ["dumbbell", "bodyweight"],
  bodyweight: ["bodyweight"],
  // Kettlebell is its own tier: KB moves + bodyweight fillers. Note it does NOT
  // include "dumbbell"/"barbell", so full-gym/dumbbell weeks are unaffected by
  // the "kettlebell" tags we add to some shared movements below.
  kettlebell: ["kettlebell", "bodyweight"],
};

/** True if an exercise can be performed with the given equipment level. */
export function isAvailable(exercise: Exercise, equipment: Equipment): boolean {
  const allowed = EQUIPMENT_TIERS[equipment];
  // Available if ANY of its equipment tags is in the allowed set.
  return exercise.equipment.some((tag) => allowed.includes(tag));
}

/** All library exercises usable at the given equipment level. */
export function availableExercises(equipment: Equipment): Exercise[] {
  return EXERCISES.filter((ex) => isAvailable(ex, equipment));
}

/** Available exercises in a specific category (used by the generator). */
export function exercisesInCategory(
  category: ExerciseCategory,
  equipment: Equipment,
): Exercise[] {
  return availableExercises(equipment).filter((ex) => ex.category === category);
}

/** Look up a single exercise by id (used by the "swap" editor). */
export function getExerciseById(id: string): Exercise | undefined {
  return EXERCISES.find((ex) => ex.id === id);
}
