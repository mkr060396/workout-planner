// ---------------------------------------------------------------------------
// Generator tests.
//
// The most important thing to prove: the generator produces a VALID, non-empty
// week for EVERY allowed input combination (Definition of Done #9), including
// the tricky bodyweight-only + Upper–Lower case. We brute-force all combos.
// ---------------------------------------------------------------------------

import { describe, expect, it } from "vitest";
import { generateProgram, generateSession } from "./generator";
import { getExerciseById, isAvailable } from "./exercises";
import type {
  DaysPerWeek,
  Equipment,
  Experience,
  LiftFocus,
  ProgramSettings,
  SplitStyle,
} from "./types";

// Every allowed value for each setting.
const DAYS: DaysPerWeek[] = [2, 3, 4, 5, 6];
const EXPERIENCES: Experience[] = ["beginner", "intermediate", "advanced"];
const EQUIPMENTS: Equipment[] = [
  "full-gym",
  "dumbbells",
  "bodyweight",
  "kettlebell",
];
const SPLITS: SplitStyle[] = ["full-body", "upper-lower"];

/** Cartesian product of all settings → every valid input combination. */
function allCombinations(): ProgramSettings[] {
  const combos: ProgramSettings[] = [];
  for (const daysPerWeek of DAYS)
    for (const experience of EXPERIENCES)
      for (const equipment of EQUIPMENTS)
        for (const splitStyle of SPLITS)
          combos.push({ daysPerWeek, experience, equipment, splitStyle });
  return combos;
}

describe("generateProgram — robustness across all inputs", () => {
  const combos = allCombinations();

  it("covers 120 input combinations", () => {
    expect(combos.length).toBe(5 * 3 * 4 * 2);
  });

  for (const settings of combos) {
    const label = `${settings.daysPerWeek}d / ${settings.experience} / ${settings.equipment} / ${settings.splitStyle}`;

    it(`produces a valid week for ${label}`, () => {
      const program = generateProgram(settings, 1);

      // Always 7 days, Mon–Sun.
      expect(program.days).toHaveLength(7);

      // Exactly `daysPerWeek` lift days.
      const liftDays = program.days.filter((d) => d.liftSession);
      expect(liftDays).toHaveLength(settings.daysPerWeek);

      for (const day of liftDays) {
        const session = day.liftSession!;
        // Non-empty session.
        expect(session.exercises.length).toBeGreaterThan(0);

        for (const inst of session.exercises) {
          // Every scheduled exercise exists in the library…
          const libEx = getExerciseById(inst.exerciseId);
          expect(libEx).toBeDefined();
          // …and is actually available for the chosen equipment (Rule 3/6).
          expect(isAvailable(libEx!, settings.equipment)).toBe(true);
          // Sets/reps are populated.
          expect(inst.sets).toBeGreaterThan(0);
          expect(inst.reps).toBeTruthy();
        }

        // No duplicate exercises within a single day.
        const ids = session.exercises.map((e) => e.exerciseId);
        expect(new Set(ids).size).toBe(ids.length);
      }
    });
  }
});

describe("generateProgram — split assignment (Rule 2)", () => {
  it("full-body: every lift day has focus 'full'", () => {
    const program = generateProgram({
      daysPerWeek: 4,
      experience: "intermediate",
      equipment: "full-gym",
      splitStyle: "full-body",
    });
    const focuses = program.days
      .filter((d) => d.liftSession)
      .map((d) => d.liftSession!.focus);
    expect(focuses).toEqual(["full", "full", "full", "full"]);
  });

  it("upper-lower: alternates, odd count gets an extra upper", () => {
    const program = generateProgram({
      daysPerWeek: 3, // odd
      experience: "intermediate",
      equipment: "full-gym",
      splitStyle: "upper-lower",
    });
    const focuses = program.days
      .filter((d) => d.liftSession)
      .map((d) => d.liftSession!.focus);
    // upper, lower, upper → two uppers, one lower
    expect(focuses).toEqual(["upper", "lower", "upper"]);
  });
});

