---
name: implement
description: Step 2 of the feature workflow. Builds the current feature from its spec.md, step by step, keeping tests green. Add "learn" to make me write the key parts myself with guidance.
argument-hint: "[learn]"
disable-model-invocation: true
---

# Implement

**Mode:** if "$ARGUMENTS" contains `learn`, use learn mode. Otherwise use normal mode.

1. Find the newest folder in `docs/features/` and read `spec.md`. If there's no spec,
   stop and suggest `/spec`. If the spec recommends a different mode than the one I
   picked, mention it in one line and carry on with mine.
2. Make sure we're on a feature branch, not `master`. If we're on `master`, suggest
   `feature/<slug>` and ask before creating it.
3. Work through the plan's unticked steps in order (so this can resume after a break).
   After each step, run `npm test` and `npx tsc --noEmit`, fix failures, and tick the
   step in `spec.md`.

## Normal mode
Write the code yourself. Follow AGENTS.md: comment generously and explain the "why",
especially for anything new.

## Learn mode
The goal is that I understand and could explain this code later, so I write the parts
that matter.
- For each step, decide whether it's a **key part** (the concept the feature is about,
  e.g. the schema, an endpoint, the auth check, the tool definition) or **plumbing**
  (wiring, boilerplate, imports, styling). Do plumbing yourself.
- For a key part: explain the concept in a few sentences, point to the file and the
  spot, describe what the code needs to do (and any test that should pass), and leave a
  `// TODO(learn):` marker. Then wait for me to write it.
- When I say I'm done, review my code like a friendly senior dev: what's good, what's
  wrong, and why. Give hints before full answers. If I ask for the answer, give it.
- Never silently rewrite my code. Suggest changes and let me make them.

## Both modes
- **Scope guard:** if something else seems worth doing, don't do it. Add it as one line
  under "Parking lot" in `PLAN.md` and carry on.
- If the plan turns out to be wrong, stop and tell me what you'd change instead of
  improvising a different design.
- If I'm stopping mid-feature, make sure `spec.md` shows which steps are done.
- When every step is ticked, give a short summary and say the next step is `/verify`.
