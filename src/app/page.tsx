"use client";

// ---------------------------------------------------------------------------
// The app entry screen.
//
// This is a CLIENT component because everything hangs off the Zustand store,
// which reads localStorage — and localStorage doesn't exist during Next.js's
// server render.
//
// The HYDRATION GATE:
//   On the server (and the very first client render) the store hasn't loaded
//   from localStorage yet, so `program` is null. If we rendered real data now,
//   the server HTML and the client HTML would disagree → a hydration mismatch
//   warning. To avoid it we render a neutral placeholder until `hasHydrated`
//   flips true (set by the store's `onRehydrateStorage`), THEN show the real UI.
// ---------------------------------------------------------------------------

import { useProgramStore } from "@/store/useProgramStore";
import { EmptyState } from "@/components/EmptyState";
import { WeeklyView } from "@/components/WeeklyView";
import { ActiveWorkout } from "@/components/ActiveWorkout";

export default function Home() {
  const hasHydrated = useProgramStore((s) => s.hasHydrated);
  const program = useProgramStore((s) => s.program);

  // Neutral placeholder while the store rehydrates (avoids SSR mismatch).
  if (!hasHydrated) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="animate-pulse text-neutral-400">Loading your week…</p>
      </main>
    );
  }

  // No program yet → the generate CTA. Otherwise → the weekly view.
  //
  // <ActiveWorkout /> is the full-screen guided workout. It renders itself only
  // when a workout is active (driven by the store), so it's safe to mount
  // unconditionally. It lives HERE rather than inside WeeklyView so a quick
  // workout can also be started from the empty state, when there's no week.
  // The `<>…</>` is a Fragment: it groups two elements without adding a DOM node.
  return (
    <>
      {program ? <WeeklyView program={program} /> : <EmptyState />}
      <ActiveWorkout />
    </>
  );
}