describe("generateProgram — lift-day placement (Rule 1)", () => {
  it("spreads 3 days to Mon/Wed/Fri", () => {
    const program = generateProgram({
      daysPerWeek: 3,
      experience: "beginner",
      equipment: "full-gym",
      splitStyle: "full-body",
    });
    const liftWeekdays = program.days
      .filter((d) => d.liftSession)
      .map((d) => d.weekday);
    expect(liftWeekdays).toEqual(["mon", "wed", "fri"]);
  });
});

describe("generateProgram — exercise count by experience (Rule 4)", () => {
  const base = {
    daysPerWeek: 3 as DaysPerWeek,
    equipment: "full-gym" as Equipment,
    splitStyle: "full-body" as SplitStyle,
  };

  it("beginner ~4 per day", () => {
    const p = generateProgram({ ...base, experience: "beginner" });
    expect(p.days.find((d) => d.liftSession)!.liftSession!.exercises).toHaveLength(4);
  });

  it("advanced ~6 per day", () => {
    const p = generateProgram({ ...base, experience: "advanced" });
    expect(p.days.find((d) => d.liftSession)!.liftSession!.exercises).toHaveLength(6);
  });
});

describe("generateProgram — kettlebell", () => {
  it("only schedules kettlebell/bodyweight moves for a KB week", () => {
    const p = generateProgram({
      daysPerWeek: 4,
      experience: "intermediate",
      equipment: "kettlebell",
      splitStyle: "full-body",
    });
    for (const day of p.days.filter((d) => d.liftSession)) {
      for (const inst of day.liftSession!.exercises) {
        const lib = getExerciseById(inst.exerciseId)!;
        // Every move must be usable with just a kettlebell (or bodyweight).
        const tags = lib.equipment;
        expect(
          tags.includes("kettlebell") || tags.includes("bodyweight"),
        ).toBe(true);
      }
    }
  });

  it("gives ballistic swings a high-rep scheme, not a strength scheme", () => {
    // Force a week that surfaces swings, then check any swing's reps.
    const p = generateProgram({
      daysPerWeek: 6,
      experience: "advanced",
      equipment: "kettlebell",
      splitStyle: "full-body",
    });
    const swings = p.days
      .flatMap((d) => d.liftSession?.exercises ?? [])
      .filter((e) => e.exerciseId.includes("swing"));
    // With 6 full-body days there should be at least one swing.
    expect(swings.length).toBeGreaterThan(0);
    for (const s of swings) {
      expect(s.reps).toBe("15–20"); // ballistic, not "5–8"
    }
  });
});

describe("generateProgram — glute focus", () => {
  // Every full-body day should now include a glute-category move (the slot that
  // replaced the old arms accessory), across equipment tiers — including
  // bodyweight and kettlebell, which must fall back to bodyweight glute work.
  const tiers: Equipment[] = ["full-gym", "dumbbells", "bodyweight", "kettlebell"];

  for (const equipment of tiers) {
    it(`puts a glute move on every full-body day (${equipment})`, () => {
      const p = generateProgram(
        {
          daysPerWeek: 3,
          experience: "intermediate", // 5 exercises → reaches the 5th (glute) slot
          equipment,
          splitStyle: "full-body",
        },
        1,
      );
      for (const day of p.days.filter((d) => d.liftSession)) {
        const hasGlute = day.liftSession!.exercises.some(
          (e) => e.category === "glute",
        );
        expect(hasGlute).toBe(true);
      }
    });
  }

  it("puts a glute move on the Upper–Lower 'lower' day", () => {
    const p = generateProgram(
      {
        daysPerWeek: 4, // upper, lower, upper, lower
        experience: "intermediate",
        equipment: "full-gym",
        splitStyle: "upper-lower",
      },
      1,
    );
    const lowerDays = p.days.filter((d) => d.liftSession?.focus === "lower");
    expect(lowerDays.length).toBeGreaterThan(0);
    for (const day of lowerDays) {
      const hasGlute = day.liftSession!.exercises.some(
        (e) => e.category === "glute",
      );
      expect(hasGlute).toBe(true);
    }
  });
});

