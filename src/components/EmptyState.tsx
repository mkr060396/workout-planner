"use client";

// ---------------------------------------------------------------------------
// First-run / no-program screen: a friendly CTA with the generate form inline.
// ---------------------------------------------------------------------------

import { GenerateForm } from "./GenerateForm";

export function EmptyState() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold">Weekly Workout Planner</h1>
        <p className="mt-2 text-neutral-300">
        Skip the planning! Answer four questions and get a ready-to-follow week of lifts and runs</p>
      </div>
      <div className="rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-sm">
        <GenerateForm />
      </div>
    </main>
  );
}
