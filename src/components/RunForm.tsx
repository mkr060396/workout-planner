"use client";

// ---------------------------------------------------------------------------
// Add / edit a run. Rendered inside a Modal.
//
// - `existing` present  → edit mode (prefilled, calls updateRun).
// - `existing` absent    → add mode (calls addRun).
// Distance must be > 0 to submit.
// ---------------------------------------------------------------------------

import { useState } from "react";

import { useProgramStore } from "@/store/useProgramStore";
import type { Run, RunType, Weekday } from "@/lib/types";
import { RUN_TYPE_OPTIONS } from "@/lib/options";

interface RunFormProps {
  weekday: Weekday;
  existing?: Run;
  onDone: () => void;
}

export function RunForm({ weekday, existing, onDone }: RunFormProps) {
  const addRun = useProgramStore((s) => s.addRun);
  const updateRun = useProgramStore((s) => s.updateRun);

  const [type, setType] = useState<RunType>(existing?.type ?? "easy");
  // Keep distance as a string so the input can be empty while typing.
  const [distance, setDistance] = useState<string>(
    existing ? String(existing.distanceKm) : "",
  );
  const [note, setNote] = useState<string>(existing?.note ?? "");

  const distanceKm = Number(distance);
  const isValid = distance !== "" && distanceKm > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    if (existing) {
      updateRun(weekday, existing.id, { type, distanceKm, note });
    } else {
      addRun(weekday, { type, distanceKm, note });
    }
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Type */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Type</label>
        <div className="flex flex-wrap gap-2">
          {RUN_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setType(opt.value)}
              className={
                "rounded-lg border px-3 py-1.5 text-sm transition " +
                (type === opt.value
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-700 hover:border-slate-600")
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Distance */}
      <div>
        <label htmlFor="run-distance" className="mb-1.5 block text-sm font-medium">
          Distance (km)
        </label>
        <input
          id="run-distance"
          type="number"
          min={0}
          step={0.1}
          value={distance}
          onChange={(e) => setDistance(e.target.value)}
          placeholder="e.g. 5"
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2"
          autoFocus
        />
      </div>

      <button
        type="submit"
        disabled={!isValid}
        className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {existing ? "Save run" : "Add run"}
      </button>
    </form>
  );
}
