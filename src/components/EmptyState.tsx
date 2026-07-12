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
        <p className="mt-2 text-neutral-500">
          Answer a few questions and we&apos;ll build your training week —
          strength sessions with exercises &amp; sets, ready for you to tweak
          and add runs to.
        </p>
      </div>
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <GenerateForm />
      </div>
    </main>
  );
}