describe("generateProgram — seed behaviour", () => {
  const settings: ProgramSettings = {
    daysPerWeek: 4,
    experience: "intermediate",
    equipment: "full-gym",
    splitStyle: "full-body",
  };

  it("is deterministic for the same seed", () => {
    const a = generateProgram(settings, 42);
    const b = generateProgram(settings, 42);
    expect(exerciseIds(a)).toEqual(exerciseIds(b));
  });

  it("varies the picks for a different seed", () => {
    const a = generateProgram(settings, 1);
    const b = generateProgram(settings, 2);
    // Not asserting *every* pick differs, just that the week isn't identical.
    expect(exerciseIds(a)).not.toEqual(exerciseIds(b));
  });
});

// ---------------------------------------------------------------------------
// generateSession: the standalone "quick workout" (feature 2).
//
// Same idea as the week tests above: brute-force EVERY input combination
// (3 focuses × 3 experiences × 4 equipment = 36) and check each session is
// valid. If someone later adds an exercise or changes a slot and a combo breaks,
// this tells them exactly which one.
// ---------------------------------------------------------------------------

const FOCUSES: LiftFocus[] = ["full", "upper", "lower"];

/** Exercises per session by experience; mirrors EXERCISE_COUNT in generator.ts. */
const EXPECTED_COUNT: Record<Experience, number> = {
  beginner: 4,
  intermediate: 5,
  advanced: 6,
};

describe("generateSession — robustness across all inputs", () => {
  const combos: { focus: LiftFocus; experience: Experience; equipment: Equipment }[] = [];
  for (const focus of FOCUSES)
    for (const experience of EXPERIENCES)
      for (const equipment of EQUIPMENTS)
        combos.push({ focus, experience, equipment });

  it("covers 36 input combinations", () => {
    expect(combos.length).toBe(3 * 3 * 4);
  });

  for (const { focus, experience, equipment } of combos) {
    it(`produces a valid session for ${focus} / ${experience} / ${equipment}`, () => {
      const session = generateSession(focus, { experience, equipment }, 1);

      // The session is what was asked for, and starts un-done.
      expect(session.focus).toBe(focus);
      expect(session.done).toBe(false);

      // Right number of exercises for the experience level. Stricter than the
      // week tests ("> 0"): a quick workout is the whole point, so a short
      // session would be a real bug.
      expect(session.exercises).toHaveLength(EXPECTED_COUNT[experience]);

      for (const inst of session.exercises) {
        // Exists in the library and is usable with the chosen equipment.
        const libEx = getExerciseById(inst.exerciseId);
        expect(libEx).toBeDefined();
        expect(isAvailable(libEx!, equipment)).toBe(true);
        // Sets/reps populated (they come from computeSetsReps()).
        expect(inst.sets).toBeGreaterThan(0);
        expect(inst.reps).toBeTruthy();
      }

      // No duplicate exercises in one session.
      const ids = session.exercises.map((e) => e.exerciseId);
      expect(new Set(ids).size).toBe(ids.length);
    });
  }
});

describe("generateSession — seed behaviour", () => {
  const settings = { experience: "intermediate", equipment: "full-gym" } as const;

  it("is deterministic for the same seed", () => {
    const a = generateSession("full", settings, 42);
    const b = generateSession("full", settings, 42);
    expect(a.exercises.map((e) => e.exerciseId)).toEqual(
      b.exercises.map((e) => e.exerciseId),
    );
  });

  it("varies the picks for a different seed", () => {
    const a = generateSession("full", settings, 1);
    const b = generateSession("full", settings, 2);
    expect(a.exercises.map((e) => e.exerciseId)).not.toEqual(
      b.exercises.map((e) => e.exerciseId),
    );
  });
});

/** Flatten every exercise id in a program, for equality comparisons. */
function exerciseIds(program: ReturnType<typeof generateProgram>): string[] {
  return program.days
    .filter((d) => d.liftSession)
    .flatMap((d) => d.liftSession!.exercises.map((e) => e.exerciseId));
}
