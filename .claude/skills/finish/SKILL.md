---
name: finish
description: Step 4 of the feature workflow. Updates PLAN.md, drafts the commit and PR, runs git/gh only after I approve, and logs a one-line harness note. Use after /verify is green.
disable-model-invocation: true
---

# Finish

The PR is for me, not a reviewer: it gives a Vercel preview to test on my phone and a
clean history on GitHub. Keep the description short.

1. Find the newest folder in `docs/features/` and read `spec.md` and `verify.md`. If
   verify.md shows anything red, stop.
2. Update `PLAN.md`: tick the feature's done items and set its roadmap status to ✅.
3. Draft:
   - a conventional commit message (`feat: …`),
   - a PR description: what and why (2–3 lines), the manual test list from verify.md,
     and anything moved to the Parking lot.
4. Show me both. **Ask before running any git or gh command.** When I approve: commit,
   push the branch, and open the PR against `master` with `gh pr create`. Remind me to
   check the Vercel preview on my phone before merging. I merge it myself.
5. Ask one question: "Anything about the harness that annoyed you this time?" If I answer,
   append one dated line to `docs/harness-notes.md` (create it if missing). If I say no,
   skip it.
6. If `docs/harness-notes.md` now has 3 or more lines since the last retro, or the same
   annoyance shows up twice, suggest running `/retro`.
7. Name the next feature in PLAN.md, so starting it is just `/spec <n>`.
