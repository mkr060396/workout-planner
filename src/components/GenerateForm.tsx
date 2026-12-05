"use client";

// ---------------------------------------------------------------------------
// The "Generate your week" form.
//
// Used in two places:
//  1. Empty state (inline) — first-run CTA.
//  2. Regenerate (inside a Modal) — where we show a warning because submitting
//     REPLACES the current program.
//
// It collects the four generator inputs, validates that all are chosen, and
// calls the store's `generate` action. The submit button is disabled until the
// form is valid.
// ---------------------------------------------------------------------------

import { useState } from "react";

import { useProgramStore } from "@/store/useProgramStore";
import type {
  DaysPerWeek,
  Equipment,
  Experience,
  SplitStyle,
} from "@/lib/types";
import {
  DAYS_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  SPLIT_OPTIONS,
} from "@/lib/options";

interface GenerateFormProps {
  /** When true, show the "this replaces your week" warning + wording. */
  isRegenerate?: boolean;
  /** Called after a successful generate (e.g. to close the modal). */
  onDone?: () => void;
}

export function GenerateForm({ isRegenerate, onDone }: GenerateFormProps) {
  const generate = useProgramStore((s) => s.generate);

  // Local form state. We start each field undefined so the form is invalid
  // until the user has made every choice (satisfies input validation).
  const [days, setDays] = useState<DaysPerWeek | undefined>(undefined);
  const [experience, setExperience] = useState<Experience | undefined>(undefined);
  const [equipment, setEquipment] = useState<Equipment | undefined>(undefined);
  const [split, setSplit] = useState<SplitStyle | undefined>(undefined);

  const isValid =
    days !== undefined &&
    experience !== undefined &&
    equipment !== undefined &&
    split !== undefined;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    generate({
      daysPerWeek: days,
      experience,
      equipment,
      splitStyle: split,
    });
    onDone?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {isRegenerate && (
        <p className="rounded-lg bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
          ⚠️ This replaces your current week. Anything you&apos;ve added or
          checked off will be lost.
        </p>
      )}

      {/* Days per week */}
      <Field label="Days per week">
        <SegmentedGroup
          options={DAYS_OPTIONS.map((d) => ({ value: d, label: String(d) }))}
          value={days}
          onChange={setDays}
        />
      </Field>

      {/* Experience */}
      <Field label="Experience">
        <SegmentedGroup
          options={EXPERIENCE_OPTIONS}
          value={experience}
          onChange={setExperience}
        />
      </Field>

      {/* Equipment */}
      <Field label="Equipment">
        <SegmentedGroup
          options={EQUIPMENT_OPTIONS}
          value={equipment}
          onChange={setEquipment}
        />
      </Field>

      {/* Split style */}
      <Field label="Split style">
        <SegmentedGroup
          options={SPLIT_OPTIONS}
          value={split}
          onChange={setSplit}
        />
      </Field>

      <button
        type="submit"
        disabled={!isValid}
        className="w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isRegenerate ? "Replace my week" : "Generate my week"}
      </button>
    </form>
  );
}

// --- Small presentational helpers -------------------------------------------
// Exported so the quick-workout form (QuickWorkoutForm.tsx) uses the exact same
// controls. If a third form ever needs them, move them to their own file.

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline gap-2">
        <span className="text-sm font-medium">{label}</span>
        {hint && (
          <span className="text-xs text-neutral-500">{hint}</span>
        )}
      </div>
      {children}
    </div>
  );
}

/**
 * A row of mutually-exclusive pill buttons (a simple segmented control).
 * Generic over the value type so it works for numbers and string unions alike.
 */
export function SegmentedGroup<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={
              "rounded-lg border px-3 py-1.5 text-sm transition " +
              (selected
                ? "border-pink-600 bg-pink-600 text-white"
                : "border-slate-700 hover:border-slate-600")
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
