# Verify: Feature 2, single-day workout generation

Date: 2026-12-05 · Branch: `feat/single-day-generation` (changes uncommitted)
Round 2, after the fixes from round 1 (spec step 4b).

**Verdict: ✅ all checks green, no must-fix or should-fix.** Two done-criteria still
need the manual check below, then `/finish`.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit` | ✅ clean |
| `npm run lint` | ✅ 0 errors · 1 warning (`setNote` unused in `RunForm.tsx`, already on master) |
| `npm test` | ✅ 197 passed (was 145 on master) |
| `npm run build` | ✅ green |

## Done-criteria

1. ✅ **`generateSession` exported, generator pure.** `src/lib/generator.ts`: a
   wrapper around `buildSession`. No new imports.
2. ✅ **Valid session for all 36 combos and seed behaviour.** `generator.test.ts`:
   "generateSession — robustness across all inputs" (36 tests) and
   "generateSession — seed behaviour" (2 tests).
3. ⚠️ **Form from week view and empty state, doesn't modify `program`.**
   - The store side is covered by "startQuickWorkout … leaving the week untouched"
     (identity check), "works with no week at all", and "progress on a week day doesn't
     leak into the quick workout".
   - The two entry points need a manual check (1, 3).
4. ⚠️ **Opens in `ActiveWorkout` with sets, undo, restart, completion, plus resume and
   end.**
   - The store side is covered by the `completeSet('quick')`,
     `undoSet / resetSessionProgress`, `discardQuickWorkout` and `selectCanResumeQuick`
     tests.
   - The UI needs a manual check (1–4).
5. ✅ **Old localStorage data loads.** Test "loads data saved before this feature
   (no quickWorkout key) as null".
6. ✅ **All checks green** (table above).

## Reviewer findings (round 2)

Both round-1 issues are confirmed fixed: the must-fix (no way to resume) and the
should-fix (scroll lock).

### Must fix
None.

### Should fix
None.

### Nits: ✅ all fixed after round 2
After the fixes: 199 tests, tsc, lint and build all green. Restart now clears the
prompt, Escape cancels the prompt first, the dead classes are gone, and both tests
were added.
- **Stale confirm prompt after Restart** (`ActiveWorkout.tsx`).
  - If you finish the last set while "End this workout?" is showing, then tap Restart
    on the completion screen, the prompt is still up.
  - Harmless: "Keep going" dismisses it.
  - **Fix:** `setConfirmingEnd(false)` in `onRestart`.
- **Escape during the confirm closes the whole overlay** instead of just cancelling
  the prompt.
  - No data is lost.
  - **Optional:** make Escape cancel the prompt first.
- **Leftover classes:** `flex-nowrap` and `justify-between` on the `flex-col` week
  header do nothing.
- **Two small tests missing:**
  - Restarting a completed quick workout makes `selectCanResumeQuick` true again.
  - `discardQuickWorkout()` with nothing saved is a no-op.

### Checked and OK
- **Resume:** works from both entry points.
- **Scroll lock:** gated on `isOpen`, and restored after a discard.
- **Discard flows:**
  - Discard while confirming, and Escape/✕ while confirming, are both safe.
  - Finish on a completed quick workout swaps the button back to "Quick workout".
- **End workout:** quick-only.
- **Selector:** returns a boolean, so components only re-render when it flips.
- **Project rules:** generator pure, store-only mutations, persisted shape
  back-compatible, `activeWorkout` not persisted.
- **Colours:** pink for strength. Amber for the confirm matches the existing warning
  style.
- **Hydration gate:** intact.
- **`devIndicators: false`:** dev-only.
- **Tests:** none weakened.

## Manual test list

1. **Week view:** Quick workout → pick a focus → log a few sets → close with ✕. The
   button should now say "▶ Resume quick workout", and the week cards should be
   unchanged.
2. **Persistence:** **reload the page** → tap "▶ Resume quick workout". It should land
   on the right exercise with the logged sets still filled in.
3. **End workout:** tap End workout → Keep going (nothing happens) → End workout →
   confirm. The overlay closes, the button says "Quick workout" again, and the page
   scrolls normally.
4. **Empty state:** clear the week (or use a private window) → Quick workout → finish
   every set. The completion screen should say "Nice work!", and after Finish the
   button should say "Quick workout".
5. **Phone:** push the branch, open the Vercel preview on your phone, and run one quick
   workout end to end, checking that the header buttons and the footer (Prev · End
   workout · Next) fit.
