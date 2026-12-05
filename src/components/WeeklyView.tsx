"use client";

// ---------------------------------------------------------------------------
// The main screen once a program exists: a header (summary + quick workout +
// regenerate), targets, and a responsive grid of the seven day cards, Mon–Sun.
// ---------------------------------------------------------------------------

import { useState } from "react";

import type { Program } from "@/lib/types";
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  SPLIT_OPTIONS,
} from "@/lib/options";
import { DayCard } from "./DayCard";
import { TargetsWidget } from "./TargetsWidget";
import { Modal } from "./Modal";
import { GenerateForm } from "./GenerateForm";
import { QuickWorkoutForm } from "./QuickWorkoutForm";
import {
  selectCanResumeQuick,
  useProgramStore,
} from "@/store/useProgramStore";

export function WeeklyView({ program }: { program: Program }) {
  const [regenOpen, setRegenOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  // Shared rule (from the store) for "Resume" vs "Quick workout".
  const canResumeQuick = useProgramStore(selectCanResumeQuick);
  const startWorkout = useProgramStore((s) => s.startWorkout);

  // Build a short human summary of the settings for the header.
  const { settings } = program;
  const summary = [
    `${settings.daysPerWeek} days`,
    labelFor(EXPERIENCE_OPTIONS, settings.experience),
    labelFor(EQUIPMENT_OPTIONS, settings.equipment),
    labelFor(SPLIT_OPTIONS, settings.splitStyle),
  ].join(" · ");

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      {/* Header */}
      <header className="mb-6 flex flex-col items-start">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">My training week</h1>
          <p className="mt-1 text-xs text-neutral-400 max-w-55">{summary}</p>
        </div>
        {/* Header actions, stacked under the title. `flex-wrap` lets them
            drop to a second row on a narrow phone instead of overflowing. */}
        <div className="flex flex-wrap gap-2">
          {/* ONE slot, two jobs: while a quick workout is unfinished it
              resumes that one; otherwise it opens the form for a new one.
              Pink = strength (it starts a lift session). */}
          <button
            onClick={
              canResumeQuick
                ? () => startWorkout("quick")
                : () => setQuickOpen(true)
            }
            className="whitespace-nowrap rounded-xl bg-pink-600 px-2 py-2 text-sm font-medium text-white hover:bg-pink-700"
          >
            {canResumeQuick ? "▶ Resume quick workout" : "Quick workout"}
          </button>
          <button
            onClick={() => setRegenOpen(true)}
            className="whitespace-nowrap rounded-xl border border-dashed border-slate-400 bg-slate-900 px-2 py-2 text-sm font-medium hover:bg-slate-800 text-neutral-300"
          >
            ↻ Regenerate
          </button>
        </div>
      </header>

      {/* Targets + progress */}
      <section className="mb-8">
        <TargetsWidget program={program} />
      </section>

      {/* The week */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {program.days.map((day) => (
          <DayCard
            key={day.weekday}
            day={day}
            equipment={settings.equipment}
          />
        ))}
      </section>

      {/* Regenerate modal (form shows a "this replaces your week" warning) */}
      <Modal
        open={regenOpen}
        title="Regenerate week"
        onClose={() => setRegenOpen(false)}
      >
        <GenerateForm isRegenerate onDone={() => setRegenOpen(false)} />
      </Modal>

      {/* Quick-workout modal. Pre-fills experience + equipment from the week,
          so usually you only pick a focus. Submitting closes this modal and
          the guided workout (mounted in page.tsx) takes over the screen. */}
      <Modal
        open={quickOpen}
        title="Quick workout"
        onClose={() => setQuickOpen(false)}
      >
        <QuickWorkoutForm
          defaults={{
            experience: settings.experience,
            equipment: settings.equipment,
          }}
          onDone={() => setQuickOpen(false)}
        />
      </Modal>
    </main>
  );
}

/** Look up the display label for a value in an options list. */
function labelFor<T extends string>(
  options: { value: T; label: string }[],
  value: T,
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
