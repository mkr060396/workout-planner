---
name: research
description: Deep-dive on a topic before building, e.g. a library choice or best practices for a new feature. Runs the researcher agent and saves the findings for /spec to use.
argument-hint: "<topic or question>"
disable-model-invocation: true
---

# Research: $ARGUMENTS

1. Work out the question. If "$ARGUMENTS" is vague, sharpen it into 2–4 concrete
   questions using `PLAN.md`, `AGENTS.md` and the code it relates to, and show them to me
   in one line each before starting.
2. Ask the `researcher` subagent to answer them. Give it the context it needs: our stack
   (from AGENTS.md and package.json, with exact versions), the feature from PLAN.md, and
   the constraints that matter (solo hobby project, free tiers, learning value, CV value).
3. Save its brief:
   - If it relates to a feature in PLAN.md, to `docs/features/<NN>-<slug>/research.md`
     (create the folder if needed), so `/spec` picks it up.
   - Otherwise to `docs/research/<slug>.md`.
4. Give me the short version: the recommendation, the main trade-off, and anything it
   couldn't verify. Don't make the decision for me if it's genuinely a close call; say
   which way you'd lean and why.
