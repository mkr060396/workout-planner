"use client";

// ---------------------------------------------------------------------------
// The main screen once a program exists: a header (summary + targets +
// regenerate) and a responsive grid of the seven day cards, Mon–Sun.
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

export function WeeklyView({ program }: { program: Program }) {
  const [regenOpen, setRegenOpen] = useState(false);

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
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Your training week</h1>
          <p className="mt-1 text-sm text-neutral-500">{summary}</p>
        </div>
        <button
          onClick={() => setRegenOpen(true)}
          className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          ↻ Regenerate
        </button>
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
