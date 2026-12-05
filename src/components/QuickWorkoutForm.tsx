"use client";

// ---------------------------------------------------------------------------
// The "Quick workout" form (feature 2).
//
// Three questions (focus, experience, equipment) → one generated strength
// session that opens straight in the guided ActiveWorkout view. It NEVER
// touches the week: the store keeps the session in its own `quickWorkout`
// slot.
//
// Used in two places, both inside a Modal:
//  1. Week view header, next to Regenerate. Experience + equipment are
//     pre-filled from the week's settings, so it's usually just "pick a focus,
//     go".
//  2. Landing page (empty state), under "Generate my week". No defaults there,
//     because there's no week to copy from.
// ---------------------------------------------------------------------------

import { useState } from "react";

import { useProgramStore } from "@/store/useProgramStore";
import type { SessionSettings } from "@/lib/generator";
import type { Equipment, Experience, LiftFocus } from "@/lib/types";
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  FOCUS_OPTIONS,
} from "@/lib/options";
import { Field, SegmentedGroup } from "./GenerateForm";

interface QuickWorkoutFormProps {
  /** Optional starting values, e.g. the current week's experience/equipment. */
  defaults?: SessionSettings;
  /** Called after starting the workout (e.g. to close the modal). */
  onDone?: () => void;
}

export function QuickWorkoutForm({ defaults, onDone }: QuickWorkoutFormProps) {
  const startQuickWorkout = useProgramStore((s) => s.startQuickWorkout);

  // Focus always starts empty: it's the one real question ("what do I want to
  // train today?"). The other two start from `defaults` when we have them.
  // `useState`'s initial value is only read on the FIRST render, which is fine
  // here because the modal unmounts the form when it closes, so each open
  // starts fresh.
  const [focus, setFocus] = useState<LiftFocus | undefined>(undefined);
  const [experience, setExperience] = useState<Experience | undefined>(
    defaults?.experience,
  );
  const [equipment, setEquipment] = useState<Equipment | undefined>(
    defaults?.equipment,
  );

  const isValid =
    focus !== undefined && experience !== undefined && equipment !== undefined;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    // One store action does it all: generate + save + open the guided view.
    startQuickWorkout(focus, { experience, equipment });
    onDone?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <p className="text-sm text-neutral-300">
        One session for today. Your week stays exactly as it is.
      </p>

      <Field label="Focus">
        <SegmentedGroup options={FOCUS_OPTIONS} value={focus} onChange={setFocus} />
      </Field>

      <Field label="Experience">
        <SegmentedGroup
          options={EXPERIENCE_OPTIONS}
          value={experience}
          onChange={setExperience}
        />
      </Field>

      <Field label="Equipment">
        <SegmentedGroup
          options={EQUIPMENT_OPTIONS}
          value={equipment}
          onChange={setEquipment}
        />
      </Field>

      {/* Pink = strength, per the app-wide colour rule. */}
      <button
        type="submit"
        disabled={!isValid}
        className="w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Start workout
      </button>
    </form>
  );
}
