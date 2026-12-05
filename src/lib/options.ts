// ---------------------------------------------------------------------------
// UI option lists + display labels, kept next to the domain types so forms and
// dropdowns stay in sync with what the generator actually accepts.
// ---------------------------------------------------------------------------

import type {
  DaysPerWeek,
  Equipment,
  Experience,
  LiftFocus,
  RunType,
  SplitStyle,
} from "./types";

export const DAYS_OPTIONS: DaysPerWeek[] = [2, 3, 4, 5, 6];

export const EXPERIENCE_OPTIONS: { value: Experience; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const EQUIPMENT_OPTIONS: { value: Equipment; label: string }[] = [
  { value: "full-gym", label: "Full gym" },
  { value: "dumbbells", label: "Dumbbells only" },
  { value: "bodyweight", label: "Bodyweight" },
  { value: "kettlebell", label: "Kettlebell" },
];

export const SPLIT_OPTIONS: { value: SplitStyle; label: string }[] = [
  { value: "full-body", label: "Full-body" },
  { value: "upper-lower", label: "Upper–Lower" },
];

export const RUN_TYPE_OPTIONS: { value: RunType; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "tempo", label: "Tempo" },
  { value: "intervals", label: "Intervals" },
  { value: "long", label: "Long" },
];

/** Human labels for the focus badge shown on a lift day. */
export const FOCUS_LABELS = {
  full: "Full-body",
  upper: "Upper",
  lower: "Lower",
} as const;

/**
 * Focus choices for the quick-workout form. Built FROM `FOCUS_LABELS` so the
 * form and the badge can never disagree on a label.
 * `Object.entries` loses the key types (it returns plain strings), hence the
 * cast back to `LiftFocus`.
 */
export const FOCUS_OPTIONS: { value: LiftFocus; label: string }[] = (
  Object.entries(FOCUS_LABELS) as [LiftFocus, string][]
).map(([value, label]) => ({ value, label }));
