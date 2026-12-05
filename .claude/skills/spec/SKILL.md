---
name: spec
description: Step 1 of the feature workflow. Turns a feature from PLAN.md into one spec - goal, done-criteria, scope, plan and a recommended implement mode - with a single approval. Use when starting a new feature.
argument-hint: "<feature number or name from PLAN.md>"
disable-model-invocation: true
---

# Spec: $ARGUMENTS

This is a solo hobby project: I'm my own client, so the main risk is scope creep,
not unclear requirements. Keep the spec short and fit it to the feature's size in
PLAN.md (S = 1–2 evenings, M = 1–2 weeks of evenings, L = several weeks).

1. Read `PLAN.md` and find the feature matching "$ARGUMENTS". Read `AGENTS.md`.
   If nothing matches, ask which feature I mean. Mention any uncommitted changes
   from `git status`.
2. If the feature uses tech or patterns that are new to this codebase and there's no
   `research.md` in the feature folder yet, suggest running `/research` first (one line,
   then carry on if I say no).
3. Read the code that's actually involved, at least the files you'd touch and their tests.
4. Write `docs/features/<NN>-<slug>/spec.md` (e.g. `docs/features/02-single-day/spec.md`):
   - **Goal**: one or two sentences, in user terms.
   - **Done when**: 3–6 numbered, testable criteria, from the feature's checklist in PLAN.md.
   - **Not doing**: what's deliberately out, including nearby Parking-lot items.
   - **Constraints** from AGENTS.md that apply (generator stays pure, persisted data stays
     back-compatible, a bodyweight option per category, …).
   - **Plan**: a checklist of small steps, each leaving `npm test` and `npx tsc --noEmit`
     green, with the files each step touches and the tests it adds.
   - **Risks**: anything likely to bite.
   - **Recommended mode**: `normal` or `learn`, with a one-line reason. Recommend `learn`
     when the feature is the first time I'd write something I want to be able to explain
     in an interview (e.g. a DB schema, API endpoints, auth, LLM tool calling, a core
     generator change). Recommend `normal` for things I already know (UI, styling,
     small refactors).
5. Show me a short version: goal, done-criteria, number of steps, recommended mode, and
   at most 2 open questions, each with a recommended answer so I can just say "yes".
   This is the only approval in the workflow, so make it easy.
6. If the spec clearly doesn't fit the size in PLAN.md, say so and suggest what to cut.
7. End with the next step: `/implement` or `/implement learn`, matching the recommendation.
