"use client";

// ---------------------------------------------------------------------------
// First-run / no-program screen: a friendly CTA with the generate form inline,
// plus a "Quick workout" button for people who just want to train today (it
// turns into "Resume quick workout" while one is unfinished).
// ---------------------------------------------------------------------------

import { useState } from "react";

import { GenerateForm } from "./GenerateForm";
import { Modal } from "./Modal";
import { QuickWorkoutForm } from "./QuickWorkoutForm";
import {
  selectCanResumeQuick,
  useProgramStore,
} from "@/store/useProgramStore";

export function EmptyState() {
  const [quickOpen, setQuickOpen] = useState(false);
  // Shared rule (from the store) for "Resume" vs "Quick workout".
  const canResumeQuick = useProgramStore(selectCanResumeQuick);
  const startWorkout = useProgramStore((s) => s.startWorkout);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold">Weekly Workout Planner</h1>
        <p className="mt-2 text-neutral-300">
        Skip the planning! Answer four questions and get a ready-to-follow week of lifts and runs</p>
      </div>
      <div className="rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-sm">
        <GenerateForm />

        {/* Secondary action, directly under "Generate my week". An outline
            style (not filled) keeps "Generate my week" the obvious main
            action; pink because it's still a strength workout. */}
        {/* Same slot does double duty: "Resume" while a quick workout is
            unfinished (e.g. after a reload mid-workout), otherwise opens the
            form for a new one. */}
        <button
          type="button"
          onClick={
            canResumeQuick
              ? () => startWorkout("quick")
              : () => setQuickOpen(true)
          }
          className="mt-3 w-full rounded-xl border border-pink-600 px-4 py-3 font-semibold text-pink-300 transition hover:bg-pink-950/40"
        >
          {canResumeQuick ? "▶ Resume quick workout" : "Quick workout"}
        </button>
      </div>

      {/* No `defaults` here: there's no week to copy settings from yet. */}
      <Modal
        open={quickOpen}
        title="Quick workout"
        onClose={() => setQuickOpen(false)}
      >
        <QuickWorkoutForm onDone={() => setQuickOpen(false)} />
      </Modal>
    </main>
  );
}
